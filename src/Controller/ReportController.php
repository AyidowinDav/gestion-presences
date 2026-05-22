<?php

namespace App\Controller;

use App\Entity\Enseignant;
use App\Entity\Etudiant;
use App\Entity\Presence;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Dompdf\Dompdf;
use Dompdf\Options;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Color;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/reports')]
class ReportController extends AbstractController
{
    public function __construct(private EntityManagerInterface $entityManager) {}

    // ── Stats / Recent ────────────────────────────────────────────────────────

    #[Route('/stats', name: 'api_reports_stats', methods: ['GET'])]
    public function stats(): JsonResponse
    {
        try {
            $total    = $this->entityManager->getRepository(Presence::class)->count([]);
            $present  = $this->entityManager->getRepository(Presence::class)->count(['statut' => 'present']);
            $rate     = $total > 0 ? round(($present / $total) * 100, 1) : 0;
            return new JsonResponse(['totalReports' => 0, 'thisMonth' => 0, 'averageRate' => $rate, 'preferredFormat' => 'PDF']);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], 500);
        }
    }

    #[Route('/recent', name: 'api_reports_recent', methods: ['GET'])]
    public function recent(): JsonResponse { return new JsonResponse([]); }

    // ── Recherche d'acteurs (étudiants / enseignants) ─────────────────────────

    #[Route('/search-actors', name: 'api_reports_search_actors', methods: ['GET'])]
    public function searchActors(Request $request): JsonResponse
    {
        $q    = trim($request->query->get('q', ''));
        $type = $request->query->get('type', 'all');

        if (strlen($q) < 2) return new JsonResponse([]);

        $results = [];

        if ($type !== 'teacher') {
            $students = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
                ->leftJoin('e.filiere', 'f')
                ->select('e', 'f')
                ->where('e.nom LIKE :q OR e.prenom LIKE :q OR e.matricule LIKE :q')
                ->setParameter('q', "%{$q}%")
                ->setMaxResults(10)
                ->getQuery()->getResult();
            foreach ($students as $s) {
                $results[] = [
                    'id'   => $s->getId(),
                    'type' => 'student',
                    'label' => $s->getPrenom() . ' ' . $s->getNom(),
                    'sub'  => $s->getMatricule() . ' · ' . $s->getNiveau() . ' — ' . ($s->getFiliere()?->getNom() ?? ''),
                ];
            }
        }

        if ($type !== 'student') {
            $teachers = $this->entityManager->getRepository(Enseignant::class)->createQueryBuilder('e')
                ->where('e.nom LIKE :q OR e.prenom LIKE :q')
                ->setParameter('q', "%{$q}%")
                ->setMaxResults(10)
                ->getQuery()->getResult();
            foreach ($teachers as $t) {
                $results[] = [
                    'id'   => $t->getId(),
                    'type' => 'teacher',
                    'label' => $t->getPrenom() . ' ' . $t->getNom(),
                    'sub'  => $t->getGrade() ?? '',
                ];
            }
        }

        return new JsonResponse($results);
    }

    // ── Données JSON pour affichage en page ───────────────────────────────────

    #[Route('/data', name: 'api_reports_data', methods: ['GET'])]
    public function data(Request $request): JsonResponse
    {
        try {
            [$start, $end] = $this->resolvePeriod($request);

            $params = [
                'filiereId' => $request->query->get('filiere_id'),
                'niveau'    => $request->query->get('niveau'),
                'coursId'   => $request->query->get('cours_id'),
                'actorType' => $request->query->get('actor_type'),
                'actorId'   => $request->query->get('actor_id'),
                'statut'    => $request->query->get('statut'),
                'threshold' => (int)($request->query->get('absence_threshold', 30)),
            ];

            $result = match ($request->query->get('type', 'grid')) {
                'student-detail' => $this->buildStudentDetail($params, $start, $end),
                'at-risk'        => $this->buildAtRisk($params, $start, $end),
                'teacher-hours'  => $this->buildTeacherHoursJson($params, $start, $end),
                default          => $this->buildGrid($params, $start, $end),
            };

            return new JsonResponse($result);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], 500);
        }
    }

    // ── Génération de fichier (téléchargement) ────────────────────────────────

    #[Route('/generate', name: 'api_reports_generate', methods: ['GET'])]
    public function generate(Request $request): Response
    {
        try {
            $type   = $request->query->get('type', 'attendance-rate');
            $format = strtolower($request->query->get('format', 'csv'));

            [$startDate, $endDate] = $this->resolvePeriod($request);

            $filiereId = $request->query->get('filiere_id') ?: $request->query->get('filiere');
            $niveau    = $request->query->get('niveau');
            $coursId   = $request->query->get('cours_id');
            $actorId   = $request->query->get('actor_id');
            $statut    = $request->query->get('statut');
            $threshold = (int)($request->query->get('absence_threshold', 30));

            $seances = $this->fetchSeances($filiereId, $niveau, $coursId, $startDate, $endDate);

            [$studentIndex, $teacherIndex] = $this->buildPresenceMaps($seances);

            // Étudiants par filière (pour les types qui en ont besoin)
            $etudiantsByFiliere = [];
            foreach ($seances as $seance) {
                $filiere = $seance->getCours()?->getFiliere();
                if (!$filiere) continue;
                $fid = $filiere->getId();
                if (!isset($etudiantsByFiliere[$fid])) {
                    $etudiantsByFiliere[$fid] = $this->entityManager->getRepository(Etudiant::class)->findBy(['filiere' => $filiere]);
                }
            }

            // Convertir studentIndex en [sid][eid] => statut (string) pour buildData legacy
            $legacyIndex = [];
            foreach ($studentIndex as $sid => $byStudent) {
                foreach ($byStudent as $eid => $presence) {
                    $legacyIndex[$sid][$eid] = $presence->getStatut();
                }
            }

            [$headers, $rows, $title] = $this->buildData(
                $type, $seances, $legacyIndex, $etudiantsByFiliere, $teacherIndex,
                $actorId, $statut, $threshold,
                $filiereId, $niveau
            );

            $ext      = $format === 'excel' ? 'xlsx' : $format;
            $filename = sprintf('rapport-%s-%s.%s', $type, date('Y-m-d'), $ext);

            return match ($format) {
                'excel' => $this->renderExcel($headers, $rows, $filename, $title),
                'pdf'   => $this->renderPdf($headers, $rows, $filename, $title),
                default => $this->renderCsv($headers, $rows, $filename),
            };
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], 500);
        }
    }

    // ── Helpers communs ───────────────────────────────────────────────────────

    private function resolvePeriod(Request $request): array
    {
        $type  = $request->query->get('period_type', 'custom');
        $value = $request->query->get('period_value', '');
        $start = $request->query->get('startDate');
        $end   = $request->query->get('endDate');

        switch ($type) {
            case 'day':
                $d = $value ?: date('Y-m-d');
                return [new \DateTime($d . ' 00:00:00'), new \DateTime($d . ' 23:59:59')];

            case 'week':
                $base = $value ? new \DateTime($value) : new \DateTime();
                $dow  = ((int)$base->format('N')) - 1; // 0=Mon
                $mon  = (clone $base)->modify("-{$dow} days");
                $sun  = (clone $mon)->modify('+6 days');
                return [$mon, $sun];

            case 'month':
                $m     = $value ?: date('Y-m');
                [$y, $mo] = array_pad(explode('-', $m), 2, '01');
                $first = new \DateTime("$y-$mo-01");
                $last  = (clone $first)->modify('last day of this month');
                return [$first, $last];

            case 'semester':
                $mo = (int)date('m');
                $yr = (int)date('Y');
                if ($mo >= 9) return [new \DateTime("$yr-09-01"), new \DateTime(($yr + 1) . '-01-31')];
                if ($mo <= 1) return [new \DateTime(($yr - 1) . '-09-01'), new \DateTime("$yr-01-31")];
                return [new \DateTime("$yr-02-01"), new \DateTime("$yr-06-30")];

            default: // custom
                return [
                    $start ? new \DateTime($start) : null,
                    $end   ? new \DateTime($end)   : null,
                ];
        }
    }

    private function fetchSeances(?string $filiereId, ?string $niveau, ?string $coursId, ?\DateTime $start, ?\DateTime $end): array
    {
        $qb = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
            ->leftJoin('s.cours', 'c')
            ->leftJoin('c.filiere', 'f')
            ->leftJoin('c.enseignant', 'ens')
            ->select('s', 'c', 'f', 'ens')
            ->orderBy('s.date', 'ASC')
            ->addOrderBy('s.heureDebut', 'ASC');

        if ($start)     $qb->andWhere('s.date >= :start')->setParameter('start', $start);
        if ($end)       $qb->andWhere('s.date <= :end')->setParameter('end', $end);
        if ($filiereId) $qb->andWhere('c.filiere = :fid')->setParameter('fid', $filiereId);
        if ($niveau)    $qb->andWhere('c.niveau = :niv')->setParameter('niv', $niveau);
        if ($coursId)   $qb->andWhere('c.id = :cid')->setParameter('cid', $coursId);

        return $qb->getQuery()->getResult();
    }

    /** @return array{0: array<int,array<int,Presence>>, 1: array<int,Presence>} */
    private function buildPresenceMaps(array $seances): array
    {
        if (empty($seances)) return [[], []];

        $ids = array_map(fn($s) => $s->getId(), $seances);
        $presences = $this->entityManager->getRepository(Presence::class)->createQueryBuilder('p')
            ->leftJoin('p.etudiant', 'e')
            ->leftJoin('e.filiere', 'ef')
            ->leftJoin('p.enseignant', 'ens')
            ->select('p', 'e', 'ef', 'ens')
            ->where('p.seance IN (:ids)')
            ->setParameter('ids', $ids)
            ->getQuery()->getResult();

        $studentMap = []; // [sid][eid] => Presence
        $teacherMap = []; // [sid] => Presence

        foreach ($presences as $p) {
            $sid = $p->getSeance()->getId();
            if ($p->getEtudiant())    $studentMap[$sid][$p->getEtudiant()->getId()] = $p;
            if ($p->getEnseignant())  $teacherMap[$sid] = $p;
        }

        return [$studentMap, $teacherMap];
    }

    private function fetchStudents(?string $filiereId, ?string $niveau): array
    {
        $qb = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
            ->leftJoin('e.filiere', 'f')
            ->select('e', 'f')
            ->orderBy('e.nom', 'ASC')
            ->addOrderBy('e.prenom', 'ASC');
        if ($filiereId) $qb->andWhere('e.filiere = :fid')->setParameter('fid', $filiereId);
        if ($niveau)    $qb->andWhere('e.niveau = :niv')->setParameter('niv', $niveau);
        return $qb->getQuery()->getResult();
    }

    // ── Données JSON pour affichage ───────────────────────────────────────────

    private function buildStudentDetail(array $p, ?\DateTime $start, ?\DateTime $end): array
    {
        if (!$p['actorId']) return ['error' => 'actor_id requis pour le détail étudiant'];

        $etudiant = $this->entityManager->find(Etudiant::class, (int)$p['actorId']);
        if (!$etudiant) return ['error' => 'Étudiant introuvable'];

        $qb = $this->entityManager->getRepository(Presence::class)->createQueryBuilder('pr')
            ->leftJoin('pr.seance', 's')
            ->leftJoin('s.cours', 'c')
            ->leftJoin('s.salle', 'sa')
            ->select('pr', 's', 'c', 'sa')
            ->where('pr.etudiant = :etudiant')
            ->setParameter('etudiant', $etudiant)
            ->orderBy('s.date', 'ASC')
            ->addOrderBy('s.heureDebut', 'ASC');

        if ($start) $qb->andWhere('s.date >= :start')->setParameter('start', $start);
        if ($end)   $qb->andWhere('s.date <= :end')->setParameter('end', $end);
        if ($p['statut']) $qb->andWhere('pr.statut = :st')->setParameter('st', $p['statut']);

        $presences = $qb->getQuery()->getResult();

        $presents = 0; $absents = 0; $retards = 0;
        $effectiveSec = 0; $plannedSec = 0;
        $history = [];

        foreach ($presences as $pr) {
            $s = $pr->getSeance();
            $c = $s->getCours();

            $planned = 0;
            if ($s->getHeureDebut() && $s->getHeureFin()) {
                $planned   = $s->getHeureFin()->getTimestamp() - $s->getHeureDebut()->getTimestamp();
                $plannedSec += $planned;
            }

            $effective = 0;
            if ($pr->getHeureEntree() && $pr->getHeureSortie()) {
                $effective = $pr->getHeureSortie()->getTimestamp() - $pr->getHeureEntree()->getTimestamp();
                $effective = max(0, min($effective, $planned));
            }

            match ($pr->getStatut()) {
                'present' => $presents++,
                'retard'  => $retards++,
                default   => $absents++,
            };

            if ($pr->getStatut() !== 'absent') $effectiveSec += $effective;

            $history[] = [
                'id'              => $pr->getId(),
                'cours'           => $c?->getIntitule() ?? '—',
                'coursCode'       => $c?->getCode() ?? '—',
                'salle'           => $s->getSalle()?->getNom() ?? '—',
                'date'            => $s->getDate()?->format('d/m/Y') ?? '—',
                'heureDebut'      => $s->getHeureDebut()?->format('H:i') ?? '—',
                'heureFin'        => $s->getHeureFin()?->format('H:i') ?? '—',
                'heureEntree'     => $pr->getHeureEntree()?->format('H:i') ?? '—',
                'heureSortie'     => $pr->getHeureSortie()?->format('H:i') ?? '—',
                'dureeEffective'  => round($effective / 3600, 2),
                'statut'          => $pr->getStatut(),
                'sortieAnticipee' => $pr->isSortieAnticipee(),
                'modeEntree'      => $pr->getModeEntree(),
                'modeSortie'      => $pr->getModeSortie(),
            ];
        }

        $total = count($presences);
        $rate  = $total > 0 ? round(($presents + $retards) / $total * 100, 1) : 0;

        return [
            'type'    => 'student-detail',
            'student' => [
                'id'        => $etudiant->getId(),
                'nom'       => $etudiant->getNom(),
                'prenom'    => $etudiant->getPrenom(),
                'matricule' => $etudiant->getMatricule(),
                'niveau'    => $etudiant->getNiveau(),
                'filiere'   => $etudiant->getFiliere()?->getNom() ?? '—',
                'classe'    => ($etudiant->getNiveau() ?? '') . ' — ' . ($etudiant->getFiliere()?->getNom() ?? ''),
            ],
            'summary' => [
                'totalSessions'     => $total,
                'totalPlannedHours' => round($plannedSec / 3600, 2),
                'effectiveHours'    => round($effectiveSec / 3600, 2),
                'presents'          => $presents,
                'absents'           => $absents,
                'retards'           => $retards,
                'attendanceRate'    => $rate,
            ],
            'history' => $history,
        ];
    }

    private function buildGrid(array $p, ?\DateTime $start, ?\DateTime $end): array
    {
        $seances   = $this->fetchSeances($p['filiereId'], $p['niveau'], $p['coursId'], $start, $end);
        $etudiants = $this->fetchStudents($p['filiereId'], $p['niveau']);

        if (empty($seances)) return ['type' => 'grid', 'columns' => [], 'rows' => [], 'classRate' => 0];

        [$studentMap] = $this->buildPresenceMaps($seances);

        $columns = [];
        foreach ($seances as $s) {
            $columns[] = [
                'id'    => $s->getId(),
                'label' => ($s->getDate()?->format('d/m') ?? '') . ' ' . ($s->getHeureDebut()?->format('H:i') ?? ''),
                'cours' => $s->getCours()?->getIntitule() ?? '—',
                'date'  => $s->getDate()?->format('Y-m-d') ?? '',
            ];
        }

        $rows = []; $totalRates = 0;

        foreach ($etudiants as $e) {
            $cells = [];
            $presents = 0; $absents = 0; $retards = 0;

            foreach ($seances as $s) {
                $sid = $s->getId();
                $pr  = $studentMap[$sid][$e->getId()] ?? null;
                if ($pr) {
                    $code = $pr->isSortieAnticipee() ? 'SA' : match ($pr->getStatut()) {
                        'present' => 'P', 'retard' => 'R', default => 'A',
                    };
                    $cells[$sid] = $code;
                    match ($pr->getStatut()) {
                        'present' => $presents++, 'retard' => $retards++, default => $absents++,
                    };
                } else {
                    $cells[$sid] = 'A';
                    $absents++;
                }
            }

            $total = count($seances);
            $rate  = $total > 0 ? round(($presents + $retards) / $total * 100, 1) : 0;
            $totalRates += $rate;

            $rows[] = [
                'id'        => $e->getId(),
                'nom'       => $e->getNom(),
                'prenom'    => $e->getPrenom(),
                'matricule' => $e->getMatricule(),
                'cells'     => $cells,
                'stats'     => ['presents' => $presents, 'absents' => $absents, 'retards' => $retards, 'rate' => $rate],
            ];
        }

        $classRate = count($rows) > 0 ? round($totalRates / count($rows), 1) : 0;

        return ['type' => 'grid', 'columns' => $columns, 'rows' => $rows, 'classRate' => $classRate];
    }

    private function buildAtRisk(array $p, ?\DateTime $start, ?\DateTime $end): array
    {
        $seances   = $this->fetchSeances($p['filiereId'], $p['niveau'], $p['coursId'], $start, $end);
        $etudiants = $this->fetchStudents($p['filiereId'], $p['niveau']);
        $threshold = $p['threshold'];

        if (empty($seances) || empty($etudiants)) {
            return ['type' => 'at-risk', 'threshold' => $threshold, 'classRate' => 0, 'students' => [], 'courseAnalysis' => []];
        }

        [$studentMap] = $this->buildPresenceMaps($seances);

        $students   = []; $totalRates = 0;
        foreach ($etudiants as $e) {
            $absents = 0; $presents = 0; $retards = 0;
            foreach ($seances as $s) {
                $pr = $studentMap[$s->getId()][$e->getId()] ?? null;
                if (!$pr || $pr->getStatut() === 'absent') $absents++;
                elseif ($pr->getStatut() === 'retard') $retards++;
                else $presents++;
            }
            $total       = count($seances);
            $absRate     = $total > 0 ? round($absents / $total * 100, 1) : 0;
            $totalRates += (100 - $absRate);
            $students[]  = [
                'id'            => $e->getId(),
                'nom'           => $e->getNom(),
                'prenom'        => $e->getPrenom(),
                'matricule'     => $e->getMatricule(),
                'niveau'        => $e->getNiveau(),
                'filiere'       => $e->getFiliere()?->getNom() ?? '—',
                'absenceRate'   => $absRate,
                'absenceCount'  => $absents,
                'retardCount'   => $retards,
                'presentCount'  => $presents,
                'totalSessions' => $total,
                'isAtRisk'      => $absRate >= $threshold,
            ];
        }

        usort($students, fn($a, $b) => $b['absenceRate'] <=> $a['absenceRate']);
        $classRate = count($students) > 0 ? round($totalRates / count($students), 1) : 0;

        // Analyse par cours
        $courseStats = [];
        foreach ($seances as $s) {
            $cid = $s->getCours()?->getId();
            if (!$cid) continue;
            if (!isset($courseStats[$cid])) {
                $courseStats[$cid] = ['cours' => $s->getCours()->getIntitule(), 'code' => $s->getCours()->getCode(), 'total' => 0, 'absents' => 0, 'sessions' => 0];
            }
            $courseStats[$cid]['sessions']++;
            foreach ($etudiants as $e) {
                $courseStats[$cid]['total']++;
                $pr = $studentMap[$s->getId()][$e->getId()] ?? null;
                if (!$pr || $pr->getStatut() === 'absent') $courseStats[$cid]['absents']++;
            }
        }

        $courseAnalysis = [];
        foreach ($courseStats as $row) {
            $r = $row['total'] > 0 ? round($row['absents'] / $row['total'] * 100, 1) : 0;
            $courseAnalysis[] = ['cours' => $row['cours'], 'code' => $row['code'], 'absenceRate' => $r, 'absenceCount' => $row['absents'], 'sessions' => $row['sessions']];
        }
        usort($courseAnalysis, fn($a, $b) => $b['absenceRate'] <=> $a['absenceRate']);

        return [
            'type'           => 'at-risk',
            'threshold'      => $threshold,
            'classRate'      => $classRate,
            'students'       => $students,
            'courseAnalysis' => array_slice($courseAnalysis, 0, 5),
        ];
    }

    private function buildTeacherHoursJson(array $p, ?\DateTime $start, ?\DateTime $end): array
    {
        $seances = $this->fetchSeances($p['filiereId'], $p['niveau'], $p['coursId'], $start, $end);
        [, $teacherMap] = $this->buildPresenceMaps($seances);

        $rows  = [];
        $cumul = [];

        foreach ($seances as $seance) {
            $cours  = $seance->getCours();
            $ens    = $cours?->getEnseignant();
            if (!$ens || !$cours) continue;

            $key     = $ens->getId() . '_' . $cours->getId();
            $nbH     = $cours->getNbHeures() ?? 0;
            if (!isset($cumul[$key])) $cumul[$key] = 0.0;

            $pr = $teacherMap[$seance->getId()] ?? null;

            if (!$pr || $pr->getStatut() === 'absent') {
                $rows[] = [
                    'enseignant' => $ens->getPrenom() . ' ' . $ens->getNom(),
                    'grade' => $ens->getGrade() ?? '—',
                    'cours' => $cours->getIntitule(),
                    'nbHeures' => $nbH,
                    'date' => $seance->getDate()?->format('d/m/Y') ?? '—',
                    'heureDebut' => $seance->getHeureDebut()?->format('H:i') ?? '—',
                    'heureFin' => $seance->getHeureFin()?->format('H:i') ?? '—',
                    'heureScan' => '—', 'heureSortie' => '—', 'dureeEff' => 0,
                    'heuresEcoulees' => round($cumul[$key], 2),
                    'heuresRestantes' => max(0, $nbH - round($cumul[$key], 2)),
                    'statut' => 'Absent / Annulé',
                ];
                continue;
            }

            $scan    = $pr->getHeureEntree();
            $sortie  = $pr->getHeureSortie() ?? $seance->getHeureFin();
            $duree   = 0.0;
            if ($scan && $sortie) {
                $duree = ($sortie->getTimestamp() - $scan->getTimestamp()) / 3600;
                if ($seance->getHeureDebut() && $seance->getHeureFin()) {
                    $max   = ($seance->getHeureFin()->getTimestamp() - $seance->getHeureDebut()->getTimestamp()) / 3600;
                    $duree = max(0.0, min($duree, $max));
                }
                $duree = round($duree, 2);
            }
            $cumul[$key] += $duree;

            $rows[] = [
                'enseignant' => $ens->getPrenom() . ' ' . $ens->getNom(),
                'grade' => $ens->getGrade() ?? '—',
                'cours' => $cours->getIntitule(),
                'nbHeures' => $nbH,
                'date' => $seance->getDate()?->format('d/m/Y') ?? '—',
                'heureDebut' => $seance->getHeureDebut()?->format('H:i') ?? '—',
                'heureFin' => $seance->getHeureFin()?->format('H:i') ?? '—',
                'heureScan' => $scan?->format('H:i') ?? '—',
                'heureSortie' => $pr->getHeureSortie()?->format('H:i') ?? '—',
                'dureeEff' => $duree,
                'heuresEcoulees' => round($cumul[$key], 2),
                'heuresRestantes' => max(0, $nbH - round($cumul[$key], 2)),
                'statut' => 'Présent',
            ];
        }

        return ['type' => 'teacher-hours', 'rows' => $rows];
    }

    // ── buildData (export fichier) ────────────────────────────────────────────

    private function buildData(
        string $type, array $seances, array $presenceIndex, array $etudiantsByFiliere,
        array $enseignantPresenceIndex = [], ?string $actorId = null, ?string $statut = null,
        int $threshold = 30, ?string $filiereId = null, ?string $niveau = null
    ): array {
        switch ($type) {

            case 'teacher-hours':
                $headers = ['Enseignant','Grade','Cours','H. Total','Date','H. Début','H. Fin','H. Scan','H. Sortie','Durée Eff.(h)','H. Écoulées(h)','H. Restantes(h)','Statut'];
                $rows = []; $cumul = [];
                foreach ($seances as $seance) {
                    $cours = $seance->getCours(); $ens = $cours?->getEnseignant();
                    if (!$ens || !$cours) continue;
                    $key = $ens->getId().'_'.$cours->getId(); $nbH = $cours->getNbHeures() ?? 0;
                    if (!isset($cumul[$key])) $cumul[$key] = 0.0;
                    $pr = $enseignantPresenceIndex[$seance->getId()] ?? null;
                    if (!$pr || $pr->getStatut() === 'absent') {
                        $rows[] = [$ens->getPrenom().' '.$ens->getNom(),$ens->getGrade()??'—',$cours->getIntitule(),$nbH,$seance->getDate()?->format('d/m/Y')??'—',$seance->getHeureDebut()?->format('H:i')??'—',$seance->getHeureFin()?->format('H:i')??'—','—','—',0,round($cumul[$key],2),max(0,$nbH-round($cumul[$key],2)),'Absent/Annulé'];
                        continue;
                    }
                    $scan=$pr->getHeureEntree(); $sortie=$pr->getHeureSortie()??$seance->getHeureFin();
                    $d=0.0;
                    if ($scan&&$sortie) { $d=($sortie->getTimestamp()-$scan->getTimestamp())/3600; if ($seance->getHeureDebut()&&$seance->getHeureFin()) { $mx=($seance->getHeureFin()->getTimestamp()-$seance->getHeureDebut()->getTimestamp())/3600; $d=max(0.0,min($d,$mx)); } $d=round($d,2); }
                    $cumul[$key]+=$d;
                    $rows[] = [$ens->getPrenom().' '.$ens->getNom(),$ens->getGrade()??'—',$cours->getIntitule(),$nbH,$seance->getDate()?->format('d/m/Y')??'—',$seance->getHeureDebut()?->format('H:i')??'—',$seance->getHeureFin()?->format('H:i')??'—',$scan?->format('H:i')??'—',$pr->getHeureSortie()?->format('H:i')??'—',$d,round($cumul[$key],2),max(0,$nbH-round($cumul[$key],2)),'Présent'];
                }
                return [$headers, $rows, 'Suivi des Heures Enseignants'];

            case 'at-risk':
                $etudiants = $this->fetchStudents($filiereId, $niveau);
                [$studentMap] = $this->buildPresenceMaps($seances);
                $headers = ['Nom','Prénom','Matricule','Niveau','Filière','Absences','Total séances','% Absence','Statut'];
                $rows = [];
                $list = [];
                foreach ($etudiants as $e) {
                    $abs=0; $pres=0; $ret=0;
                    foreach ($seances as $s) { $pr=$studentMap[$s->getId()][$e->getId()]??null; if (!$pr||$pr->getStatut()==='absent') $abs++; elseif ($pr->getStatut()==='retard') $ret++; else $pres++; }
                    $tot=count($seances); $rate=$tot>0?round($abs/$tot*100,1):0;
                    $list[] = ['e'=>$e,'abs'=>$abs,'tot'=>$tot,'rate'=>$rate,'atRisk'=>$rate>=$threshold];
                }
                usort($list,fn($a,$b)=>$b['rate']<=>$a['rate']);
                foreach ($list as $item) { $e=$item['e']; $rows[] = [$e->getNom(),$e->getPrenom(),$e->getMatricule(),$e->getNiveau(),$e->getFiliere()?->getNom()??'—',$item['abs'],$item['tot'],$item['rate'],$item['atRisk']?'EN RISQUE':'OK']; }
                return [$headers, $rows, 'Étudiants à Risque (seuil: '.$threshold.'%)'];

            case 'student-attendance':
                $headers = ['Matricule','Nom','Prénom','Niveau','Filière','Séances attendues','À l\'heure','Absent','Retard','Taux (%)'];
                $byStudent = [];
                foreach ($seances as $seance) {
                    $filiere = $seance->getCours()?->getFiliere(); if (!$filiere) continue;
                    $fid=$filiere->getId(); $sid=$seance->getId();
                    foreach ($etudiantsByFiliere[$fid]??[] as $etudiant) {
                        $eid=$etudiant->getId();
                        if ($actorId && $eid !== (int)$actorId) continue;
                        if (!isset($byStudent[$eid])) $byStudent[$eid]=['e'=>$etudiant,'total'=>0,'present'=>0,'absent'=>0,'retard'=>0];
                        $byStudent[$eid]['total']++;
                        match($presenceIndex[$sid][$eid]??'absent') { 'present'=>$byStudent[$eid]['present']++, 'retard'=>$byStudent[$eid]['retard']++, default=>$byStudent[$eid]['absent']++ };
                    }
                }
                $rows = [];
                foreach ($byStudent as $row) { $e=$row['e']; $t=$row['total']>0?round((($row['present']+$row['retard'])/$row['total'])*100,1):0; $rows[]=[$e->getMatricule(),$e->getNom(),$e->getPrenom(),$e->getNiveau(),$e->getFiliere()?->getNom()??'-',$row['total'],$row['present'],$row['absent'],$row['retard'],$t]; }
                return [$headers, $rows, 'Présences par Étudiant'];

            case 'course-attendance':
                $headers = ['Code','Cours','Niveau','Filière','Date séance','Étudiants attendus','À l\'heure','Absent','Retard','Taux (%)'];
                $rows = [];
                foreach ($seances as $seance) {
                    $cours=$seance->getCours(); $filiere=$cours?->getFiliere(); $fid=$filiere?->getId(); $sid=$seance->getId();
                    $etudiants=$fid?($etudiantsByFiliere[$fid]??[]):[];
                    $pres=0;$abs=0;$ret=0;
                    foreach ($etudiants as $etudiant) { match($presenceIndex[$sid][$etudiant->getId()]??'absent') { 'present'=>$pres++,'retard'=>$ret++,default=>$abs++ }; }
                    $tot=count($etudiants); $taux=$tot>0?round((($pres+$ret)/$tot)*100,1):0;
                    $rows[]=[$cours?->getCode()??'-',$cours?->getIntitule()??'-',$cours?->getNiveau()??'-',$filiere?->getNom()??'-',$seance->getDate()?->format('d/m/Y')??'-',$tot,$pres,$abs,$ret,$taux];
                }
                return [$headers, $rows, 'Présences par Cours'];

            case 'monthly-summary':
                $headers = ['Mois','Séances','Étudiants attendus','À l\'heure','Absent','Retard','Taux (%)'];
                $byMonth = [];
                foreach ($seances as $seance) {
                    $filiere=$seance->getCours()?->getFiliere(); if (!$filiere) continue;
                    $month=$seance->getDate()?->format('Y-m')??'inconnu'; $fid=$filiere->getId(); $sid=$seance->getId();
                    if (!isset($byMonth[$month])) $byMonth[$month]=['seances'=>0,'attendus'=>0,'present'=>0,'absent'=>0,'retard'=>0];
                    $byMonth[$month]['seances']++; $etudiants=$etudiantsByFiliere[$fid]??[]; $byMonth[$month]['attendus']+=count($etudiants);
                    foreach ($etudiants as $etudiant) { match($presenceIndex[$sid][$etudiant->getId()]??'absent') { 'present'=>$byMonth[$month]['present']++,'retard'=>$byMonth[$month]['retard']++,default=>$byMonth[$month]['absent']++ }; }
                }
                ksort($byMonth); $rows=[];
                foreach ($byMonth as $month=>$row) { $t=$row['attendus']>0?round((($row['present']+$row['retard'])/$row['attendus'])*100,1):0; $rows[]=[$month,$row['seances'],$row['attendus'],$row['present'],$row['absent'],$row['retard'],$t]; }
                return [$headers, $rows, 'Résumé Mensuel'];

            default: // attendance-rate
                $headers = ['Filière','Niveau','Séances','Attendus','À l\'heure','Absent','Retard','Taux (%)'];
                $byGroup = [];
                foreach ($seances as $seance) {
                    $cours=$seance->getCours(); $filiere=$cours?->getFiliere(); if (!$filiere||!$cours) continue;
                    $fid=$filiere->getId(); $niv=$cours->getNiveau()??'Non défini'; $key=$fid.'|'.$niv; $sid=$seance->getId();
                    if (!isset($byGroup[$key])) $byGroup[$key]=['filiere'=>$filiere->getNom(),'niveau'=>$niv,'seances'=>0,'attendus'=>0,'present'=>0,'absent'=>0,'retard'=>0];
                    $byGroup[$key]['seances']++; $etudiants=$etudiantsByFiliere[$fid]??[]; $byGroup[$key]['attendus']+=count($etudiants);
                    foreach ($etudiants as $etudiant) { match($presenceIndex[$sid][$etudiant->getId()]??'absent') { 'present'=>$byGroup[$key]['present']++,'retard'=>$byGroup[$key]['retard']++,default=>$byGroup[$key]['absent']++ }; }
                }
                $rows=[];
                foreach ($byGroup as $row) { $t=$row['attendus']>0?round((($row['present']+$row['retard'])/$row['attendus'])*100,1):0; $rows[]=[$row['filiere'],$row['niveau'],$row['seances'],$row['attendus'],$row['present'],$row['absent'],$row['retard'],$t]; }
                return [$headers, $rows, 'Taux de Présence'];
        }
    }

    // ── Rendus ────────────────────────────────────────────────────────────────

    private function renderCsv(array $headers, array $rows, string $filename): Response
    {
        $out = fopen('php://temp', 'r+');
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, $headers, ';');
        foreach ($rows as $row) fputcsv($out, $row, ';');
        rewind($out); $content = stream_get_contents($out); fclose($out);
        $r = new Response($content);
        $r->headers->set('Content-Type', 'text/csv; charset=utf-8');
        $r->headers->set('Content-Disposition', 'attachment; filename="'.$filename.'"');
        $r->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $r;
    }

    private function renderExcel(array $headers, array $rows, string $filename, string $title): Response
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet()->setTitle(substr($title, 0, 31));

        $sheet->fromArray([$headers], null, 'A1');
        $lastCol = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex(count($headers));
        $sheet->getStyle('A1:'.$lastCol.'1')->applyFromArray([
            'font'      => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1E40AF']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
        ]);

        $rowNum = 2;
        foreach ($rows as $row) {
            $sheet->fromArray([$row], null, 'A'.$rowNum);
            // Ligne rouge pour les étudiants à risque (colonne "Statut" = "EN RISQUE")
            $lastVal = end($row);
            if ($lastVal === 'EN RISQUE') {
                $sheet->getStyle('A'.$rowNum.':'.$lastCol.$rowNum)
                    ->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('FEE2E2');
                $sheet->getStyle('A'.$rowNum.':'.$lastCol.$rowNum)
                    ->getFont()->getColor()->setRGB('991B1B');
            } elseif ($rowNum % 2 === 0) {
                $sheet->getStyle('A'.$rowNum.':'.$lastCol.$rowNum)
                    ->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('F1F5F9');
            }
            $rowNum++;
        }

        foreach (range('A', $lastCol) as $col) $sheet->getColumnDimension($col)->setAutoSize(true);

        ob_start(); (new Xlsx($spreadsheet))->save('php://output'); $content = ob_get_clean();
        $r = new Response($content);
        $r->headers->set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        $r->headers->set('Content-Disposition', 'attachment; filename="'.$filename.'"');
        $r->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $r;
    }

    private function renderPdf(array $headers, array $rows, string $filename, string $title): Response
    {
        $html = '<html><head><meta charset="UTF-8"><style>
            body{font-family:DejaVu Sans,sans-serif;font-size:10px;}
            h2{color:#1E40AF;text-align:center;margin-bottom:16px;}
            table{width:100%;border-collapse:collapse;}
            th{background:#1E40AF;color:#fff;padding:6px 8px;text-align:left;font-size:9px;}
            td{padding:5px 8px;border-bottom:1px solid #E2E8F0;font-size:9px;}
            tr:nth-child(even) td{background:#F1F5F9;}
            .risk td{background:#FEE2E2;color:#991B1B;}
            .footer{margin-top:12px;color:#94A3B8;font-size:8px;text-align:right;}
        </style></head><body>';
        $html .= '<h2>'.htmlspecialchars($title).'</h2>';
        $html .= '<p style="color:#64748B;font-size:9px;">Généré le '.date('d/m/Y à H:i').'</p>';
        $html .= '<table><thead><tr>';
        foreach ($headers as $h) $html .= '<th>'.htmlspecialchars($h).'</th>';
        $html .= '</tr></thead><tbody>';
        if (empty($rows)) $html .= '<tr><td colspan="'.count($headers).'" style="text-align:center;color:#94A3B8;">Aucune donnée</td></tr>';
        foreach ($rows as $row) {
            $isRisk = end($row) === 'EN RISQUE';
            $html .= '<tr'.($isRisk ? ' class="risk"' : '').'>';
            foreach ($row as $cell) $html .= '<td>'.htmlspecialchars((string)$cell).'</td>';
            $html .= '</tr>';
        }
        $html .= '</tbody></table><div class="footer">GASAprésences</div></body></html>';

        $options = new Options();
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', false);
        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        $r = new Response($dompdf->output());
        $r->headers->set('Content-Type', 'application/pdf');
        $r->headers->set('Content-Disposition', 'attachment; filename="'.$filename.'"');
        $r->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $r;
    }
}
