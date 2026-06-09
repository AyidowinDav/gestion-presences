<?php

namespace App\Controller;

use App\Entity\AnneeAcademique;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/annees-academiques')]
class AnneeAcademiqueController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    private function format(AnneeAcademique $annee): array
    {
        return [
            'id'              => $annee->getId(),
            'anneeAcademique' => $annee->getAnneeAcademique(),
        ];
    }

    #[Route('', name: 'api_annees_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $annees = $this->entityManager->getRepository(AnneeAcademique::class)
            ->findBy([], ['anneeAcademique' => 'DESC']);

        return new JsonResponse(array_map(fn(AnneeAcademique $a) => $this->format($a), $annees));
    }

    #[Route('', name: 'api_annees_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (empty($data['anneeAcademique'])) {
            return new JsonResponse(['error' => "L'année académique est requise (ex : 2025-2026)"], 400);
        }

        $exists = $this->entityManager->getRepository(AnneeAcademique::class)
            ->findOneBy(['anneeAcademique' => $data['anneeAcademique']]);
        if ($exists) {
            return new JsonResponse(['error' => 'Cette année académique existe déjà'], 400);
        }

        $annee = new AnneeAcademique();
        $annee->setAnneeAcademique($data['anneeAcademique']);
        $this->entityManager->persist($annee);
        $this->entityManager->flush();

        return new JsonResponse($this->format($annee), 201);
    }

    #[Route('/{id}', name: 'api_annees_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $annee = $this->entityManager->getRepository(AnneeAcademique::class)->find($id);
        if (!$annee) {
            return new JsonResponse(['error' => 'Année académique non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);
        if (isset($data['anneeAcademique'])) {
            $annee->setAnneeAcademique($data['anneeAcademique']);
        }
        $this->entityManager->flush();

        return new JsonResponse($this->format($annee));
    }

    #[Route('/{id}', name: 'api_annees_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $annee = $this->entityManager->getRepository(AnneeAcademique::class)->find($id);
        if (!$annee) {
            return new JsonResponse(['error' => 'Année académique non trouvée'], 404);
        }

        if ($annee->getInscriptions()->count() > 0) {
            return new JsonResponse([
                'error'   => 'Impossible de supprimer cette année',
                'message' => 'Des inscriptions y sont rattachées.',
            ], 400);
        }

        $this->entityManager->remove($annee);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Année académique supprimée avec succès']);
    }
}
