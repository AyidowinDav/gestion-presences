<?php

namespace App\Controller;

use App\Entity\Presence;
use App\Entity\Etudiant;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/presences')]
class PresenceController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_presences_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');
        $optionId = $request->query->get('option_id');
        $niveau = $request->query->get('niveau');
        $coursId = $request->query->get('cours_id');
        $statut = $request->query->get('statut');
        $date = $request->query->get('date');

        $qb = $this->entityManager->getRepository(Presence::class)->createQueryBuilder('p')
            ->leftJoin('p.etudiant', 'e')
            ->leftJoin('p.seance', 's')
            ->leftJoin('s.cours', 'c')
            ->leftJoin('c.filiere', 'f')
            ->leftJoin('c.options', 'o')
            ->select('p', 'e', 's', 'c', 'f', 'o');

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

        $presences = $qb->getQuery()->getResult();

        $data = [];
        foreach ($presences as $presence) {
            $data[] = [
                'id' => $presence->getId(),
                'heureEntree' => $presence->getHeureEntree()->format('Y-m-d H:i:s'),
                'heureSortie' => $presence->getHeureSortie() ? $presence->getHeureSortie()->format('Y-m-d H:i:s') : null,
                'modeEntree' => $presence->getModeEntree(),
                'modeSortie' => $presence->getModeSortie(),
                'statut' => $presence->getStatut(),
                'sortieAnticipee' => $presence->isSortieAnticipee(),
                'etudiant' => [
                    'id' => $presence->getEtudiant()->getId(),
                    'matricule' => $presence->getEtudiant()->getMatricule(),
                    'nom' => $presence->getEtudiant()->getNom(),
                    'prenom' => $presence->getEtudiant()->getPrenom(),
                    'niveau' => $presence->getEtudiant()->getNiveau(),
                    'filiere' => $presence->getEtudiant()->getFiliere() ? [
                        'id' => $presence->getEtudiant()->getFiliere()->getId(),
                        'nom' => $presence->getEtudiant()->getFiliere()->getNom()
                    ] : null,
                    'options' => $presence->getEtudiant()->getOptions() ? [
                        'id' => $presence->getEtudiant()->getOptions()->getId(),
                        'nom' => $presence->getEtudiant()->getOptions()->getNom()
                    ] : null
                ],
                'seance' => [
                    'id' => $presence->getSeance()->getId(),
                    'date' => $presence->getSeance()->getDate()->format('Y-m-d'),
                    'heureDebut' => $presence->getSeance()->getHeureDebut()->format('H:i'),
                    'heureFin' => $presence->getSeance()->getHeureFin()->format('H:i'),
                    'cours' => [
                        'id' => $presence->getSeance()->getCours()->getId(),
                        'code' => $presence->getSeance()->getCours()->getCode(),
                        'intitule' => $presence->getSeance()->getCours()->getIntitule()
                    ]
                ]
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_presences_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $presence = new Presence();
        $presence->setHeureEntree(new \DateTime($data['heure_entree']));
        $presence->setModeEntree($data['mode_entree']);
        $presence->setStatut($data['statut'] ?? 'present');
        $presence->setSortieAnticipee($data['sortie_anticipee'] ?? false);

        if (isset($data['etudiant_id'])) {
            $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($data['etudiant_id']);
            if ($etudiant) {
                $presence->setEtudiant($etudiant);
            }
        }

        if (isset($data['seance_id'])) {
            $seance = $this->entityManager->getRepository(Seance::class)->find($data['seance_id']);
            if ($seance) {
                $presence->setSeance($seance);
            }
        }

        if (isset($data['heure_sortie'])) {
            $presence->setHeureSortie(new \DateTime($data['heure_sortie']));
        }

        if (isset($data['mode_sortie'])) {
            $presence->setModeSortie($data['mode_sortie']);
        }

        $this->entityManager->persist($presence);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $presence->getId(),
            'message' => 'Présence créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_presences_update', methods: ['PUT'])]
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
            $presence->setSortieAnticipee($data['sortie_anticipee']);
        }

        if (isset($data['etudiant_id'])) {
            $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($data['etudiant_id']);
            if ($etudiant) {
                $presence->setEtudiant($etudiant);
            }
        }

        if (isset($data['seance_id'])) {
            $seance = $this->entityManager->getRepository(Seance::class)->find($data['seance_id']);
            if ($seance) {
                $presence->setSeance($seance);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Présence mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_presences_delete', methods: ['DELETE'])]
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

    #[Route('/{id}', name: 'api_presences_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $presence = $this->entityManager->getRepository(Presence::class)->find($id);

        if (!$presence) {
            return new JsonResponse(['error' => 'Présence non trouvée'], 404);
        }

        return new JsonResponse([
            'id' => $presence->getId(),
            'heureEntree' => $presence->getHeureEntree()->format('Y-m-d H:i:s'),
            'heureSortie' => $presence->getHeureSortie() ? $presence->getHeureSortie()->format('Y-m-d H:i:s') : null,
            'modeEntree' => $presence->getModeEntree(),
            'modeSortie' => $presence->getModeSortie(),
            'statut' => $presence->getStatut(),
            'sortieAnticipee' => $presence->isSortieAnticipee(),
            'etudiant' => [
                'id' => $presence->getEtudiant()->getId(),
                'matricule' => $presence->getEtudiant()->getMatricule(),
                'nom' => $presence->getEtudiant()->getNom(),
                'prenom' => $presence->getEtudiant()->getPrenom(),
                'niveau' => $presence->getEtudiant()->getNiveau(),
                'filiere' => $presence->getEtudiant()->getFiliere() ? [
                    'id' => $presence->getEtudiant()->getFiliere()->getId(),
                    'nom' => $presence->getEtudiant()->getFiliere()->getNom()
                ] : null,
                'options' => $presence->getEtudiant()->getOptions() ? [
                    'id' => $presence->getEtudiant()->getOptions()->getId(),
                    'nom' => $presence->getEtudiant()->getOptions()->getNom()
                ] : null
            ],
            'seance' => [
                'id' => $presence->getSeance()->getId(),
                'date' => $presence->getSeance()->getDate()->format('Y-m-d'),
                'heureDebut' => $presence->getSeance()->getHeureDebut()->format('H:i'),
                'heureFin' => $presence->getSeance()->getHeureFin()->format('H:i'),
                'cours' => [
                    'id' => $presence->getSeance()->getCours()->getId(),
                    'code' => $presence->getSeance()->getCours()->getCode(),
                    'intitule' => $presence->getSeance()->getCours()->getIntitule()
                ]
            ]
        ]);
    }
}
