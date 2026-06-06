<?php

namespace App\Controller;

use App\Entity\Cours;
use App\Entity\Etudiant;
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

    private function formatFiliere(Filiere $filiere): array
    {
        $optionsList = [];
        foreach ($filiere->getOptions() as $option) {
            $optionsList[] = [
                'id'   => $option->getId(),
                'nom'  => $option->getNom(),
                'code' => $option->getCode(),
            ];
        }

        return [
            'id'      => $filiere->getId(),
            'nom'     => $filiere->getNom(),
            'code'    => $filiere->getCode(),
            'options' => $optionsList,
        ];
    }

    #[Route('/check-unique', name: 'api_filieres_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        try {
            $nom       = $request->query->get('nom', '');
            $code      = $request->query->get('code', '');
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
            $data[] = $this->formatFiliere($filiere);
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_filieres_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        try {
            $data = json_decode($request->getContent(), true);

            if (!isset($data['nom']) || !isset($data['code'])) {
                return new JsonResponse(['error' => 'Le nom et le code sont requis'], 400);
            }

            // Au moins une option est obligatoire
            $optionsData = $data['options'] ?? [];
            $optionsValides = array_filter($optionsData, fn($o) => !empty($o['nom']) && !empty($o['code']));
            if (empty($optionsValides)) {
                return new JsonResponse([
                    'error'   => 'Au moins une option est requise',
                    'message' => 'Une filière doit être créée avec au moins une option (spécialisation).',
                ], 400);
            }

            $filiere = new Filiere();
            $filiere->setNom($data['nom']);
            $filiere->setCode($data['code']);
            $this->entityManager->persist($filiere);

            // Création atomique des options
            foreach ($optionsValides as $od) {
                $option = new Options();
                $option->setNom($od['nom']);
                $option->setCode(strtoupper($od['code']));
                $option->setFiliere($filiere);
                $this->entityManager->persist($option);
            }

            $this->entityManager->flush();

            return new JsonResponse(
                $this->formatFiliere($filiere) + ['message' => 'Filière et options créées avec succès'],
                201
            );
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error'   => 'Erreur lors de la création de la filière',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    #[Route('/{id}', name: 'api_filieres_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        return new JsonResponse($this->formatFiliere($filiere));
    }

    #[Route('/{id}', name: 'api_filieres_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $filiere = $this->entityManager->getRepository(Filiere::class)->find($id);

        if (!$filiere) {
            return new JsonResponse(['error' => 'Filière non trouvée'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['nom']))  $filiere->setNom($data['nom']);
        if (isset($data['code'])) $filiere->setCode($data['code']);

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

        $em = $this->entityManager;

        $etudiantsCount = (int) $em->getRepository(Etudiant::class)
            ->createQueryBuilder('e')->select('COUNT(e.id)')
            ->where('e.filiere = :id')->setParameter('id', $id)
            ->getQuery()->getSingleScalarResult();

        $coursCount = (int) $em->getRepository(Cours::class)
            ->createQueryBuilder('c')->select('COUNT(DISTINCT c.id)')
            ->innerJoin('c.filieres', 'f')
            ->where('f.id = :id')->setParameter('id', $id)
            ->getQuery()->getSingleScalarResult();

        $blockers = [];
        if ($etudiantsCount > 0) $blockers[] = "$etudiantsCount étudiant(s)";
        if ($coursCount > 0)     $blockers[] = "$coursCount cours";
        if ($filiere->getOptions()->count() > 0) $blockers[] = $filiere->getOptions()->count() . " option(s)";

        if (!empty($blockers)) {
            return new JsonResponse([
                'error'   => 'Impossible de supprimer cette filière',
                'message' => 'Supprimez d\'abord : ' . implode(', ', $blockers) . ' rattaché(s) à cette filière.',
            ], 400);
        }

        try {
            $em->remove($filiere);
            $em->flush();
            return new JsonResponse(['message' => 'Filière supprimée avec succès']);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error'   => 'Erreur lors de la suppression',
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
