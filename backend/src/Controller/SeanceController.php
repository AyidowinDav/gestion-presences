<?php

namespace App\Controller;

use App\Entity\Seance;
use App\Entity\Cours;
use App\Entity\Salle;
use App\Entity\Etudiant;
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
                ->leftJoin('c.filiere', 'f')
                ->leftJoin('c.options', 'o')
                ->leftJoin('s.salle', 'sal')
                ->leftJoin('c.enseignant', 'e')
                ->select('s', 'c', 'f', 'o', 'sal', 'e')
                ->orderBy('s.date', 'DESC')
                ->addOrderBy('s.heureDebut', 'ASC');

            if ($filiereId) {
                $qb->andWhere('c.filiere = :filiereId')
                   ->setParameter('filiereId', $filiereId);
            }

            if ($optionId) {
                $qb->andWhere('c.options = :optionId')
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

        if (!isset($data['cours_id']) || !isset($data['salle_id']) || !isset($data['date'])) {
            return new JsonResponse(['error' => 'Cours, salle et date sont requis'], 400);
        }

        $date      = new \DateTime($data['date']);
        $heureDebut = new \DateTime($data['heure_debut'] ?? '08:00');
        $heureFin   = new \DateTime($data['heure_fin'] ?? '10:00');

        $cours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }

        $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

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

        // Interdire deux séances du même cours avec chevauchement horaire le même jour
        $coursConflict = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
            ->where('s.cours = :cours')
            ->andWhere('s.date = :date')
            ->andWhere('s.heureDebut < :fin AND s.heureFin > :debut')
            ->setParameter('cours', $cours)
            ->setParameter('date', $date)
            ->setParameter('debut', $heureDebut)
            ->setParameter('fin', $heureFin)
            ->getQuery()->getResult();

        if (!empty($coursConflict)) {
            return new JsonResponse([
                'error' => 'Cours déjà planifié sur ce créneau',
                'message' => \sprintf(
                    'Le cours "%s" est déjà planifié le %s sur ce créneau horaire.',
                    $cours->getIntitule(),
                    $date->format('d/m/Y')
                ),
            ], 409);
        }

        // Vérification de la capacité de la salle par rapport aux étudiants ciblés
        $capacityWarning = null;
        $qbEtud = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
            ->select('COUNT(e.id)')
            ->where('e.statut = :statut')
            ->setParameter('statut', 'actif');
        if ($cours->getOptions()) {
            $qbEtud->andWhere('e.options = :opt')->setParameter('opt', $cours->getOptions());
        } elseif ($cours->getFiliere()) {
            $qbEtud->andWhere('e.filiere = :fil')->setParameter('fil', $cours->getFiliere());
        }
        if ($cours->getNiveau()) {
            $qbEtud->andWhere('e.niveau = :niv')->setParameter('niv', $cours->getNiveau());
        }
        $nbEtudiants = (int)$qbEtud->getQuery()->getSingleScalarResult();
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
        if (isset($data['heure_debut'])) {
            $seance->setHeureDebut(new \DateTime($data['heure_debut']));
        }
        if (isset($data['heure_fin'])) {
            $seance->setHeureFin(new \DateTime($data['heure_fin']));
        }
        if (isset($data['type'])) {
            $seance->setType($data['type']);
        }
        if (isset($data['statut'])) {
            $seance->setStatut($data['statut']);
        }

        $newCours = $seance->getCours();
        if (!empty($data['cours_id'])) {
            $newCours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
            if ($newCours) $seance->setCours($newCours);
        }

        $newSalle = $seance->getSalle();
        if (!empty($data['salle_id'])) {
            $newSalle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
            if ($newSalle) $seance->setSalle($newSalle);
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

        return [
            'id'         => $seance->getId(),
            'date'       => $seance->getDate()?->format('Y-m-d'),
            'heureDebut' => $seance->getHeureDebut()?->format('H:i'),
            'heureFin'   => $seance->getHeureFin()?->format('H:i'),
            'type'       => $seance->getType(),
            'statut'     => $seance->getStatut(),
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
                'options' => $cours->getOptions() ? [
                    'id'   => $cours->getOptions()->getId(),
                    'nom'  => $cours->getOptions()->getNom(),
                    'code' => $cours->getOptions()->getCode(),
                ] : null,
            ] : null,
            'salle' => $salle ? [
                'id'       => $salle->getId(),
                'nom'      => $salle->getNom(),
                'capacite' => $salle->getCapacite(),
            ] : null,
        ];
    }
}
