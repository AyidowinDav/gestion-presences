<?php

namespace App\Controller;

use App\Entity\Salle;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/salles')]
class SalleController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_salles_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $salles = $this->entityManager->getRepository(Salle::class)->findAll();

        $data = [];
        foreach ($salles as $salle) {
            $data[] = [
                'id' => $salle->getId(),
                'nom' => $salle->getNom(),
                'capacite' => $salle->getCapacite()
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_salles_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $salle = new Salle();
        $salle->setNom($data['nom']);
        $salle->setCapacite($data['capacite']);

        $this->entityManager->persist($salle);
        $this->entityManager->flush();

        return new JsonResponse([
            'id' => $salle->getId(),
            'message' => 'Salle créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_salles_update', methods: ['PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $salle = $this->entityManager->getRepository(Salle::class)->find($id);

        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom'])) {
            $salle->setNom($data['nom']);
        }
        if (isset($data['capacite'])) {
            $salle->setCapacite($data['capacite']);
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Salle mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_salles_delete', methods: ['DELETE'])]
    public function delete(int $id): JsonResponse
    {
        $salle = $this->entityManager->getRepository(Salle::class)->find($id);

        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        $this->entityManager->remove($salle);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Salle supprimée avec succès']);
    }

    #[Route('/{id}', name: 'api_salles_show', methods: ['GET'])]
    public function show(int $id): JsonResponse
    {
        $salle = $this->entityManager->getRepository(Salle::class)->find($id);

        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        return new JsonResponse([
            'id' => $salle->getId(),
            'nom' => $salle->getNom(),
            'capacite' => $salle->getCapacite()
        ]);
    }
}
