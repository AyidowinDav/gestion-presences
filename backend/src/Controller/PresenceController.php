<?php

namespace App\Controller;

use App\Entity\Presence;
use App\Entity\Etudiant;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/presences')]
class PresenceController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_presences_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        try {
            $filiereId = $request->query->get('filiere_id');
            $optionId = $request->query->get('option_id');
            $niveau = $request->query->get('niveau');
            $coursId = $request->query->get('cours_id');
            $statut = $request->query->get('statut');
            $date = $request->query->get('date');
            $seanceId = $request->query->get('seance_id');

            $qb = $this->entityManager->getRepository(Presence::class)->createQueryBuilder('p')
                ->leftJoin('p.etudiant', 'e')
                ->leftJoin('e.filiere', 'ef')
                ->leftJoin('e.options', 'eo')
                ->leftJoin('p.seance', 's')
                ->leftJoin('s.cours', 'c')
                ->leftJoin('c.filieres', 'f')
                ->leftJoin('c.optionsList', 'o')
                ->leftJoin('c.enseignant', 'ens')
                // f et o : jointures pour filtrage uniquement (collections, non sélectionnées)
                ->select('p', 'e', 'ef', 'eo', 's', 'c', 'ens')
                ->orderBy('p.heureEntree', 'DESC');

            if ($filiereId) {
                $qb->andWhere('f.id = :filiereId')
                   ->setParameter('filiereId', $filiereId);
            }

            if ($optionId) {
                $qb->andWhere('o.id = :optionId')
                   ->setParameter('optionId', $optionId);
            }

            if ($niveau) {
                $qb->andWhere('c.niveau = :niveau')
                   ->setParameter('niveau', $niveau);
            }

            if ($coursId) {
                $qb->andWhere('c.id = :coursId')
                   ->setParameter('coursId', $coursId);
            }

            if ($statut) {
                $qb->andWhere('p.statut = :statut')
                   ->setParameter('statut', $statut);
            }

            if ($date) {
                $qb->andWhere('s.date = :date')
                   ->setParameter('date', new \DateTime($date));
            }

            if ($seanceId) {
                $qb->andWhere('s.id = :seanceId')
                   ->setParameter('seanceId', $seanceId);
            }

            $presences = $qb->getQuery()->getResult();

            $data = [];
            foreach ($presences as $presence) {
                $data[] = $this->formatPresence($presence);
            }

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des présences',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    #[Route('', name: 'api_presences_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['etudiant_id']) || !isset($data['seance_id'])) {
            return new JsonResponse(['error' => 'Étudiant et séance sont requis'], 400);
        }

        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($data['etudiant_id']);
        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        $seance = $this->entityManager->getRepository(Seance::class)->find($data['seance_id']);
        if (!$seance) {
            return new JsonResponse(['error' => 'Séance non trouvée'], 404);
        }

        // Vérifier qu'un étudiant ne pointe qu'une fois par séance
        $existingPresence = $this->entityManager->getRepository(Presence::class)->findOneBy([
            'etudiant' => $etudiant,
            'seance' => $seance
        ]);
        if ($existingPresence) {
            return new JsonResponse([
                'error' => 'Présence déjà enregistrée',
                'message' => 'Cet étudiant a déjà été pointé pour cette séance'
            ], 409);
        }

        $presence = new Presence();
        $presence->setHeureEntree(new \DateTime($data['heure_entree'] ?? 'now'));
        $presence->setModeEntree($data['mode_entree'] ?? 'manuel');
        $presence->setStatut($data['statut'] ?? 'present');
        $presence->setSortieAnticipee($data['sortie_anticipee'] ?? false);
        $presence->setEtudiant($etudiant);
        $presence->setSeance($seance);

        if (!empty($data['heure_sortie'])) {
            $presence->setHeureSortie(new \DateTime($data['heure_sortie']));
        }

        if (!empty($data['mode_sortie'])) {
            $presence->setModeSortie($data['mode_sortie']);
        }

        $this->entityManager->persist($presence);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $presence->getId(),
            'message' => 'Présence enregistrée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_presences_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $presence = $this->entityManager->getRepository(Presence::class)->find($id);

        if (!$presence) {
            return new JsonResponse(['error' => 'Présence non trouvée'], 404);
        }

        return new JsonResponse($this->formatPresence($presence));
    }

    #[Route('/{id}', name: 'api_presences_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $presence = $this->entityManager->getRepository(Presence::class)->find($id);

        if (!$presence) {
            return new JsonResponse(['error' => 'Présence non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['heure_entree'])) {
            $presence->setHeureEntree(new \DateTime($data['heure_entree']));
        }
        if (isset($data['heure_sortie'])) {
            $presence->setHeureSortie(new \DateTime($data['heure_sortie']));
        }
        if (isset($data['mode_entree'])) {
            $presence->setModeEntree($data['mode_entree']);
        }
        if (isset($data['mode_sortie'])) {
            $presence->setModeSortie($data['mode_sortie']);
        }
        if (isset($data['statut'])) {
            $presence->setStatut($data['statut']);
        }
        if (isset($data['sortie_anticipee'])) {
            $presence->setSortieAnticipee((bool)$data['sortie_anticipee']);
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Présence mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_presences_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $presence = $this->entityManager->getRepository(Presence::class)->find($id);

        if (!$presence) {
            return new JsonResponse(['error' => 'Présence non trouvée'], 404);
        }

        $this->entityManager->remove($presence);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Présence supprimée avec succès']);
    }

    private function formatPresence(Presence $presence): array
    {
        $etudiant = $presence->getEtudiant();
        $etudiantData = null;
        if ($etudiant) {
            $etudiantData = [
                'id'       => $etudiant->getId(),
                'matricule'=> $etudiant->getMatricule(),
                'nom'      => $etudiant->getNom(),
                'prenom'   => $etudiant->getPrenom(),
                'niveau'   => $etudiant->getNiveau(),
                'filiere'  => $etudiant->getFiliere() ? [
                    'id'  => $etudiant->getFiliere()->getId(),
                    'nom' => $etudiant->getFiliere()->getNom(),
                ] : null,
                'options'  => $etudiant->getOptions() ? [
                    'id'  => $etudiant->getOptions()->getId(),
                    'nom' => $etudiant->getOptions()->getNom(),
                ] : null,
            ];
        }

        return [
            'id'             => $presence->getId(),
            'heureEntree'    => $presence->getHeureEntree()?->format('Y-m-d H:i:s'),
            'heureSortie'    => $presence->getHeureSortie()?->format('Y-m-d H:i:s'),
            'modeEntree'     => $presence->getModeEntree(),
            'modeSortie'     => $presence->getModeSortie(),
            'statut'         => $presence->getStatut(),
            'sortieAnticipee'=> (bool) $presence->isSortieAnticipee(),
            'etudiant'       => $etudiantData,
            'seance' => [
                'id'        => $presence->getSeance()->getId(),
                'date'      => $presence->getSeance()->getDate()->format('Y-m-d'),
                'heureDebut'=> $presence->getSeance()->getHeureDebut()->format('H:i'),
                'heureFin'  => $presence->getSeance()->getHeureFin()->format('H:i'),
                'type'      => $presence->getSeance()->getType(),
                'cours'     => [
                    'id'       => $presence->getSeance()->getCours()->getId(),
                    'code'     => $presence->getSeance()->getCours()->getCode(),
                    'intitule' => $presence->getSeance()->getCours()->getIntitule(),
                    'niveau'   => $presence->getSeance()->getCours()->getNiveau(),
                    'enseignant' => $presence->getSeance()->getCours()->getEnseignant() ? [
                        'id'     => $presence->getSeance()->getCours()->getEnseignant()->getId(),
                        'nom'    => $presence->getSeance()->getCours()->getEnseignant()->getNom(),
                        'prenom' => $presence->getSeance()->getCours()->getEnseignant()->getPrenom(),
                        'grade'  => $presence->getSeance()->getCours()->getEnseignant()->getGrade(),
                    ] : null,
                ],
                'salle' => $presence->getSeance()->getSalle() ? [
                    'id'       => $presence->getSeance()->getSalle()->getId(),
                    'nom'      => $presence->getSeance()->getSalle()->getNom(),
                    'capacite' => $presence->getSeance()->getSalle()->getCapacite(),
                ] : null,
            ]
        ];
    }
}
