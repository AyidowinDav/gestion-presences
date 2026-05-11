<?php

namespace App\Controller;

use App\Entity\Seance;
use App\Entity\Cours;
use App\Entity\Salle;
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
        } catch (\Exception $e) {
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

        $seance = new Seance();
        $seance->setDate(new \DateTime($data['date']));
        $seance->setHeureDebut(new \DateTime($data['heure_debut'] ?? '08:00'));
        $seance->setHeureFin(new \DateTime($data['heure_fin'] ?? '10:00'));
        $seance->setType($data['type'] ?? 'cours');
        $seance->setStatut($data['statut'] ?? 'planifie');

        $cours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
        if (!$cours) {
            return new JsonResponse(['error' => 'Cours non trouvé'], 404);
        }
        $seance->setCours($cours);

        $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }
        $seance->setSalle($salle);

        $this->entityManager->persist($seance);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $seance->getId(),
            'message' => 'Séance créée avec succès'
        ], 201);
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
        } catch (\Exception $e) {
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

        if (!empty($data['cours_id'])) {
            $cours = $this->entityManager->getRepository(Cours::class)->find($data['cours_id']);
            if ($cours) {
                $seance->setCours($cours);
            }
        }

        if (!empty($data['salle_id'])) {
            $salle = $this->entityManager->getRepository(Salle::class)->find($data['salle_id']);
            if ($salle) {
                $seance->setSalle($salle);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Séance mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_seances_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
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

    private function formatSeance(Seance $seance): array
    {
        return [
            'id' => $seance->getId(),
            'date' => $seance->getDate() ? $seance->getDate()->format('Y-m-d') : null,
            'heureDebut' => $seance->getHeureDebut() ? $seance->getHeureDebut()->format('H:i') : null,
            'heureFin' => $seance->getHeureFin() ? $seance->getHeureFin()->format('H:i') : null,
            'type' => $seance->getType(),
            'statut' => $seance->getStatut(),
'cours' => [
                'id' => $seance->getCours()->getId(),
                'code' => $seance->getCours()->getCode(),
                'intitule' => $seance->getCours()->getIntitule(),
                'niveau' => $seance->getCours()->getNiveau(),
                'enseignant' => $seance->getCours()->getEnseignant() ? [
                    'id' => $seance->getCours()->getEnseignant()->getId(),
                    'nom' => $seance->getCours()->getEnseignant()->getNom(),
                    'prenom' => $seance->getCours()->getEnseignant()->getPrenom(),
                    'grade' => $seance->getCours()->getEnseignant()->getGrade()
                ] : null,
                'filiere' => $seance->getCours()->getFiliere() ? [
                    'id' => $seance->getCours()->getFiliere()->getId(),
                    'nom' => $seance->getCours()->getFiliere()->getNom()
                ] : null,
                'options' => $seance->getCours()->getOptions() ? [
                    'id' => $seance->getCours()->getOptions()->getId(),
                    'nom' => $seance->getCours()->getOptions()->getNom(),
                    'code' => $seance->getCours()->getOptions()->getCode(),
                    'filiere_id' => $seance->getCours()->getOptions()->getFiliere() ? $seance->getCours()->getOptions()->getFiliere()->getId() : null,
                ] : null
            ],
            'salle' => [
                'id' => $seance->getSalle()->getId(),
                'nom' => $seance->getSalle()->getNom(),
                'capacite' => $seance->getSalle()->getCapacite()
            ]
        ];
    }
}
