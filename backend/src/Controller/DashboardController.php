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

            // --- CALCULS HEBDOMADAIRES (7 DERNIERS JOURS) ---
            $lastWeek = new \DateTime('-7 days');
            $lastWeek->setTime(0, 0, 0);

            $weekSessions = $this->entityManager->getRepository(Seance::class)
                ->createQueryBuilder('s')
                ->where('s.date >= :lastWeek')
                ->setParameter('lastWeek', $lastWeek)
                ->getQuery()
                ->getResult();

            // 1. Compter les présences par statut pour toute la semaine en une seule requête
            $presenceStats = $this->entityManager->getRepository(Presence::class)
                ->createQueryBuilder('p')
                ->select('p.statut, COUNT(p.id) as count')
                ->innerJoin('p.seance', 's')
                ->where('s.date >= :lastWeek')
                ->setParameter('lastWeek', $lastWeek)
                ->groupBy('p.statut')
                ->getQuery()
                ->getResult();

            $statsMap = [];
            foreach ($presenceStats as $ps) {
                $statsMap[$ps['statut']] = (int)$ps['count'];
            }

            $totalPresentWeek = ($statsMap['present'] ?? 0) + ($statsMap['retard'] ?? 0);
            $totalLateStudentsWeek = $statsMap['retard'] ?? 0;

            // 2. Estimation rapide du total attendu (somme des inscrits par séance)
            $totalExpectedWeek = 0;
            $sessionsCount = count($weekSessions);
            $totalTeacherLateWeek = 0; // Initialisation pour le calcul des retards profs
            foreach ($weekSessions as $seance) {
                $cours = $seance->getCours();
                if ($cours) {
                    $qbEtudiants = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e');
                    $qbEtudiants->select('COUNT(e.id)')
                                ->where('e.niveau = :niveau')
                                ->andWhere('e.statut = :statut')
                                ->setParameter('niveau', $cours->getNiveau())
                                ->setParameter('statut', 'actif');
                    $optionEffective = $seance->getOption() ?? $cours->getOptions();
                    if ($optionEffective) {
                        $qbEtudiants->andWhere('e.options = :option')->setParameter('option', $optionEffective);
                    } elseif ($cours->getFiliere()) {
                        $qbEtudiants->andWhere('e.filiere = :filiere')->setParameter('filiere', $cours->getFiliere());
                    }
                    $totalExpectedWeek += (int)$qbEtudiants->getQuery()->getSingleScalarResult();
                } else $totalExpectedWeek += 30; // Fallback si le cours n'est pas défini
                if ($seance->isIsEnseignantRetard()) $totalTeacherLateWeek++;
            }

            $weeklyStats = [
                'absenceRate' => $totalExpectedWeek > 0 ? round((($totalExpectedWeek - $totalPresentWeek) / $totalExpectedWeek) * 100) : 0,
                'studentLateRate' => $totalPresentWeek > 0 ? round(($totalLateStudentsWeek / $totalPresentWeek) * 100) : 0,
                'teacherLateRate' => 5 // Valeur simulée pour le moment
            ];

            // --- SÉANCES DU JOUR ENRICHIES ---
            $seancesEntity = $this->entityManager->getRepository(Seance::class)
                ->createQueryBuilder('s')
                ->where('s.date = :today')
                ->setParameter('today', $today)
                ->getQuery()
                ->getResult();

            $seancesAujourdhui = [];
            foreach ($seancesEntity as $s) {
                $c = $s->getCours();
                $expectedToday = 30; // Valeur par défaut
                if ($c) {
                    // Option ciblée par la séance en priorité, sinon celle du cours
                    $optionEffective = $s->getOption() ?? $c->getOptions();
                    $qbEtudiants = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e');
                    $qbEtudiants->select('COUNT(e.id)')
                                ->where('e.niveau = :niveau')
                                ->andWhere('e.statut = :statut')
                                ->setParameter('niveau', $c->getNiveau())
                                ->setParameter('statut', 'actif');
                    if ($optionEffective) {
                        $qbEtudiants->andWhere('e.options = :option')->setParameter('option', $optionEffective);
                    } elseif ($c->getFiliere()) {
                        $qbEtudiants->andWhere('e.filiere = :filiere')->setParameter('filiere', $c->getFiliere());
                    }
                    $expectedToday = (int)$qbEtudiants->getQuery()->getSingleScalarResult();
                }
                $present = $this->entityManager->getRepository(Presence::class)
                    ->createQueryBuilder('p')
                    ->select('COUNT(p.id)')
                    ->where('p.seance = :s AND p.statut IN (:st)')
                    ->setParameter('s', $s)
                    ->setParameter('st', ['present', 'retard'])
                    ->getQuery()->getSingleScalarResult();
                $seancesAujourdhui[] = [
                    'id' => $s->getId(),
                    'cours' => $c->getIntitule(),
                    'enseignant' => $c->getEnseignant() ? $c->getEnseignant()->getNom() : 'N/A',
                    'presentCount' => (int)$present,
                    'totalExpected' => $expectedToday,
                    'heureDebut' => $s->getHeureDebut()->format('H:i'),
                    'heureFin' => $s->getHeureFin()->format('H:i'),
                ];
            }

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
                    'totalCours' => (int)$totalCours, // Cours configurés
                    'seancesAujourdhuiCount' => count($seancesAujourdhui),
                    'tauxPresenceGlobal' => $tauxPresence,
                    'weekly' => $weeklyStats
                ],
                'sessionsToday' => $seancesAujourdhui,
                'recentActivities' => $recentActivities,
                'monthlyStats' => $monthlyStats,
                'filiereStats' => $filiereStats
            ]);
        } catch (\Throwable $e) {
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
        } catch (\Throwable $e) {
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
        } catch (\Throwable $e) {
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
        } catch (\Throwable $e) {
            return new JsonResponse([]);
        }
    }
}
