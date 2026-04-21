<?php

namespace App\Controller;

use App\Entity\Etudiant;
use App\Entity\Enseignant;
use App\Entity\Cours;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/dashboard')]
class DashboardController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('', name: 'api_dashboard_stats', methods: ['GET'])]
    public function getStats(): JsonResponse
    {
        try {
            // Test simple avec des données statiques pour diagnostiquer
            $etudiantRepo = $this->entityManager->getRepository(Etudiant::class);
            $enseignantRepo = $this->entityManager->getRepository(Enseignant::class);
            $coursRepo = $this->entityManager->getRepository(Cours::class);

            // Statistiques générales
            $totalEtudiants = $etudiantRepo->count([]);
            $totalEnseignants = $enseignantRepo->count([]);
            $totalCours = $coursRepo->count([]);

            return new JsonResponse([
                'stats' => [
                    'totalEtudiants' => $totalEtudiants,
                    'totalEnseignants' => $totalEnseignants,
                    'totalCours' => $totalCours,
                    'seancesAujourdhui' => 0
                ],
                'recentActivities' => [],
                'monthlyStats' => [],
                'filiereStats' => []
            ]);

        } catch (\Exception $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des statistiques',
                'details' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ], 500);
        }
    }

    #[Route('/presence-stats', name: 'api_dashboard_presence_stats', methods: ['GET'])]
    public function getPresenceStats(): JsonResponse
    {
        try {
            return new JsonResponse([]);

        } catch (\Exception $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des statistiques de présence',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
