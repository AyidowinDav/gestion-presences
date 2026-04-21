<?php

namespace App\Controller;

use App\Entity\Seance;
use App\Entity\Cours;
use App\Entity\Salle;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/seances')]
class SeanceController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_seances_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');
        $optionId = $request->query->get('option_id');
        $niveau = $request->query->get('niveau');
        $date = $request->query->get('date');

        $qb = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
            ->leftJoin('s.cours', 'c')
            ->leftJoin('c.filiere', 'f')
            ->leftJoin('c.options', 'o')
            ->leftJoin('s.salle', 'sal')
            ->select('s', 'c', 'f', 'o', 'sal');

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

        $seances = $qb->getQuery()->getResult();

        $data = [];
        foreach ($seances as $seance) {
            $data[] = [
                'id' => $seance->getId(),
                'date' => $seance->getDate()->format('Y-m-d'),
                'heureDebut' => $seance->getHeureDebut()->format('H:i'),
                'heureFin' => $seance->getHeureFin()->format('H:i'),
                'statut' => $seance->getStatut(),
                'cours' => [
                    'id' => $seance->getCours()->getId(),
                    'code' => $seance->getCours()->getCode(),
                    'intitule' => $seance->getCours()->getIntitule(),
                    'niveau' => $seance->getCours()->getNiveau(),
                    'filiere' => $seance->getCours()->getFiliere() ? [
                        'id' => $seance->getCours()->getFiliere()->getId(),
                        'nom' => $seance->getCours()->getFiliere()->getNom()
                    ] : null,
                    'options' => $seance->getCours()->getOptions() ? [
                        'id' => $seance->getCours()->getOptions()->getId(),
                        'nom' => $seance->getCours()->getOptions()->getNom()
                    ] : null
                ],
                'salle' => [
                    'id' => $seance->getSalle()->getId(),
                    'nom' => $seance->getSalle()->getNom(),
                    'capacite' => $seance->getSalle()->getCapacite()
                ]
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_seances_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $seance = new Seance();
        $seance->setDate(new \DateTime($data['date']));
        $seance->setHeureDebut(new \DateTime($data['heure_debut']));
        $seance->setHeureFin(new \DateTime($data['heure_fin']));
        $seance->setStatut($data['statut'] ?? 'planifie');

        if (isset($data['cours_id'])) {
            $cours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
            if ($cours) {
                $seance->setCours($cours);
            }
        }

        if (isset($data['salle_id'])) {
            $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
            if ($salle) {
                $seance->setSalle($salle);
            }
        }

        $this->entityManager->persist($seance);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $seance->getId(),
            'message' => 'Séance créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_seances_update', methods: ['PUT'])]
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
        if (isset($data['statut'])) {
            $seance->setStatut($data['statut']);
        }

        if (isset($data['cours_id'])) {
            $cours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
            if ($cours) {
                $seance->setCours($cours);
            }
        }

        if (isset($data['salle_id'])) {
            $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
            if ($salle) {
                $seance->setSalle($salle);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Séance mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_seances_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $seance = $this->entityManager->getRepository(Seance::class)->find($id);

        if (!$seance) {
            return new JsonResponse(['error' => 'Séance non trouvée'], 404);
        }

        $this->entityManager->remove($seance);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Séance supprimée avec succès']);
    }

    #[Route('/{id}', name: 'api_seances_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $seance = $this->entityManager->getRepository(Seance::class)->find($id);

        if (!$seance) {
            return new JsonResponse(['error' => 'Séance non trouvée'], 404);
        }

        return new JsonResponse([
            'id' => $seance->getId(),
            'date' => $seance->getDate()->format('Y-m-d'),
            'heureDebut' => $seance->getHeureDebut()->format('H:i'),
            'heureFin' => $seance->getHeureFin()->format('H:i'),
            'statut' => $seance->getStatut(),
            'cours' => [
                'id' => $seance->getCours()->getId(),
                'code' => $seance->getCours()->getCode(),
                'intitule' => $seance->getCours()->getIntitule(),
                'niveau' => $seance->getCours()->getNiveau(),
                'filiere' => $seance->getCours()->getFiliere() ? [
                    'id' => $seance->getCours()->getFiliere()->getId(),
                    'nom' => $seance->getCours()->getFiliere()->getNom()
                ] : null,
                'options' => $seance->getCours()->getOptions() ? [
                    'id' => $seance->getCours()->getOptions()->getId(),
                    'nom' => $seance->getCours()->getOptions()->getNom()
                ] : null
            ],
            'salle' => [
                'id' => $seance->getSalle()->getId(),
                'nom' => $seance->getSalle()->getNom(),
                'capacite' => $seance->getSalle()->getCapacite()
            ]
        ]);
    }
}
