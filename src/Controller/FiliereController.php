<?php

namespace App\Controller;

use App\Entity\Filiere;
use App\Entity\Options;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/filieres')]
class FiliereController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_filieres_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $filieres = $this->entityManager->getRepository(Filiere::class)->findAll();

        $data = [];
        foreach ($filieres as $filiere) {
            // Récupérer les options associées
            $options = $this->entityManager->getRepository(Options::class)->findBy(['filiere' => $filiere]);
            
            $optionsList = [];
            foreach ($options as $option) {
                $optionsList[] = [
                    'id' => $option->getId(),
                    'nom' => $option->getNom(),
                    'code' => $option->getCode(),
                    'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null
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

        $filiere = new Filiere();
        $filiere->setNom($data['nom']);
        $filiere->setCode($data['code']);

        $this->entityManager->persist($filiere);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $filiere->getId(),
            'message' => 'Filière créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_filieres_update', methods: ['PUT'])]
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

    #[Route('/{id}', name: 'api_filieres_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        $this->entityManager->remove($filiere);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Filière supprimée avec succès']);
    }

    #[Route('/{id}', name: 'api_filieres_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        // Récupérer les options associées
        $options = $this->entityManager->getRepository(Options::class)->findBy(['filiere' => $filiere]);
        
        $optionsList = [];
        foreach ($options as $option) {
            $optionsList[] = [
                'id' => $option->getId(),
                'nom' => $option->getNom(),
                'code' => $option->getCode(),
                'filiere_id' => $option->getFiliere() ? $option->getFiliere()->getId() : null
            ];
        }

        return new JsonResponse([
            'id' => $filiere->getId(),
            'nom' => $filiere->getNom(),
            'code' => $filiere->getCode(),
            'options' => $optionsList
        ]);
    }
}
