<?php

namespace App\Controller;

use App\Entity\Seance;
use App\Entity\Cours;
use App\Entity\Salle;
use App\Entity\Etudiant;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/seances')]
class SeanceController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_seances_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        try {
            $filiereId = $request->query->get('filiere_id');
            $optionId = $request->query->get('option_id');
            $niveau = $request->query->get('niveau');
            $date = $request->query->get('date');
            $coursId = $request->query->get('cours_id');

            $qb = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->leftJoin('s.cours', 'c')
                ->leftJoin('c.filieres', 'f')
                ->leftJoin('c.optionsList', 'o')
                ->leftJoin('s.option', 'so')
                ->leftJoin('s.salle', 'sal')
                ->leftJoin('c.enseignant', 'e')
                // f et o ne sont pas sélectionnés (collections) : jointures pour le filtrage uniquement,
                // afin d'éviter un produit cartésien filières × options.
                ->select('s', 'c', 'so', 'sal', 'e')
                ->orderBy('s.date', 'DESC')
                ->addOrderBy('s.heureDebut', 'ASC');

            if ($filiereId) {
                $qb->andWhere('f.id = :filiereId')
                   ->setParameter('filiereId', $filiereId);
            }

            if ($optionId) {
                // Option de la séance en priorité, sinon option du cours
                $qb->andWhere('(so.id = :optionId OR (so.id IS NULL AND o.id = :optionId))')
                   ->setParameter('optionId', $optionId);
            }

            if ($niveau) {
                $qb->andWhere('c.niveau = :niveau')
                   ->setParameter('niveau', $niveau);
            }

            if ($date) {
                $qb->andWhere('s.date = :date')
                   ->setParameter('date', new \DateTime($date));
            }

            if ($coursId) {
                $qb->andWhere('c.id = :coursId')
                   ->setParameter('coursId', $coursId);
            }

            $seances = $qb->getQuery()->getResult();

            $data = [];
            foreach ($seances as $seance) {
                $data[] = $this->formatSeance($seance);
            }

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des séances',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    #[Route('', name: 'api_seances_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        // cours_ids (plusieurs cours participants) ou cours_id (rétrocompat)
        $coursIds = $data['cours_ids'] ?? (isset($data['cours_id']) ? [$data['cours_id']] : []);
        $coursIds = array_values(array_unique(array_filter(array_map('intval', $coursIds))));

        if (empty($coursIds) || !isset($data['salle_id']) || !isset($data['date'])) {
            return new JsonResponse(['error' => 'Cours, salle et date sont requis'], 400);
        }

        $date      = new \DateTime($data['date']);
        // Heures basées sur la DATE de la séance (cohérent avec les séances en base,
        // sinon les comparaisons de chevauchement échouent d'un jour à l'autre).
        $dStr       = $date->format('Y-m-d');
        $heureDebut = new \DateTime($dStr . ' ' . ($data['heure_debut'] ?? '08:00'));
        $heureFin   = new \DateTime($dStr . ' ' . ($data['heure_fin'] ?? '10:00'));

        // Résoudre tous les cours participants
        $coursList = [];
        foreach ($coursIds as $cid) {
            $c = $this->entityManager->getRepository(Cours::class)->find($cid);
            if ($c) $coursList[] = $c;
        }
        if (empty($coursList)) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }
        $cours = $coursList[0]; // cours principal
        $multiCours = count($coursList) > 1;

        $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        // Option : override single uniquement si un seul cours ; sinon chaque cours porte la sienne
        $option = null;
        if (!$multiCours && !empty($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if (!$option) {
                return new JsonResponse(['error' => 'Option non trouvée'], 404);
            }
        }
        $optionEffective = $option ?? $cours->getOptions();

        // Vérifier que la salle n'est pas déjà occupée sur ce créneau
        $salleConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
            ->where('s.salle = :salle')
            ->andWhere('s.date = :date')
            ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
            ->setParameter('salle', $salle)
            ->setParameter('date', $date)
            ->setParameter('debut', $heureDebut)
            ->setParameter('fin', $heureFin)
            ->getQuery()->getResult();

        if (!empty($salleConflict)) {
            return new JsonResponse([
                'error' => 'Salle déjà occupée',
                'message' => sprintf(
                    'La salle "%s" est déjà réservée le %s de %s à %s.',
                    $salle->getNom(),
                    $date->format('d/m/Y'),
                    $heureDebut->format('H:i'),
                    $heureFin->format('H:i')
                ),
            ], 409);
        }

        // Interdire deux séances du même cours ET même option avec chevauchement horaire.
        // (Le même cours sur le même créneau pour une option différente est autorisé.)
        $coursConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
            ->leftJoin('s.option', 'so')
            ->leftJoin('s.cours', 'sc')
            ->leftJoin('sc.optionsList', 'sco')
            ->where('s.cours = :cours')
            ->andWhere('s.date = :date')
            ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
            ->andWhere('COALESCE(so.id, sco.id) = :optEff OR :optEff IS NULL')
            ->setParameter('cours', $cours)
            ->setParameter('date', $date)
            ->setParameter('debut', $heureDebut)
            ->setParameter('fin', $heureFin)
            ->setParameter('optEff', $optionEffective?->getId())
            ->getQuery()->getResult();

        if (!empty($coursConflict)) {
            return new JsonResponse([
                'error' => 'Cours déjà planifié sur ce créneau',
                'message' => \sprintf(
                    'Le cours "%s"%s est déjà planifié le %s sur ce créneau horaire.',
                    $cours->getIntitule(),
                    $optionEffective ? ' (option ' . $optionEffective->getNom() . ')' : '',
                    $date->format('d/m/Y')
                ),
            ], 409);
        }

        // Règle : un même GROUPE (option + niveau) ne peut pas avoir deux séances
        // qui se chevauchent, même pour des cours différents.
        if ($option) {
            $groupConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->leftJoin('s.option', 'so')
                ->leftJoin('s.cours', 'sc')
                ->where('s.date = :date')
                ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
                ->andWhere('so.id = :opt')
                ->andWhere('sc.niveau = :niveau')
                ->setParameter('date', $date)
                ->setParameter('debut', $heureDebut)
                ->setParameter('fin', $heureFin)
                ->setParameter('opt', $option->getId())
                ->setParameter('niveau', $cours->getNiveau())
                ->getQuery()->getResult();
            if (!empty($groupConflict)) {
                $cf = $groupConflict[0];
                return new JsonResponse([
                    'error'   => 'Conflit de groupe',
                    'message' => \sprintf(
                        'Le groupe %s · %s a déjà une séance (%s) le %s de %s à %s. Deux séances ne peuvent pas se chevaucher pour le même groupe.',
                        $option->getNom(), $cours->getNiveau(),
                        $cf->getCours()?->getIntitule() ?? '—',
                        $date->format('d/m/Y'),
                        $cf->getHeureDebut()?->format('H:i'),
                        $cf->getHeureFin()?->format('H:i')
                    ),
                ], 409);
            }
        }

        // Capacité : somme des étudiants actifs de toutes les options/cours participants
        $nbEtudiants = $this->countEtudiantsParticipants($coursList, $option);
        $capacityWarning = null;
        if ($nbEtudiants > 0 && $nbEtudiants > $salle->getCapacite()) {
            $capacityWarning = \sprintf(
                'Attention : %d étudiants attendus mais la salle "%s" n\'a que %d places.',
                $nbEtudiants, $salle->getNom(), $salle->getCapacite()
            );
        }

        $seance = new Seance();
        $seance->setDate($date);
        $seance->setHeureDebut($heureDebut);
        $seance->setHeureFin($heureFin);
        $seance->setType($data['type'] ?? 'cours');
        $seance->setStatut($data['statut'] ?? 'planifie');
        $seance->setCours($cours);
        $seance->setSalle($salle);
        $seance->setOption($option);
        foreach ($coursList as $c) {
            $seance->addCoursParticipant($c);
        }

        $this->entityManager->persist($seance);
        $this->entityManager->flush();

        $response = ['id' => $seance->getId(), 'message' => 'Séance créée avec succès'];
        if ($capacityWarning) {
            $response['avertissement_capacite'] = $capacityWarning;
        }
        return new JsonResponse($response, 201);
    }

    #[Route('/{id}', name: 'api_seances_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        try {
            $seance = $this->entityManager->getRepository(Seance::class)->find($id);

            if (!$seance) {
                return new JsonResponse(['error' => 'Séance non trouvée'], 404);
            }

            return new JsonResponse($this->formatSeance($seance));
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la récupération de la séance', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_seances_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $seance = $this->entityManager->getRepository(Seance::class)->find($id);

        if (!$seance) {
            return new JsonResponse(['error' => 'Séance non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['date'])) {
            $seance->setDate(new \DateTime($data['date']));
        }
        // Heures basées sur la date de la séance (cohérence des comparaisons de chevauchement)
        $sDateStr = $seance->getDate()?->format('Y-m-d') ?? (new \DateTime())->format('Y-m-d');
        if (isset($data['heure_debut'])) {
            $seance->setHeureDebut(new \DateTime($sDateStr . ' ' . $data['heure_debut']));
        }
        if (isset($data['heure_fin'])) {
            $seance->setHeureFin(new \DateTime($sDateStr . ' ' . $data['heure_fin']));
        }
        if (isset($data['type'])) {
            $seance->setType($data['type']);
        }
        if (isset($data['statut'])) {
            $seance->setStatut($data['statut']);
        }

        // Cours participants : cours_ids (tableau) ou cours_id (rétrocompat)
        $newCours = $seance->getCours();
        $coursIdsUpdate = null;
        if (isset($data['cours_ids'])) {
            $coursIdsUpdate = array_values(array_unique(array_filter(array_map('intval', $data['cours_ids']))));
        } elseif (!empty($data['cours_id'])) {
            $coursIdsUpdate = [(int)$data['cours_id']];
        }
        if ($coursIdsUpdate !== null && !empty($coursIdsUpdate)) {
            $coursList = [];
            foreach ($coursIdsUpdate as $cid) {
                $c = $this->entityManager->getRepository(Cours::class)->find($cid);
                if ($c) $coursList[] = $c;
            }
            if (!empty($coursList)) {
                $newCours = $coursList[0];
                $seance->setCours($newCours);
                $seance->clearCoursParticipants();
                foreach ($coursList as $c) {
                    $seance->addCoursParticipant($c);
                }
                // Plusieurs cours => l'option override single n'a plus de sens
                if (count($coursList) > 1) {
                    $seance->setOption(null);
                }
            }
        }

        $newSalle = $seance->getSalle();
        if (!empty($data['salle_id'])) {
            $newSalle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
            if ($newSalle) $seance->setSalle($newSalle);
        }

        // Option de la séance : clé présente => on met à jour (null possible pour réinitialiser)
        if (array_key_exists('option_id', $data)) {
            $newOption = !empty($data['option_id'])
                ? $this->entityManager->getRepository(Options::class)->find($data['option_id'])
                : null;
            $seance->setOption($newOption);
        }

        $newDate      = $seance->getDate();
        $newHeureDebut = $seance->getHeureDebut();
        $newHeureFin   = $seance->getHeureFin();

        // Vérifier conflit de salle (en excluant la séance courante)
        if ($newSalle && $newDate && $newHeureDebut && $newHeureFin) {
            $salleConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->where('s.salle = :salle')
                ->andWhere('s.date = :date')
                ->andWhere('s.id != :id')
                ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
                ->setParameter('salle', $newSalle)
                ->setParameter('date', $newDate)
                ->setParameter('id', $seance->getId())
                ->setParameter('debut', $newHeureDebut)
                ->setParameter('fin', $newHeureFin)
                ->getQuery()->getResult();

            if (!empty($salleConflict)) {
                return new JsonResponse([
                    'error' => 'Salle déjà occupée',
                    'message' => sprintf(
                        'La salle "%s" est déjà réservée le %s de %s à %s.',
                        $newSalle->getNom(),
                        $newDate->format('d/m/Y'),
                        $newHeureDebut->format('H:i'),
                        $newHeureFin->format('H:i')
                    ),
                ], 409);
            }
        }

        // Vérifier doublon cours / même jour avec chevauchement horaire (hors séance courante)
        if ($newCours && $newDate && $newHeureDebut && $newHeureFin) {
            $coursConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->where('s.cours = :cours')
                ->andWhere('s.date = :date')
                ->andWhere('s.id != :id')
                ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
                ->setParameter('cours', $newCours)
                ->setParameter('date', $newDate)
                ->setParameter('id', $seance->getId())
                ->setParameter('debut', $newHeureDebut)
                ->setParameter('fin', $newHeureFin)
                ->getQuery()->getResult();

            if (!empty($coursConflict)) {
                return new JsonResponse([
                    'error' => 'Cours déjà planifié sur ce créneau',
                    'message' => \sprintf(
                        'Le cours "%s" est déjà planifié le %s sur ce créneau horaire.',
                        $newCours->getIntitule(),
                        $newDate->format('d/m/Y')
                    ),
                ], 409);
            }
        }

        // Règle : un même GROUPE (option + niveau) ne peut pas avoir deux séances qui se chevauchent.
        $newOptionEff = $seance->getOption();
        if ($newOptionEff && $newCours && $newDate && $newHeureDebut && $newHeureFin) {
            $groupConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->leftJoin('s.option', 'so')
                ->leftJoin('s.cours', 'sc')
                ->where('s.date = :date')
                ->andWhere('s.id != :id')
                ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
                ->andWhere('so.id = :opt')
                ->andWhere('sc.niveau = :niveau')
                ->setParameter('date', $newDate)
                ->setParameter('id', $seance->getId())
                ->setParameter('debut', $newHeureDebut)
                ->setParameter('fin', $newHeureFin)
                ->setParameter('opt', $newOptionEff->getId())
                ->setParameter('niveau', $newCours->getNiveau())
                ->getQuery()->getResult();
            if (!empty($groupConflict)) {
                $cf = $groupConflict[0];
                return new JsonResponse([
                    'error'   => 'Conflit de groupe',
                    'message' => \sprintf(
                        'Le groupe %s · %s a déjà une séance (%s) le %s de %s à %s.',
                        $newOptionEff->getNom(), $newCours->getNiveau(),
                        $cf->getCours()?->getIntitule() ?? '—',
                        $newDate->format('d/m/Y'),
                        $cf->getHeureDebut()?->format('H:i'),
                        $cf->getHeureFin()?->format('H:i')
                    ),
                ], 409);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Séance mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_seances_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        try {
            $seance = $this->entityManager->getRepository(Seance::class)->find($id);

            if (!$seance) {
                return new JsonResponse(['error' => 'Séance non trouvée'], 404);
            }

            $this->entityManager->remove($seance);
            $this->entityManager->flush();

            return new JsonResponse(['message' => 'Séance supprimée avec succès']);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la suppression de la séance',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    private function formatSeance(Seance $seance): array
    {
        $cours = $seance->getCours();
        $salle = $seance->getSalle();

        // Option effective : celle de la séance en priorité, sinon celle du cours
        $optionEffective = $seance->getOption() ?? $cours?->getOptions();
        $optionData = $optionEffective ? [
            'id'   => $optionEffective->getId(),
            'nom'  => $optionEffective->getNom(),
            'code' => $optionEffective->getCode(),
        ] : null;

        return [
            'id'         => $seance->getId(),
            'date'       => $seance->getDate()?->format('Y-m-d'),
            'heureDebut' => $seance->getHeureDebut()?->format('H:i'),
            'heureFin'   => $seance->getHeureFin()?->format('H:i'),
            'type'       => $seance->getType(),
            'statut'     => $seance->getStatut(),
            // Option propre à cette séance (null si héritée du cours) — pour pré-remplir l'édition
            'option'     => $seance->getOption() ? [
                'id'   => $seance->getOption()->getId(),
                'nom'  => $seance->getOption()->getNom(),
                'code' => $seance->getOption()->getCode(),
            ] : null,
            'cours'      => $cours ? [
                'id'        => $cours->getId(),
                'code'      => $cours->getCode(),
                'intitule'  => $cours->getIntitule(),
                'niveau'    => $cours->getNiveau(),
                'semestre'  => $cours->getSemestre(),
                'enseignant' => $cours->getEnseignant() ? [
                    'id'     => $cours->getEnseignant()->getId(),
                    'nom'    => $cours->getEnseignant()->getNom(),
                    'prenom' => $cours->getEnseignant()->getPrenom(),
                    'grade'  => $cours->getEnseignant()->getGrade(),
                ] : null,
                'filiere' => $cours->getFiliere() ? [
                    'id'   => $cours->getFiliere()->getId(),
                    'nom'  => $cours->getFiliere()->getNom(),
                    'code' => $cours->getFiliere()->getCode(),
                ] : null,
                // Option effective de la séance (pour l'affichage cohérent côté frontend)
                'options' => $optionData,
            ] : null,
            'salle' => $salle ? [
                'id'       => $salle->getId(),
                'nom'      => $salle->getNom(),
                'capacite' => $salle->getCapacite(),
            ] : null,
            // Cours participants (séance mutualisée entre plusieurs options)
            'coursParticipants' => array_map(function (Cours $c) {
                return [
                    'id'       => $c->getId(),
                    'code'     => $c->getCode(),
                    'intitule' => $c->getIntitule(),
                    'niveau'   => $c->getNiveau(),
                    'filiere'  => $c->getFiliere() ? [
                        'id'   => $c->getFiliere()->getId(),
                        'nom'  => $c->getFiliere()->getNom(),
                        'code' => $c->getFiliere()->getCode(),
                    ] : null,
                    'options'  => $c->getOptions() ? [
                        'id'   => $c->getOptions()->getId(),
                        'nom'  => $c->getOptions()->getNom(),
                        'code' => $c->getOptions()->getCode(),
                    ] : null,
                ];
            }, $seance->getCoursParticipants()->toArray()),
        ];
    }

    /**
     * Compte les étudiants actifs concernés par les cours participants d'une séance.
     * Pour chaque cours : option de séance (si single) sinon option du cours, sinon filière.
     */
    private function countEtudiantsParticipants(array $coursList, ?Options $optionOverride): int
    {
        $etudiantIds = [];
        foreach ($coursList as $cours) {
            $opt = (count($coursList) === 1 ? $optionOverride : null) ?? $cours->getOptions();
            $qb = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
                ->select('e.id')
                ->where('e.statut = :statut')->setParameter('statut', 'actif');
            if ($opt) {
                $qb->andWhere('e.options = :opt')->setParameter('opt', $opt);
            } elseif ($cours->getFiliere()) {
                $qb->andWhere('e.filiere = :fil')->setParameter('fil', $cours->getFiliere());
            }
            if ($cours->getNiveau()) {
                $qb->andWhere('e.niveau = :niv')->setParameter('niv', $cours->getNiveau());
            }
            foreach ($qb->getQuery()->getScalarResult() as $row) {
                $etudiantIds[(int)$row['id']] = true; // dédoublonnage
            }
        }
        return count($etudiantIds);
    }
}
