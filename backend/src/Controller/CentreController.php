<?php

namespace App\Controller;

use App\Entity\Centre;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/centres')]
class CentreController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    private function formatCentre(Centre $centre): array
    {
        return [
            'id'       => $centre->getId(),
            'nom'      => $centre->getNom(),
            'nbSalles' => $centre->getSalles()->count(),
        ];
    }

    #[Route('', name: 'api_centres_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $centres = $this->entityManager->getRepository(Centre::class)->findAll();

        return new JsonResponse(array_map(fn(Centre $c) => $this->formatCentre($c), $centres));
    }

    #[Route('', name: 'api_centres_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (empty($data['nom'])) {
            return new JsonResponse(['error' => 'Le nom du centre est requis'], 400);
        }

        $exists = $this->entityManager->getRepository(Centre::class)->findOneBy(['nom' => $data['nom']]);
        if ($exists) {
            return new JsonResponse(['error' => 'Un centre avec ce nom existe déjà'], 400);
        }

        $centre = new Centre();
        $centre->setNom($data['nom']);
        $this->entityManager->persist($centre);
        $this->entityManager->flush();

        return new JsonResponse($this->formatCentre($centre), 201);
    }

    #[Route('/{id}', name: 'api_centres_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $centre = $this->entityManager->getRepository(Centre::class)->find($id);
        if (!$centre) {
            return new JsonResponse(['error' => 'Centre non trouvé'], 404);
        }

        return new JsonResponse($this->formatCentre($centre));
    }

    #[Route('/{id}', name: 'api_centres_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $centre = $this->entityManager->getRepository(Centre::class)->find($id);
        if (!$centre) {
            return new JsonResponse(['error' => 'Centre non trouvé'], 404);
        }

        $data = json_decode($request->getContent(), true);
        if (isset($data['nom'])) {
            $centre->setNom($data['nom']);
        }
        $this->entityManager->flush();

        return new JsonResponse($this->formatCentre($centre));
    }

    #[Route('/{id}', name: 'api_centres_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $centre = $this->entityManager->getRepository(Centre::class)->find($id);
        if (!$centre) {
            return new JsonResponse(['error' => 'Centre non trouvé'], 404);
        }

        if ($centre->getSalles()->count() > 0) {
            return new JsonResponse([
                'error'   => 'Impossible de supprimer ce centre',
                'message' => 'Des salles y sont rattachées.',
            ], 400);
        }

        $this->entityManager->remove($centre);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Centre supprimé avec succès']);
    }
}
