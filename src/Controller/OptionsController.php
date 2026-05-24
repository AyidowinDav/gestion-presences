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

    private function formatOption(Options $option): array
    {
        return [
            'id'         => $option->getId(),
            'nom'        => $option->getNom(),
            'code'       => $option->getCode(),
            'filiere_id' => $option->getFiliere()?->getId(),
            'filiere'    => $option->getFiliere() ? [
                'id'   => $option->getFiliere()->getId(),
                'nom'  => $option->getFiliere()->getNom(),
                'code' => $option->getFiliere()->getCode(),
            ] : null,
        ];
    }

    #[Route('/check-unique', name: 'api_options_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        try {
            $nom       = $request->query->get('nom', '');
            $code      = $request->query->get('code', '');
            $excludeId = $request->query->get('exclude_id');

            $qb = $this->entityManager->getRepository(Options::class)->createQueryBuilder('o')
                ->where('(o.nom = :nom OR o.code = :code)')
                ->setParameter('nom', $nom)
                ->setParameter('code', $code);

            if ($excludeId) {
                $qb->andWhere('o.id != :excludeId')->setParameter('excludeId', $excludeId);
            }

            $count = $qb->select('COUNT(o.id)')->getQuery()->getSingleScalarResult();

            return new JsonResponse(['isUnique' => (int)$count === 0]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('', name: 'api_options_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        try {
            $options = $this->entityManager->getRepository(Options::class)->findAll();

            $data = [];
            foreach ($options as $option) {
                $data[] = $this->formatOption($option);
            }

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la récupération des options', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('', name: 'api_options_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            $data = json_decode($request->getContent(), true);

            if (!isset($data['nom']) || !isset($data['code'])) {
                return new JsonResponse(['error' => 'Le nom et le code sont requis'], 400);
            }

            $option = new Options();
            $option->setNom($data['nom']);
            $option->setCode($data['code']);

            if (!empty($data['filiere_id'])) {
                $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
                if ($filiere) {
                    $option->setFiliere($filiere);
                }
            }

            $this->entityManager->persist($option);
            $this->entityManager->flush();

            return new JsonResponse($this->formatOption($option) + ['message' => 'Option créée avec succès'], 201);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la création', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_options_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        try {
            $option = $this->entityManager->getRepository(Options::class)->find($id);

            if (!$option) {
                return new JsonResponse(['error' => 'Option non trouvée'], 404);
            }

            return new JsonResponse($this->formatOption($option));
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_options_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        try {
            $option = $this->entityManager->getRepository(Options::class)->find($id);

            if (!$option) {
                return new JsonResponse(['error' => 'Option non trouvée'], 404);
            }

            $data = json_decode($request->getContent(), true);

            if (isset($data['nom']))  $option->setNom($data['nom']);
            if (isset($data['code'])) $option->setCode($data['code']);

            if (array_key_exists('filiere_id', $data)) {
                if ($data['filiere_id']) {
                    $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
                    if ($filiere) $option->setFiliere($filiere);
                } else {
                    $option->setFiliere(null);
                }
            }

            $this->entityManager->flush();

            return new JsonResponse(['message' => 'Option mise à jour avec succès']);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la mise à jour', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_options_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        try {
            $option = $this->entityManager->getRepository(Options::class)->find($id);

            if (!$option) {
                return new JsonResponse(['error' => 'Option non trouvée'], 404);
            }

            // Détacher les étudiants et cours de cette option
            foreach ($option->getEtudiants() as $etudiant) {
                $etudiant->setOptions(null);
            }
            foreach ($option->getCours() as $cours) {
                $cours->setOptions(null);
            }

            $this->entityManager->remove($option);
            $this->entityManager->flush();

            return new JsonResponse(['message' => 'Option supprimée avec succès']);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la suppression', 'message' => $e->getMessage()], 500);
        }
    }
}
