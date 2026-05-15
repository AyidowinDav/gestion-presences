<?php

namespace App\Controller;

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
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/reports')]
class ReportController extends AbstractController
{
    public function __construct(private EntityManagerInterface $entityManager) {}

    #[Route('/stats', name: 'api_reports_stats', methods: ['GET'])]
    public function stats(): JsonResponse
    {
        try {
            $totalPresences = $this->entityManager->getRepository(Presence::class)->count([]);
            $presentCount   = $this->entityManager->getRepository(Presence::class)->count(['statut' => 'present']);
            $rate = $totalPresences > 0 ? round(($presentCount / $totalPresences) * 100, 1) : 0;

            return new JsonResponse([
                'totalReports'    => 0,
                'thisMonth'       => 0,
                'averageRate'     => $rate,
                'preferredFormat' => 'CSV',
            ]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], 500);
        }
    }

    #[Route('/recent', name: 'api_reports_recent', methods: ['GET'])]
    public function recent(): JsonResponse
    {
        return new JsonResponse([]);
    }

    #[Route('/generate', name: 'api_reports_generate', methods: ['GET'])]
    public function generate(Request $request): Response
    {
        try {
            $type      = $request->query->get('type', 'attendance-rate');
            $format    = strtolower($request->query->get('format', 'csv'));
            $startDate = $request->query->get('startDate');
            $endDate   = $request->query->get('endDate');
            $filiereId = $request->query->get('filiere');
            $niveau    = $request->query->get('niveau');

            // 1. Récupérer les séances
            $seanceQb = $this->entityManager->getRepository(Seance::class)->createQueryBuilder('s')
                ->leftJoin('s.cours', 'c')
                ->leftJoin('c.filiere', 'f')
                ->select('s', 'c', 'f')
                ->orderBy('s.date', 'ASC');

            if ($startDate) $seanceQb->andWhere('s.date >= :startDate')->setParameter('startDate', new \DateTime($startDate));
            if ($endDate)   $seanceQb->andWhere('s.date <= :endDate')->setParameter('endDate', new \DateTime($endDate));
            if ($filiereId) $seanceQb->andWhere('c.filiere = :filiereId')->setParameter('filiereId', $filiereId);
            if ($niveau)    $seanceQb->andWhere('c.niveau = :niveau')->setParameter('niveau', $niveau);

            $seances = $seanceQb->getQuery()->getResult();

            // 2. Présences indexées
            $presenceIndex = [];
            if (!empty($seances)) {
                $seanceIds = array_map(fn($s) => $s->getId(), $seances);
                $presences = $this->entityManager->getRepository(Presence::class)->createQueryBuilder('p')
                    ->leftJoin('p.etudiant', 'e')
                    ->leftJoin('e.filiere', 'ef')
                    ->select('p', 'e', 'ef')
                    ->where('p.seance IN (:seanceIds)')
                    ->setParameter('seanceIds', $seanceIds)
                    ->getQuery()->getResult();

                foreach ($presences as $p) {
                    $sid = $p->getSeance()->getId();
                    $eid = $p->getEtudiant()?->getId();
                    if ($eid !== null) $presenceIndex[$sid][$eid] = $p->getStatut();
                }
            }

            // 3. Étudiants par filière
            $etudiantsByFiliere = [];
            foreach ($seances as $seance) {
                $filiere = $seance->getCours()?->getFiliere();
                if (!$filiere) continue;
                $fid = $filiere->getId();
                if (!isset($etudiantsByFiliere[$fid])) {
                    $etudiantsByFiliere[$fid] = $this->entityManager->getRepository(Etudiant::class)->findBy(['filiere' => $filiere]);
                }
            }

            // 4. Construire les données
            [$headers, $rows, $title] = $this->buildData($type, $seances, $presenceIndex, $etudiantsByFiliere);

            $filename = sprintf('rapport-%s-%s.%s', $type, date('Y-m-d'), $format === 'excel' ? 'xlsx' : $format);

            return match ($format) {
                'excel' => $this->renderExcel($headers, $rows, $filename, $title),
                'pdf'   => $this->renderPdf($headers, $rows, $filename, $title),
                default => $this->renderCsv($headers, $rows, $filename),
            };

        } catch (\Throwable $e) {
            return new JsonResponse(['error' => $e->getMessage()], 500);
        }
    }

    // ── Génération des données ───────────────────────────────────────────────

    private function buildData(string $type, array $seances, array $presenceIndex, array $etudiantsByFiliere): array
    {
        switch ($type) {

            case 'student-attendance':
                $headers = ['Matricule', 'Nom', 'Prénom', 'Niveau', 'Filière', 'Séances attendues', 'À l\'heure', 'Absent', 'Retard', 'Taux (%)'];
                $byStudent = [];
                foreach ($seances as $seance) {
                    $filiere = $seance->getCours()?->getFiliere();
                    if (!$filiere) continue;
                    $fid = $filiere->getId();
                    $sid = $seance->getId();
                    foreach ($etudiantsByFiliere[$fid] ?? [] as $etudiant) {
                        $eid = $etudiant->getId();
                        if (!isset($byStudent[$eid])) {
                            $byStudent[$eid] = ['e' => $etudiant, 'total' => 0, 'present' => 0, 'absent' => 0, 'retard' => 0];
                        }
                        $byStudent[$eid]['total']++;
                        match ($presenceIndex[$sid][$eid] ?? 'absent') {
                            'present' => $byStudent[$eid]['present']++,
                            'retard'  => $byStudent[$eid]['retard']++,
                            default   => $byStudent[$eid]['absent']++,
                        };
                    }
                }
                $rows = [];
                foreach ($byStudent as $row) {
                    $e = $row['e'];
                    $taux = $row['total'] > 0 ? round((($row['present'] + $row['retard']) / $row['total']) * 100, 1) : 0;
                    $rows[] = [$e->getMatricule(), $e->getNom(), $e->getPrenom(), $e->getNiveau(), $e->getFiliere()?->getNom() ?? '-', $row['total'], $row['present'], $row['absent'], $row['retard'], $taux];
                }
                return [$headers, $rows, 'Présences par Étudiant'];

            case 'course-attendance':
                $headers = ['Code', 'Cours', 'Niveau', 'Filière', 'Date séance', 'Étudiants attendus', 'À l\'heure', 'Absent', 'Retard', 'Taux (%)'];
                $rows = [];
                foreach ($seances as $seance) {
                    $cours = $seance->getCours();
                    $filiere = $cours?->getFiliere();
                    $fid = $filiere?->getId();
                    $sid = $seance->getId();
                    $etudiants = $fid ? ($etudiantsByFiliere[$fid] ?? []) : [];
                    $present = 0; $absent = 0; $retard = 0;
                    foreach ($etudiants as $etudiant) {
                        match ($presenceIndex[$sid][$etudiant->getId()] ?? 'absent') {
                            'present' => $present++,
                            'retard'  => $retard++,
                            default   => $absent++,
                        };
                    }
                    $total = count($etudiants);
                    $taux = $total > 0 ? round((($present + $retard) / $total) * 100, 1) : 0;
                    $rows[] = [$cours?->getCode() ?? '-', $cours?->getIntitule() ?? '-', $cours?->getNiveau() ?? '-', $filiere?->getNom() ?? '-', $seance->getDate()?->format('d/m/Y') ?? '-', $total, $present, $absent, $retard, $taux];
                }
                return [$headers, $rows, 'Présences par Cours'];

            case 'monthly-summary':
                $headers = ['Mois', 'Séances', 'Étudiants attendus', 'À l\'heure', 'Absent', 'Retard', 'Taux (%)'];
                $byMonth = [];
                foreach ($seances as $seance) {
                    $filiere = $seance->getCours()?->getFiliere();
                    if (!$filiere) continue;
                    $month = $seance->getDate()?->format('Y-m') ?? 'inconnu';
                    $fid = $filiere->getId();
                    $sid = $seance->getId();
                    if (!isset($byMonth[$month])) $byMonth[$month] = ['seances' => 0, 'attendus' => 0, 'present' => 0, 'absent' => 0, 'retard' => 0];
                    $byMonth[$month]['seances']++;
                    $etudiants = $etudiantsByFiliere[$fid] ?? [];
                    $byMonth[$month]['attendus'] += count($etudiants);
                    foreach ($etudiants as $etudiant) {
                        match ($presenceIndex[$sid][$etudiant->getId()] ?? 'absent') {
                            'present' => $byMonth[$month]['present']++,
                            'retard'  => $byMonth[$month]['retard']++,
                            default   => $byMonth[$month]['absent']++,
                        };
                    }
                }
                ksort($byMonth);
                $rows = [];
                foreach ($byMonth as $month => $row) {
                    $taux = $row['attendus'] > 0 ? round((($row['present'] + $row['retard']) / $row['attendus']) * 100, 1) : 0;
                    $rows[] = [$month, $row['seances'], $row['attendus'], $row['present'], $row['absent'], $row['retard'], $taux];
                }
                return [$headers, $rows, 'Résumé Mensuel'];

            default: // attendance-rate
                $headers = ['Filière', 'Niveau', 'Séances', 'Attendus', 'À l\'heure', 'Absent', 'Retard', 'Taux (%)'];
                $byGroup = [];
                foreach ($seances as $seance) {
                    $cours = $seance->getCours();
                    $filiere = $cours?->getFiliere();
                    if (!$filiere || !$cours) continue;
                    $fid = $filiere->getId();
                    $niv = $cours->getNiveau() ?? 'Non défini';
                    $key = $fid . '|' . $niv;
                    $sid = $seance->getId();
                    if (!isset($byGroup[$key])) $byGroup[$key] = ['filiere' => $filiere->getNom(), 'niveau' => $niv, 'seances' => 0, 'attendus' => 0, 'present' => 0, 'absent' => 0, 'retard' => 0];
                    $byGroup[$key]['seances']++;
                    $etudiants = $etudiantsByFiliere[$fid] ?? [];
                    $byGroup[$key]['attendus'] += count($etudiants);
                    foreach ($etudiants as $etudiant) {
                        match ($presenceIndex[$sid][$etudiant->getId()] ?? 'absent') {
                            'present' => $byGroup[$key]['present']++,
                            'retard'  => $byGroup[$key]['retard']++,
                            default   => $byGroup[$key]['absent']++,
                        };
                    }
                }
                $rows = [];
                foreach ($byGroup as $row) {
                    $taux = $row['attendus'] > 0 ? round((($row['present'] + $row['retard']) / $row['attendus']) * 100, 1) : 0;
                    $rows[] = [$row['filiere'], $row['niveau'], $row['seances'], $row['attendus'], $row['present'], $row['absent'], $row['retard'], $taux];
                }
                return [$headers, $rows, 'Taux de Présence'];
        }
    }

    // ── Rendus ───────────────────────────────────────────────────────────────

    private function renderCsv(array $headers, array $rows, string $filename): Response
    {
        $output = fopen('php://temp', 'r+');
        fwrite($output, "\xEF\xBB\xBF");
        fputcsv($output, $headers, ';');
        foreach ($rows as $row) fputcsv($output, $row, ';');
        rewind($output);
        $content = stream_get_contents($output);
        fclose($output);

        $response = new Response($content);
        $response->headers->set('Content-Type', 'text/csv; charset=utf-8');
        $response->headers->set('Content-Disposition', 'attachment; filename="' . $filename . '"');
        $response->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $response;
    }

    private function renderExcel(array $headers, array $rows, string $filename, string $title): Response
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle(substr($title, 0, 31));

        // En-têtes avec style
        $sheet->fromArray([$headers], null, 'A1');
        $lastCol = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex(count($headers));
        $headerRange = 'A1:' . $lastCol . '1';
        $sheet->getStyle($headerRange)->applyFromArray([
            'font'      => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1E40AF']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
        ]);

        // Données
        $rowNum = 2;
        foreach ($rows as $row) {
            $sheet->fromArray([$row], null, 'A' . $rowNum);
            if ($rowNum % 2 === 0) {
                $sheet->getStyle('A' . $rowNum . ':' . $lastCol . $rowNum)
                      ->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('F1F5F9');
            }
            $rowNum++;
        }

        // Largeur automatique
        foreach (range('A', $lastCol) as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        ob_start();
        $writer = new Xlsx($spreadsheet);
        $writer->save('php://output');
        $content = ob_get_clean();

        $response = new Response($content);
        $response->headers->set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        $response->headers->set('Content-Disposition', 'attachment; filename="' . $filename . '"');
        $response->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $response;
    }

    private function renderPdf(array $headers, array $rows, string $filename, string $title): Response
    {
        // Construire le HTML
        $html  = '<html><head><meta charset="UTF-8">';
        $html .= '<style>
            body { font-family: DejaVu Sans, sans-serif; font-size: 10px; }
            h2 { color: #1E40AF; text-align: center; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; }
            th { background: #1E40AF; color: #fff; padding: 6px 8px; text-align: left; font-size: 9px; }
            td { padding: 5px 8px; border-bottom: 1px solid #E2E8F0; font-size: 9px; }
            tr:nth-child(even) td { background: #F1F5F9; }
            .footer { margin-top: 12px; color: #94A3B8; font-size: 8px; text-align: right; }
        </style></head><body>';
        $html .= '<h2>' . htmlspecialchars($title) . '</h2>';
        $html .= '<p style="color:#64748B;font-size:9px;">Généré le ' . date('d/m/Y à H:i') . '</p>';
        $html .= '<table><thead><tr>';
        foreach ($headers as $h) $html .= '<th>' . htmlspecialchars($h) . '</th>';
        $html .= '</tr></thead><tbody>';
        if (empty($rows)) {
            $html .= '<tr><td colspan="' . count($headers) . '" style="text-align:center;color:#94A3B8;">Aucune donnée</td></tr>';
        }
        foreach ($rows as $row) {
            $html .= '<tr>';
            foreach ($row as $cell) $html .= '<td>' . htmlspecialchars((string)$cell) . '</td>';
            $html .= '</tr>';
        }
        $html .= '</tbody></table>';
        $html .= '<div class="footer">Système de gestion des présences</div>';
        $html .= '</body></html>';

        $options = new Options();
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', false);

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        $response = new Response($dompdf->output());
        $response->headers->set('Content-Type', 'application/pdf');
        $response->headers->set('Content-Disposition', 'attachment; filename="' . $filename . '"');
        $response->headers->set('Access-Control-Expose-Headers', 'Content-Disposition');
        return $response;
    }
}
