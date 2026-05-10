<?php

namespace App\Controller;

use App\Entity\Options;
use App\Entity\Filiere;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/options')]
class OptionsController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/by-filiere/{filiereId}', name: 'api_options_by_filiere', methods: ['GET'])]
    public function getByFiliere(int $filiereId): JsonResponse
    {
        $options = $this->entityManager->getRepository(Options::class)
            ->createQueryBuilder('o')
            ->leftJoin('o.filiere', 'f')
            ->select('o', 'f')
            ->where('o.filiere = :filiereId')
            ->setParameter('filiereId', $filiereId)
            ->getQuery()
            ->getResult();

        $data = [];
        foreach ($options as $option) {
            $data[] = [
                'id' => $option->getId(),
                'nom' => $option->getNom(),
                'code' => $option->getCode(),
                'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null,
                'filiere' => $option->getFiliere() ? [
                    'id' => $option->getFiliere()->getId(),
                    'nom' => $option->getFiliere()->getNom(),
                    'code' => $option->getFiliere()->getCode()
                ] : null
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('/check-unique', name: 'api_options_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        $nom = $request->query->get('nom', '');
        $code = $request->query->get('code', '');
        $filiereId = $request->query->get('filiere_id');
        $excludeId = $request->query->get('exclude_id');

        $qb = $this->entityManager->getRepository(Options::class)->createQueryBuilder('o')
            ->where('(o.nom = :nom OR o.code = :code)')
            ->setParameter('nom', $nom)
            ->setParameter('code', $code);

        if ($filiereId) {
            $qb->andWhere('o.filiere = :filiereId')->setParameter('filiereId', $filiereId);
        }

        if ($excludeId) {
            $qb->andWhere('o.id != :excludeId')->setParameter('excludeId', $excludeId);
        }

        $count = $qb->select('COUNT(o.id)')->getQuery()->getSingleScalarResult();

        return new JsonResponse(['isUnique' => (int)$count === 0]);
    }

    #[Route('', name: 'api_options_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');

        $qb = $this->entityManager->getRepository(Options::class)->createQueryBuilder('o')
            ->leftJoin('o.filiere', 'f')
            ->select('o', 'f');

        if ($filiereId) {
            $qb->andWhere('o.filiere = :filiereId')
               ->setParameter('filiereId', $filiereId);
        }

        $options = $qb->getQuery()->getResult();

        $data = [];
        foreach ($options as $option) {
            $data[] = [
                'id' => $option->getId(),
                'nom' => $option->getNom(),
                'code' => $option->getCode(),
                'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null,
                'filiere' => $option->getFiliere() ? [
                    'id' => $option->getFiliere()->getId(),
                    'nom' => $option->getFiliere()->getNom(),
                    'code' => $option->getFiliere()->getCode()
                ] : null
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_options_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['nom']) || !isset($data['code'])) {
            return new JsonResponse(['error' => 'Le nom et le code sont requis'], 400);
        }

        $option = new Options();
        $option->setNom($data['nom']);
        $option->setCode($data['code']);

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $option->setFiliere($filiere);
            }
        }

        $this->entityManager->persist($option);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $option->getId(),
            'nom' => $option->getNom(),
            'code' => $option->getCode(),
            'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null,
            'message' => 'Option créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_options_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $option = $this->entityManager->getRepository(Options::class)->find($id);

        if (!$option) {
            return new JsonResponse(['error' => 'Option non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom'])) {
            $option->setNom($data['nom']);
        }
        if (isset($data['code'])) {
            $option->setCode($data['code']);
        }

        if (isset($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $option->setFiliere($filiere);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Option mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_options_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $option = $this->entityManager->getRepository(Options::class)->find($id);

        if (!$option) {
            return new JsonResponse(['error' => 'Option non trouvée'], 404);
        }

        $this->entityManager->remove($option);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Option supprimée avec succès']);
    }

    #[Route('/{id}', name: 'api_options_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $option = $this->entityManager->getRepository(Options::class)->find($id);

        if (!$option) {
            return new JsonResponse(['error' => 'Option non trouvée'], 404);
        }

        return new JsonResponse([
            'id' => $option->getId(),
            'nom' => $option->getNom(),
            'code' => $option->getCode(),
            'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null,
            'filiere' => $option->getFiliere() ? [
                'id' => $option->getFiliere()->getId(),
                'nom' => $option->getFiliere()->getNom(),
                'code' => $option->getFiliere()->getCode()
            ] : null
        ]);
    }
}
