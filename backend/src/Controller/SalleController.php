<?php

namespace App\Controller;

use App\Entity\Centre;
use App\Entity\Salle;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/salles')]
class SalleController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/check-unique', name: 'api_salles_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        $nom = $request->query->get('nom', '');
        $excludeId = $request->query->get('exclude_id');

        $qb = $this->entityManager->getRepository(Salle::class)->createQueryBuilder('s')
            ->select('COUNT(s.id)')
            ->where('s.nom = :nom')
            ->setParameter('nom', $nom);

        if ($excludeId) {
            $qb->andWhere('s.id != :excludeId')->setParameter('excludeId', $excludeId);
        }

        $count = $qb->getQuery()->getSingleScalarResult();

        return new JsonResponse(['isUnique' => (int)$count === 0]);
    }

    #[Route('', name: 'api_salles_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $salles = $this->entityManager->getRepository(Salle::class)->findAll();

        $data = [];
        foreach ($salles as $salle) {
            $centre = $salle->getCentre();
            $data[] = [
                'id' => $salle->getId(),
                'nom' => $salle->getNom(),
                'capacite' => $salle->getCapacite(),
                'centre' => $centre ? ['id' => $centre->getId(), 'nom' => $centre->getNom()] : null,
            ];
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_salles_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['nom']) || !isset($data['capacite'])) {
            return new JsonResponse(['error' => 'Le nom et la capacité sont requis'], 400);
        }

        // Vérifier unicité du nom
        $existing = $this->entityManager->getRepository(Salle::class)->findOneBy(['nom' => $data['nom']]);
        if ($existing) {
            return new JsonResponse(['error' => 'Une salle avec ce nom existe déjà'], 409);
        }

        $salle = new Salle();
        $salle->setNom($data['nom']);
        $salle->setCapacite((int)$data['capacite']);

        if (!empty($data['centre_id'])) {
            $centre = $this->entityManager->getRepository(Centre::class)->find($data['centre_id']);
            if (!$centre) {
                return new JsonResponse(['error' => 'Centre introuvable'], 404);
            }
            $salle->setCentre($centre);
        }

        $this->entityManager->persist($salle);
        $this->entityManager->flush();

        $centre = $salle->getCentre();

        return new JsonResponse([
            'id' => $salle->getId(),
            'nom' => $salle->getNom(),
            'capacite' => $salle->getCapacite(),
            'centre' => $centre ? ['id' => $centre->getId(), 'nom' => $centre->getNom()] : null,
            'message' => 'Salle créée avec succès'
        ], 201);
    }

    #[Route('/{id}', name: 'api_salles_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        try {
            $salle = $this->entityManager->getRepository(Salle::class)->find($id);

            if (!$salle) {
                return new JsonResponse(['error' => 'Salle non trouvée'], 404);
            }

            $centre = $salle->getCentre();

            return new JsonResponse([
                'id' => $salle->getId(),
                'nom' => $salle->getNom(),
                'capacite' => $salle->getCapacite(),
                'centre' => $centre ? ['id' => $centre->getId(), 'nom' => $centre->getNom()] : null,
            ]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la récupération de la salle', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_salles_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $salle = $this->entityManager->getRepository(Salle::class)->find($id);

        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom']) && $data['nom'] !== $salle->getNom()) {
            $existing = $this->entityManager->getRepository(Salle::class)->findOneBy(['nom' => $data['nom']]);
            if ($existing) {
                return new JsonResponse(['error' => 'Une salle avec ce nom existe déjà'], 409);
            }
            $salle->setNom($data['nom']);
        }
        if (isset($data['capacite'])) {
            $salle->setCapacite((int)$data['capacite']);
        }
        if (array_key_exists('centre_id', $data)) {
            if (empty($data['centre_id'])) {
                $salle->setCentre(null);
            } else {
                $centre = $this->entityManager->getRepository(Centre::class)->find($data['centre_id']);
                if (!$centre) {
                    return new JsonResponse(['error' => 'Centre introuvable'], 404);
                }
                $salle->setCentre($centre);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Salle mise à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_salles_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $salle = $this->entityManager->getRepository(Salle::class)->find($id);

        if (!$salle) {
            return new JsonResponse(['error' => 'Salle non trouvée'], 404);
        }

        $seancesCount = (int) $this->entityManager->getRepository(Seance::class)
            ->createQueryBuilder('s')->select('COUNT(s.id)')
            ->where('s.salle = :salle')->setParameter('salle', $salle)
            ->getQuery()->getSingleScalarResult();

        if ($seancesCount > 0) {
            return new JsonResponse([
                'error'   => 'Suppression impossible',
                'message' => "Cette salle est utilisée dans $seancesCount séance(s). Supprimez-les d'abord.",
            ], 400);
        }

        $this->entityManager->remove($salle);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Salle supprimée avec succès']);
    }
}
