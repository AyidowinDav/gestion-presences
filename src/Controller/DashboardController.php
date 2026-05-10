<?php

namespace App\Controller;

use App\Entity\Cours;
use App\Entity\Enseignant;
use App\Entity\Etudiant;
use App\Entity\Filiere;
use App\Entity\Presence;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api')]
class DashboardController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/dashboard', name: 'api_dashboard_stats', methods: ['GET'])]
    public function getStats(): JsonResponse
    {
        try {
            $today = new \DateTime();
            $today->setTime(0, 0, 0);

            $totalEtudiants = $this->entityManager->getRepository(Etudiant::class)->count([]);
            $totalEnseignants = $this->entityManager->getRepository(Enseignant::class)->count([]);
            $totalCours = $this->entityManager->getRepository(Cours::class)->count([]);

            // Séances du jour
            $seancesAujourdhui = $this->entityManager->getRepository(Seance::class)
                ->createQueryBuilder('s')
                ->select('COUNT(s.id)')
                ->where('s.date = :today')
                ->setParameter('today', $today)
                ->getQuery()
                ->getSingleScalarResult();

            // Présences du jour
            $presencesAujourdhui = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('COUNT(p.id)')
                ->join('p.seance', 's')
                ->where('s.date = :today')
                ->setParameter('today', $today)
                ->getQuery()
                ->getSingleScalarResult();

            // Taux de présence global (30 derniers jours)
            $dateDebut = new \DateTime('-30 days');
            $totalPresences = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('COUNT(p.id)')
                ->join('p.seance', 's')
                ->where('s.date >= :dateDebut')
                ->setParameter('dateDebut', $dateDebut)
                ->getQuery()
                ->getSingleScalarResult();

            $presentsCount = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('COUNT(p.id)')
                ->join('p.seance', 's')
                ->where('s.date >= :dateDebut')
                ->andWhere('p.statut IN (:statuts)')
                ->setParameter('dateDebut', $dateDebut)
                ->setParameter('statuts', ['present', 'retard'])
                ->getQuery()
                ->getSingleScalarResult();

            $tauxPresence = $totalPresences > 0
                ? round(($presentsCount / $totalPresences) * 100, 1)
                : 0;

            // Activités récentes (10 dernières présences)
            $recentPresences = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->leftJoin('p.etudiant', 'e')
                ->leftJoin('p.seance', 's')
                ->leftJoin('s.cours', 'c')
                ->select('p', 'e', 's', 'c')
                ->orderBy('p.heureEntree', 'DESC')
                ->setMaxResults(10)
                ->getQuery()
                ->getResult();

            $recentActivities = [];
            foreach ($recentPresences as $presence) {
                $recentActivities[] = [
                    'id' => $presence->getId(),
                    'type' => 'presence',
                    'message' => sprintf(
                        '%s %s - %s (%s)',
                        $presence->getEtudiant()->getPrenom(),
                        $presence->getEtudiant()->getNom(),
                        $presence->getSeance()->getCours()->getIntitule(),
                        $presence->getStatut()
                    ),
                    'heure' => $presence->getHeureEntree()->format('H:i'),
                    'date' => $presence->getHeureEntree()->format('Y-m-d'),
                    'statut' => $presence->getStatut()
                ];
            }

            // Stats par filière
            $filieres = $this->entityManager->getRepository(Filiere::class)->findAll();
            $filiereStats = [];
            foreach ($filieres as $filiere) {
                $nbEtudiants = $this->entityManager->getRepository(Etudiant::class)
                    ->count(['filiere' => $filiere]);
                $filiereStats[] = [
                    'id' => $filiere->getId(),
                    'nom' => $filiere->getNom(),
                    'code' => $filiere->getCode(),
                    'nbEtudiants' => $nbEtudiants
                ];
            }

            // Stats mensuelles (6 derniers mois)
            $monthlyStats = [];
            for ($i = 5; $i >= 0; $i--) {
                $moisDebut = new \DateTime("first day of -$i months");
                $moisDebut->setTime(0, 0, 0);
                $moisFin = new \DateTime("last day of -$i months");
                $moisFin->setTime(23, 59, 59);

                $nbPresences = $this->entityManager->getRepository(Presence::class)
                    ->createQueryBuilder('p')
                    ->select('COUNT(p.id)')
                    ->join('p.seance', 's')
                    ->where('s.date BETWEEN :debut AND :fin')
                    ->setParameter('debut', $moisDebut)
                    ->setParameter('fin', $moisFin)
                    ->getQuery()
                    ->getSingleScalarResult();

                $monthlyStats[] = [
                    'mois' => $moisDebut->format('M Y'),
                    'nbPresences' => (int)$nbPresences
                ];
            }

            return new JsonResponse([
                'stats' => [
                    'totalEtudiants' => (int)$totalEtudiants,
                    'totalEnseignants' => (int)$totalEnseignants,
                    'totalCours' => (int)$totalCours,
                    'seancesAujourdhui' => (int)$seancesAujourdhui,
                    'presencesAujourdhui' => (int)$presencesAujourdhui,
                    'tauxPresence' => $tauxPresence
                ],
                'recentActivities' => $recentActivities,
                'monthlyStats' => $monthlyStats,
                'filiereStats' => $filiereStats
            ]);
        } catch (\Exception $e) {
            return new JsonResponse([
                'error' => 'Erreur lors de la récupération des statistiques',
                'details' => $e->getMessage()
            ], 500);
        }
    }

    #[Route('/recent-activities', name: 'api_recent_activities', methods: ['GET'])]
    public function getRecentActivities(): JsonResponse
    {
        try {
            $recentPresences = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->leftJoin('p.etudiant', 'e')
                ->leftJoin('p.seance', 's')
                ->leftJoin('s.cours', 'c')
                ->select('p', 'e', 's', 'c')
                ->orderBy('p.heureEntree', 'DESC')
                ->setMaxResults(20)
                ->getQuery()
                ->getResult();

            $data = [];
            foreach ($recentPresences as $presence) {
                $data[] = [
                    'id' => $presence->getId(),
                    'type' => 'presence',
                    'message' => sprintf(
                        '%s %s pointé(e) en %s',
                        $presence->getEtudiant()->getPrenom(),
                        $presence->getEtudiant()->getNom(),
                        $presence->getSeance()->getCours()->getIntitule()
                    ),
                    'heure' => $presence->getHeureEntree()->format('H:i'),
                    'date' => $presence->getHeureEntree()->format('Y-m-d'),
                    'statut' => $presence->getStatut(),
                    'mode' => $presence->getModeEntree()
                ];
            }

            return new JsonResponse($data);
        } catch (\Exception $e) {
            return new JsonResponse([], 200);
        }
    }

    #[Route('/reports/generate', name: 'api_reports_generate', methods: ['GET'])]
    public function generateReport(): JsonResponse
    {
        return new JsonResponse([
            'message' => 'Génération de rapport en cours',
            'url' => null,
            'status' => 'pending'
        ]);
    }

    #[Route('/reports/recent', name: 'api_reports_recent', methods: ['GET'])]
    public function getRecentReports(): JsonResponse
    {
        return new JsonResponse([]);
    }

    #[Route('/reports/stats', name: 'api_reports_stats', methods: ['GET'])]
    public function getReportStats(): JsonResponse
    {
        try {
            $totalPresences = $this->entityManager->getRepository(Presence::class)->count([]);
            $presentsCount = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('COUNT(p.id)')
                ->where('p.statut IN (:statuts)')
                ->setParameter('statuts', ['present', 'retard'])
                ->getQuery()
                ->getSingleScalarResult();

            $tauxPresence = $totalPresences > 0
                ? round(($presentsCount / $totalPresences) * 100, 1)
                : 0;

            return new JsonResponse([
                'totalPresences' => (int)$totalPresences,
                'tauxPresence' => $tauxPresence,
                'totalRapports' => 0
            ]);
        } catch (\Exception $e) {
            return new JsonResponse(['totalPresences' => 0, 'tauxPresence' => 0, 'totalRapports' => 0]);
        }
    }

    #[Route('/dashboard/presence-stats', name: 'api_dashboard_presence_stats', methods: ['GET'])]
    public function getPresenceStats(): JsonResponse
    {
        try {
            $stats = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('p.statut, COUNT(p.id) as total')
                ->groupBy('p.statut')
                ->getQuery()
                ->getResult();

            $result = [];
            foreach ($stats as $stat) {
                $result[$stat['statut']] = (int)$stat['total'];
            }

            return new JsonResponse($result);
        } catch (\Exception $e) {
            return new JsonResponse([]);
        }
    }
}
