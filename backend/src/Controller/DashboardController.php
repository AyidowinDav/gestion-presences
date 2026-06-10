<?php

namespace App\Controller;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api')]
class DashboardController extends AbstractController
{
    public function __construct(
        private Connection $conn
    ) {}

    /** Taux de présence = (présents + retards) / total, arrondi 1 décimale. */
    private function taux(int|float $presents, int|float $total): float
    {
        return $total > 0 ? round($presents / $total * 100, 1) : 0.0;
    }

    #[Route('/dashboard', name: 'api_dashboard_stats', methods: ['GET'])]
    public function getStats(): JsonResponse
    {
        try {
            $c = $this->conn;

            // ── Cartes KPI ──────────────────────────────────────────────────
            $totalEtudiants   = (int) $c->fetchOne("SELECT COUNT(*) FROM etudiant WHERE statut = 'actif'");
            $totalEnseignants = (int) $c->fetchOne("SELECT COUNT(*) FROM enseignant");
            $totalCours       = (int) $c->fetchOne("SELECT COUNT(*) FROM cours");
            $totalSeances     = (int) $c->fetchOne("SELECT COUNT(*) FROM seance");
            $seancesAujCount  = (int) $c->fetchOne("SELECT COUNT(*) FROM seance WHERE date = CURDATE()");

            // ── Répartition globale des présences ÉTUDIANTS ─────────────────
            $breakdown = ['present' => 0, 'retard' => 0, 'absent' => 0];
            foreach ($c->fetchAllAssociative(
                "SELECT statut, COUNT(*) AS n FROM presence WHERE etudiant_id IS NOT NULL GROUP BY statut"
            ) as $r) {
                $breakdown[$r['statut']] = (int) $r['n'];
            }
            $globalPres  = $breakdown['present'] + $breakdown['retard'];
            $globalTotal = $globalPres + $breakdown['absent'];

            // ── Taux 30 jours ───────────────────────────────────────────────
            $row30 = $c->fetchAssociative(
                "SELECT SUM(p.statut IN ('present','retard')) AS pres, COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL AND s.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)"
            ) ?: ['pres' => 0, 'total' => 0];

            // ── Hebdomadaire (7 derniers jours) ─────────────────────────────
            $wk = ['present' => 0, 'retard' => 0, 'absent' => 0];
            foreach ($c->fetchAllAssociative(
                "SELECT p.statut, COUNT(*) AS n
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL AND s.date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                 GROUP BY p.statut"
            ) as $r) {
                $wk[$r['statut']] = (int) $r['n'];
            }
            $wkTotal = $wk['present'] + $wk['retard'] + $wk['absent'];
            // Retards enseignant = émargement séance (heure_entree_ens) après l'heure de début
            $teacherLateWeek = (int) $c->fetchOne(
                "SELECT COUNT(*) FROM seance s
                 WHERE s.heure_entree_ens IS NOT NULL
                   AND s.heure_entree_ens > TIME(s.heure_debut)
                   AND s.date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)"
            );

            $weekly = [
                'totalPresent'     => $wk['present'],
                'totalRetard'      => $wk['retard'],
                'totalAbsent'      => $wk['absent'],
                'absenceRate'      => $wkTotal > 0 ? (int) round($wk['absent'] / $wkTotal * 100) : 0,
                'studentLateRate'  => $wkTotal > 0 ? (int) round($wk['retard'] / $wkTotal * 100) : 0,
                'teacherLateCount' => $teacherLateWeek,
            ];

            // ── Séances du jour + comptes réels ─────────────────────────────
            $sessionsRaw = $c->fetchAllAssociative(
                "SELECT s.id, c.intitule AS cours, c.niveau,
                        TRIM(CONCAT(COALESCE(e.prenom,''),' ',COALESCE(e.nom,''))) AS enseignant,
                        sa.nom AS salle,
                        DATE_FORMAT(s.heure_debut,'%H:%i') AS heureDebut,
                        DATE_FORMAT(s.heure_fin,'%H:%i')   AS heureFin,
                        s.type, s.statut
                 FROM seance s
                 JOIN cours c       ON c.id = s.cours_id
                 LEFT JOIN enseignant e ON e.id = c.enseignant_id
                 LEFT JOIN salle sa  ON sa.id = s.salle_id
                 WHERE s.date = CURDATE()
                 ORDER BY s.heure_debut"
            );
            $countsBySeance = [];
            foreach ($c->fetchAllAssociative(
                "SELECT p.seance_id,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        SUM(p.statut = 'absent') AS absents,
                        COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL AND s.date = CURDATE()
                 GROUP BY p.seance_id"
            ) as $r) {
                $countsBySeance[(int) $r['seance_id']] = $r;
            }
            $sessionsToday = [];
            foreach ($sessionsRaw as $s) {
                $cnt = $countsBySeance[(int) $s['id']] ?? ['presents' => 0, 'absents' => 0, 'total' => 0];
                $p = (int) $cnt['presents']; $a = (int) $cnt['absents']; $t = (int) $cnt['total'];
                $sessionsToday[] = [
                    'id'         => (int) $s['id'],
                    'cours'      => $s['cours'],
                    'niveau'     => $s['niveau'],
                    'enseignant' => $s['enseignant'] ?: 'N/A',
                    'salle'      => $s['salle'] ?: '—',
                    'heureDebut' => $s['heureDebut'],
                    'heureFin'   => $s['heureFin'],
                    'type'       => $s['type'],
                    'statut'     => $s['statut'],
                    'nbPresents' => $p,
                    'nbAbsents'  => $a,
                    'nbTotal'    => $t,
                    'taux'       => $this->taux($p, $t),
                ];
            }

            // ── 10 dernières présences étudiants ────────────────────────────
            $recentActivities = [];
            foreach ($c->fetchAllAssociative(
                "SELECT p.id, e.prenom, e.nom, co.intitule AS cours, p.statut, p.mode_entree AS mode,
                        DATE_FORMAT(p.heure_entree,'%H:%i') AS heure,
                        DATE_FORMAT(p.heure_entree,'%Y-%m-%d') AS date
                 FROM presence p
                 JOIN etudiant e  ON e.id = p.etudiant_id
                 JOIN seance s    ON s.id = p.seance_id
                 JOIN cours co    ON co.id = s.cours_id
                 WHERE p.etudiant_id IS NOT NULL AND p.heure_entree IS NOT NULL
                 ORDER BY p.heure_entree DESC LIMIT 10"
            ) as $r) {
                $recentActivities[] = [
                    'id'      => (int) $r['id'],
                    'message' => sprintf('%s %s — %s', $r['prenom'], strtoupper((string) $r['nom']), $r['cours']),
                    'statut'  => $r['statut'],
                    'mode'    => $r['mode'],
                    'heure'   => $r['heure'],
                    'date'    => $r['date'],
                ];
            }

            // ── Évolution mensuelle (6 mois) ────────────────────────────────
            $moisFr = [1=>'janv.',2=>'févr.',3=>'mars',4=>'avr.',5=>'mai',6=>'juin',7=>'juil.',8=>'août',9=>'sept.',10=>'oct.',11=>'nov.',12=>'déc.'];
            $monthlyStats = [];
            foreach ($c->fetchAllAssociative(
                "SELECT DATE_FORMAT(s.date,'%Y-%m') AS ym,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        SUM(p.statut = 'absent') AS absents,
                        COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL AND s.date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
                 GROUP BY ym ORDER BY ym"
            ) as $r) {
                [$y, $m] = explode('-', $r['ym']);
                $pres = (int) $r['presents']; $abs = (int) $r['absents']; $tot = (int) $r['total'];
                $monthlyStats[] = [
                    'mois'     => ($moisFr[(int) $m] ?? $m) . ' ' . $y,
                    'presents' => $pres,
                    'absents'  => $abs,
                    'total'    => $tot,
                    'taux'     => $this->taux($pres, $tot),
                ];
            }

            // ── Stats par filière ───────────────────────────────────────────
            $filiereStats = [];
            foreach ($c->fetchAllAssociative(
                "SELECT f.id, f.nom, f.code,
                        (SELECT COUNT(*) FROM etudiant e2 WHERE e2.filiere_id = f.id AND e2.statut = 'actif') AS nbEtudiants,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        SUM(p.statut = 'absent') AS absents,
                        COUNT(p.id) AS total
                 FROM filiere f
                 LEFT JOIN etudiant e ON e.filiere_id = f.id
                 LEFT JOIN presence p ON p.etudiant_id = e.id
                 GROUP BY f.id, f.nom, f.code
                 ORDER BY f.nom"
            ) as $r) {
                $pres = (int) $r['presents']; $abs = (int) $r['absents']; $tot = (int) $r['total'];
                $filiereStats[] = [
                    'id'          => (int) $r['id'],
                    'nom'         => $r['nom'],
                    'code'        => $r['code'],
                    'nbEtudiants' => (int) $r['nbEtudiants'],
                    'presents'    => $pres,
                    'absents'     => $abs,
                    'taux'        => $this->taux($pres, $tot),
                ];
            }

            // ── Top 8 cours par volume ──────────────────────────────────────
            $topCours = [];
            foreach ($c->fetchAllAssociative(
                "SELECT c.id, c.code, c.intitule, c.niveau,
                        COUNT(DISTINCT s.id) AS nbSeances,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        COUNT(p.id) AS total
                 FROM cours c
                 JOIN seance s   ON s.cours_id = c.id
                 JOIN presence p ON p.seance_id = s.id AND p.etudiant_id IS NOT NULL
                 GROUP BY c.id, c.code, c.intitule, c.niveau
                 HAVING total > 50
                 ORDER BY total DESC LIMIT 8"
            ) as $r) {
                $pres = (int) $r['presents']; $tot = (int) $r['total'];
                $topCours[] = [
                    'id'        => (int) $r['id'],
                    'code'      => $r['code'],
                    'intitule'  => $r['intitule'],
                    'niveau'    => $r['niveau'],
                    'nbSeances' => (int) $r['nbSeances'],
                    'presents'  => $pres,
                    'total'     => $tot,
                    'taux'      => $this->taux($pres, $tot),
                ];
            }

            // ── Tendance 8 semaines ─────────────────────────────────────────
            $weeklyTrend = [];
            foreach ($c->fetchAllAssociative(
                "SELECT MIN(s.date) AS semaine,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        SUM(p.statut = 'absent') AS absents,
                        COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL AND s.date >= DATE_SUB(CURDATE(), INTERVAL 8 WEEK)
                 GROUP BY DATE_FORMAT(s.date,'%Y-%u') ORDER BY semaine"
            ) as $r) {
                $pres = (int) $r['presents']; $abs = (int) $r['absents']; $tot = (int) $r['total'];
                $weeklyTrend[] = [
                    'semaine'  => $r['semaine'],
                    'presents' => $pres,
                    'absents'  => $abs,
                    'total'    => $tot,
                    'taux'     => $this->taux($pres, $tot),
                ];
            }

            // ── Par jour de la semaine ──────────────────────────────────────
            $joursFr = [1 => 'Dim', 2 => 'Lun', 3 => 'Mar', 4 => 'Mer', 5 => 'Jeu', 6 => 'Ven', 7 => 'Sam'];
            $ordreJours = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
            $byDayMap = [];
            foreach ($c->fetchAllAssociative(
                "SELECT DAYOFWEEK(s.date) AS dow,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id
                 WHERE p.etudiant_id IS NOT NULL
                 GROUP BY dow"
            ) as $r) {
                $jour = $joursFr[(int) $r['dow']] ?? '?';
                $byDayMap[$jour] = ['taux' => $this->taux((int) $r['presents'], (int) $r['total']), 'total' => (int) $r['total']];
            }
            $byDay = [];
            foreach ($ordreJours as $j) {
                if (isset($byDayMap[$j])) {
                    $byDay[] = ['jour' => $j, 'taux' => $byDayMap[$j]['taux'], 'total' => $byDayMap[$j]['total']];
                }
            }

            // ── Distribution des étudiants par tranche de taux personnel ────
            $rd = $c->fetchAssociative(
                "SELECT
                    SUM(taux < 50)                  AS critique,
                    SUM(taux >= 50 AND taux < 70)   AS preoccupant,
                    SUM(taux >= 70 AND taux < 85)   AS surveiller,
                    SUM(taux >= 85)                 AS bon
                 FROM (
                    SELECT p.etudiant_id,
                           SUM(p.statut IN ('present','retard')) / COUNT(*) * 100 AS taux
                    FROM presence p
                    WHERE p.etudiant_id IS NOT NULL
                    GROUP BY p.etudiant_id
                 ) t"
            ) ?: [];
            $riskDistribution = [
                ['label' => 'Critique (<50%)',     'value' => (int) ($rd['critique'] ?? 0),    'color' => '#334155'],
                ['label' => 'Préoccupant (<70%)',  'value' => (int) ($rd['preoccupant'] ?? 0), 'color' => '#475569'],
                ['label' => 'À surveiller (<85%)', 'value' => (int) ($rd['surveiller'] ?? 0),  'color' => '#94a3b8'],
                ['label' => 'Bon (≥85%)',          'value' => (int) ($rd['bon'] ?? 0),         'color' => '#cbd5e1'],
            ];

            // ── Par niveau de cours ─────────────────────────────────────────
            $byNiveau = [];
            foreach ($c->fetchAllAssociative(
                "SELECT c.niveau,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        SUM(p.statut = 'absent') AS absents,
                        COUNT(*) AS total
                 FROM presence p JOIN seance s ON s.id = p.seance_id JOIN cours c ON c.id = s.cours_id
                 WHERE p.etudiant_id IS NOT NULL
                 GROUP BY c.niveau
                 ORDER BY FIELD(c.niveau,'L1','L2','L3','M1','M2')"
            ) as $r) {
                $byNiveau[] = [
                    'niveau'  => $r['niveau'],
                    'taux'    => $this->taux((int) $r['presents'], (int) $r['total']),
                    'total'   => (int) $r['total'],
                    'absents' => (int) $r['absents'],
                ];
            }

            // ── Top 10 cours par absentéisme ────────────────────────────────
            $topAbsent = [];
            foreach ($c->fetchAllAssociative(
                "SELECT c.id, c.intitule, c.code, c.niveau,
                        COUNT(p.id) AS total,
                        SUM(p.statut = 'absent') AS absents
                 FROM cours c
                 JOIN seance s   ON s.cours_id = c.id
                 JOIN presence p ON p.seance_id = s.id AND p.etudiant_id IS NOT NULL
                 GROUP BY c.id, c.intitule, c.code, c.niveau
                 HAVING total > 50
                 ORDER BY (absents / total) DESC LIMIT 10"
            ) as $r) {
                $tot = (int) $r['total']; $abs = (int) $r['absents'];
                $topAbsent[] = [
                    'id'       => (int) $r['id'],
                    'intitule' => $r['intitule'],
                    'code'     => $r['code'],
                    'niveau'   => $r['niveau'],
                    'total'    => $tot,
                    'absents'  => $abs,
                    'tauxAbs'  => $tot > 0 ? round($abs / $tot * 100, 1) : 0,
                ];
            }

            // ── Heatmap filière × niveau ────────────────────────────────────
            $heatmap = [];
            foreach ($c->fetchAllAssociative(
                "SELECT f.nom AS filiere, c.niveau,
                        SUM(p.statut IN ('present','retard')) AS presents,
                        COUNT(*) AS total
                 FROM presence p
                 JOIN seance s        ON s.id = p.seance_id
                 JOIN cours c         ON c.id = s.cours_id
                 JOIN cours_filiere cf ON cf.cours_id = c.id
                 JOIN filiere f       ON f.id = cf.filiere_id
                 WHERE p.etudiant_id IS NOT NULL
                 GROUP BY f.nom, c.niveau"
            ) as $r) {
                $heatmap[] = [
                    'filiere' => $r['filiere'],
                    'niveau'  => $r['niveau'],
                    'taux'    => $this->taux((int) $r['presents'], (int) $r['total']),
                    'total'   => (int) $r['total'],
                ];
            }

            return new JsonResponse([
                'stats' => [
                    'totalEtudiants'         => $totalEtudiants,
                    'totalEnseignants'       => $totalEnseignants,
                    'totalCours'             => $totalCours,
                    'totalSeances'           => $totalSeances,
                    'seancesAujourdhuiCount' => $seancesAujCount,
                    'tauxPresenceGlobal'     => $this->taux($globalPres, $globalTotal),
                    'tauxPresence30j'        => $this->taux((int) $row30['pres'], (int) $row30['total']),
                    'presenceBreakdown'      => $breakdown,
                    'weekly'                 => $weekly,
                ],
                'sessionsToday'    => $sessionsToday,
                'recentActivities' => $recentActivities,
                'monthlyStats'     => $monthlyStats,
                'filiereStats'     => $filiereStats,
                'topCours'         => $topCours,
                'weeklyTrend'      => $weeklyTrend,
                'byDay'            => $byDay,
                'riskDistribution' => $riskDistribution,
                'byNiveau'         => $byNiveau,
                'topAbsent'        => $topAbsent,
                'heatmap'          => $heatmap,
            ]);
        } catch (\Throwable $e) {
            return new JsonResponse([
                'error'   => 'Erreur lors du calcul du tableau de bord',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    #[Route('/recent-activities', name: 'api_recent_activities', methods: ['GET'])]
    public function getRecentActivities(): JsonResponse
    {
        try {
            $rows = $this->conn->fetchAllAssociative(
                "SELECT p.id, e.prenom, e.nom, co.intitule AS cours, p.statut, p.mode_entree AS mode,
                        DATE_FORMAT(p.heure_entree,'%H:%i') AS heure,
                        DATE_FORMAT(p.heure_entree,'%Y-%m-%d') AS date
                 FROM presence p
                 JOIN etudiant e ON e.id = p.etudiant_id
                 JOIN seance s   ON s.id = p.seance_id
                 JOIN cours co   ON co.id = s.cours_id
                 WHERE p.etudiant_id IS NOT NULL AND p.heure_entree IS NOT NULL
                 ORDER BY p.heure_entree DESC LIMIT 20"
            );
            $data = array_map(fn ($r) => [
                'id'      => (int) $r['id'],
                'type'    => 'presence',
                'message' => sprintf('%s %s pointé(e) en %s', $r['prenom'], $r['nom'], $r['cours']),
                'heure'   => $r['heure'],
                'date'    => $r['date'],
                'statut'  => $r['statut'],
                'mode'    => $r['mode'],
            ], $rows);

            return new JsonResponse($data);
        } catch (\Throwable $e) {
            return new JsonResponse([], 200);
        }
    }

    #[Route('/reports/generate', name: 'api_reports_generate', methods: ['GET'])]
    public function generateReport(): JsonResponse
    {
        return new JsonResponse(['message' => 'Génération de rapport en cours', 'url' => null, 'status' => 'pending']);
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
            $total = (int) $this->conn->fetchOne("SELECT COUNT(*) FROM presence");
            $pres  = (int) $this->conn->fetchOne("SELECT COUNT(*) FROM presence WHERE statut IN ('present','retard')");
            return new JsonResponse([
                'totalPresences' => $total,
                'tauxPresence'   => $this->taux($pres, $total),
                'totalRapports'  => 0,
            ]);
        } catch (\Throwable $e) {
            return new JsonResponse(['totalPresences' => 0, 'tauxPresence' => 0, 'totalRapports' => 0]);
        }
    }

    #[Route('/dashboard/presence-stats', name: 'api_dashboard_presence_stats', methods: ['GET'])]
    public function getPresenceStats(): JsonResponse
    {
        try {
            $result = [];
            foreach ($this->conn->fetchAllAssociative(
                "SELECT statut, COUNT(*) AS total FROM presence GROUP BY statut"
            ) as $r) {
                $result[$r['statut']] = (int) $r['total'];
            }
            return new JsonResponse($result);
        } catch (\Throwable $e) {
            return new JsonResponse([]);
        }
    }
}
