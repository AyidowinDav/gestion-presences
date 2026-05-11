<?php

namespace App\Controller;

use App\Entity\Filiere;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/filieres')]
class FiliereController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/check-unique', name: 'api_filieres_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        try {
            $nom = $request->query->get('nom', '');
            $code = $request->query->get('code', '');
            $excludeId = $request->query->get('exclude_id');

            $qb = $this->entityManager->getRepository(Filiere::class)->createQueryBuilder('f')
                ->select('COUNT(f.id)')
                ->where('f.nom = :nom OR f.code = :code')
                ->setParameter('nom', $nom)
                ->setParameter('code', $code);

            if ($excludeId) {
                $qb->andWhere('f.id != :excludeId')->setParameter('excludeId', $excludeId);
            }

            $count = $qb->getQuery()->getSingleScalarResult();

            return new JsonResponse(['isUnique' => (int)$count === 0]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('', name: 'api_filieres_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $filieres = $this->entityManager->getRepository(Filiere::class)->findAll();

        $data = [];
        foreach ($filieres as $filiere) {
            $options = $this->entityManager->getRepository(Options::class)->findBy(['filiere' => $filiere]);

            $optionsList = [];
            foreach ($options as $option) {
                $optionsList[] = [
                    'id' => $option->getId(),
                    'nom' => $option->getNom(),
                    'code' => $option->getCode(),
                    'filiere_id' => $filiere->getId()
                ];
            }

            $data[] = [
                'id' => $filiere->getId(),
                'nom' => $filiere->getNom(),
                'code' => $filiere->getCode(),
                'options' => $optionsList
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_filieres_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['nom']) || !isset($data['code'])) {
            return new JsonResponse(['error' => 'Le nom et le code sont requis'], 400);
        }

        $filiere = new Filiere();
        $filiere->setNom($data['nom']);
        $filiere->setCode($data['code']);

        $this->entityManager->persist($filiere);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $filiere->getId(),
            'nom' => $filiere->getNom(),
            'code' => $filiere->getCode(),
            'options' => [],
            'message' => 'Filière créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_filieres_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        $options = $this->entityManager->getRepository(Options::class)->findBy(['filiere' => $filiere]);
        $optionsList = [];
        foreach ($options as $option) {
            $optionsList[] = [
                'id' => $option->getId(),
                'nom' => $option->getNom(),
                'code' => $option->getCode(),
                'filiere_id' => $filiere->getId()
            ];
        }

        return new JsonResponse([
            'id' => $filiere->getId(),
            'nom' => $filiere->getNom(),
            'code' => $filiere->getCode(),
            'options' => $optionsList
        ]);
    }

    #[Route('/{id}', name: 'api_filieres_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom'])) {
            $filiere->setNom($data['nom']);
        }
        if (isset($data['code'])) {
            $filiere->setCode($data['code']);
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Filière mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_filieres_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        $optionsCount = $this->entityManager->getRepository(Options::class)
            ->createQueryBuilder('o')
            ->select('COUNT(o.id)')
            ->where('o.filiere = :filiereId')
            ->setParameter('filiereId', $id)
            ->getQuery()
            ->getSingleScalarResult();

        if ((int)$optionsCount > 0) {
            return new JsonResponse([
                'error' => 'Impossible de supprimer cette filière',
                'message' => 'Veuillez d\'abord supprimer toutes les options de cette filière.',
                'options_count' => (int)$optionsCount
            ], 400);
        }

        try {
            $this->entityManager->remove($filiere);
            $this->entityManager->flush();
            return new JsonResponse(['message' => 'Filière supprimée avec succès']);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la suppression',
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
