<?php

namespace App\Command;

use App\Entity\Presence;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Email;

/**
 * Envoi hebdomadaire du rapport de présences par email (chaque vendredi).
 *
 * Configuration : var/data/email_report_config.json
 * Cron recommandé : 0 18 * * 5 php /path/to/project/bin/console app:reports:send-weekly
 *
 * Pour tester immédiatement : php bin/console app:reports:send-weekly --force
 */
#[AsCommand(
    name: 'app:reports:send-weekly',
    description: 'Envoie le rapport hebdomadaire de présences par email (vendredi 18h)',
)]
class SendWeeklyReportCommand extends Command
{
    public function __construct(
        private EntityManagerInterface $em,
        private MailerInterface $mailer,
        #[Autowire('%kernel.project_dir%')]
        private string $projectDir,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('force', 'f', InputOption::VALUE_NONE, 'Forcer l\'envoi même si ce n\'est pas vendredi');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $configPath = $this->projectDir . '/var/data/email_report_config.json';

        if (!file_exists($configPath)) {
            $output->writeln('<comment>Aucune configuration email trouvée. Configurez-la depuis l\'interface Rapports.</comment>');
            return Command::SUCCESS;
        }

        $config = json_decode(file_get_contents($configPath), true);

        if (!($config['enabled'] ?? false)) {
            $output->writeln('<info>Envoi automatique désactivé.</info>');
            return Command::SUCCESS;
        }

        $recipients = array_filter($config['recipients'] ?? []);
        if (empty($recipients)) {
            $output->writeln('<comment>Aucun destinataire configuré.</comment>');
            return Command::SUCCESS;
        }

        $isFriday = (int)date('N') === 5;
        $force    = $input->getOption('force');

        if (!$isFriday && !$force) {
            $output->writeln('<info>Ce n\'est pas vendredi. Utilisez --force pour un envoi immédiat.</info>');
            return Command::SUCCESS;
        }

        // Période : semaine courante (lundi → dimanche)
        $now    = new \DateTime();
        $dow    = (int)$now->format('N') - 1;
        $monday = (clone $now)->modify("-{$dow} days")->setTime(0, 0, 0);
        $sunday = (clone $monday)->modify('+6 days')->setTime(23, 59, 59);

        $output->writeln(sprintf('<info>Génération du rapport du %s au %s…</info>', $monday->format('d/m/Y'), $sunday->format('d/m/Y')));

        try {
            $html      = $this->buildEmailHtml($monday, $sunday, $config);
            $subject   = sprintf('GASAprésences — Rapport hebdomadaire du %s au %s', $monday->format('d/m/Y'), $sunday->format('d/m/Y'));
            $fromAddr  = 'noreply@gasapresences.local';

            $email = (new Email())
                ->from($fromAddr)
                ->subject($subject)
                ->html($html);

            foreach ($recipients as $to) {
                $email->addTo(trim($to));
            }

            $this->mailer->send($email);

            $output->writeln(sprintf('<info>Email envoyé à %d destinataire(s).</info>', count($recipients)));
            return Command::SUCCESS;
        } catch (\Throwable $e) {
            $output->writeln('<error>Erreur : ' . $e->getMessage() . '</error>');
            return Command::FAILURE;
        }
    }

    private function buildEmailHtml(\DateTime $start, \DateTime $end, array $config): string
    {
        $threshold = (int)($config['threshold'] ?? 30);

        // Séances de la semaine
        $seances = $this->em->getRepository(Seance::class)->createQueryBuilder('s')
            ->leftJoin('s.cours', 'c')
            ->leftJoin('c.filiere', 'f')
            ->select('s', 'c', 'f')
            ->where('s.date BETWEEN :start AND :end')
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->getQuery()->getResult();

        $nbSeances = count($seances);

        // Présences de la semaine
        $total   = 0;
        $present = 0;
        $absent  = 0;
        $retard  = 0;

        if ($nbSeances > 0) {
            $ids = array_map(fn($s) => $s->getId(), $seances);
            $presences = $this->em->getRepository(Presence::class)->createQueryBuilder('p')
                ->leftJoin('p.etudiant', 'e')
                ->where('p.seance IN (:ids)')
                ->andWhere('p.etudiant IS NOT NULL')
                ->setParameter('ids', $ids)
                ->getQuery()->getResult();

            $total = count($presences);
            foreach ($presences as $p) {
                match ($p->getStatut()) {
                    'present' => $present++,
                    'retard'  => $retard++,
                    default   => $absent++,
                };
            }
        }

        $rate = $total > 0 ? round(($present + $retard) / $total * 100, 1) : 0;

        // Étudiants à risque
        $atRiskList = $this->computeAtRiskStudents($seances, $threshold);

        // HTML de l'email
        $atRiskRows = '';
        foreach (array_slice($atRiskList, 0, 10) as $s) {
            $color = $s['isAtRisk'] ? '#FEE2E2' : '#F0FDF4';
            $atRiskRows .= sprintf(
                '<tr style="background:%s"><td>%s %s</td><td>%s</td><td>%s</td><td style="font-weight:bold">%.1f%%</td></tr>',
                $color,
                htmlspecialchars($s['prenom']),
                htmlspecialchars($s['nom']),
                htmlspecialchars($s['matricule']),
                htmlspecialchars($s['classe']),
                $s['absenceRate']
            );
        }

        $atRiskSection = $atRiskList ? "
        <h3 style='color:#1E40AF'>Étudiants à surveiller (seuil : {$threshold}% d'absences)</h3>
        <table style='width:100%;border-collapse:collapse;font-size:13px'>
            <thead><tr style='background:#1E40AF;color:#fff'>
                <th style='padding:6px 8px;text-align:left'>Étudiant</th>
                <th>Matricule</th><th>Classe</th><th>% Absences</th>
            </tr></thead>
            <tbody>{$atRiskRows}</tbody>
        </table>" : '<p style="color:#64748B">Aucune donnée d\'assiduité disponible pour cette semaine.</p>';

        return "<!DOCTYPE html><html lang='fr'><head><meta charset='UTF-8'></head><body style='font-family:Arial,sans-serif;max-width:700px;margin:0 auto;padding:20px;color:#1E293B'>
        <div style='background:#1E40AF;padding:20px;border-radius:8px 8px 0 0'>
            <h1 style='color:#fff;margin:0;font-size:22px'>GASAprésences</h1>
            <p style='color:#BFDBFE;margin:4px 0 0'>Rapport hebdomadaire — {$start->format('d/m/Y')} au {$end->format('d/m/Y')}</p>
        </div>
        <div style='background:#fff;border:1px solid #E2E8F0;border-top:none;padding:20px;border-radius:0 0 8px 8px'>

            <h2 style='color:#1E293B'>Résumé de la semaine</h2>
            <div style='display:flex;gap:16px;flex-wrap:wrap;margin-bottom:20px'>
                <div style='flex:1;min-width:120px;background:#F8FAFC;border-radius:8px;padding:12px;text-align:center;border:1px solid #E2E8F0'>
                    <p style='font-size:28px;font-weight:bold;margin:0;color:#1E40AF'>{$nbSeances}</p>
                    <p style='margin:4px 0 0;color:#64748B;font-size:12px'>Séances</p>
                </div>
                <div style='flex:1;min-width:120px;background:#F8FAFC;border-radius:8px;padding:12px;text-align:center;border:1px solid #E2E8F0'>
                    <p style='font-size:28px;font-weight:bold;margin:0;color:#059669'>{$present}</p>
                    <p style='margin:4px 0 0;color:#64748B;font-size:12px'>Présences</p>
                </div>
                <div style='flex:1;min-width:120px;background:#F8FAFC;border-radius:8px;padding:12px;text-align:center;border:1px solid #E2E8F0'>
                    <p style='font-size:28px;font-weight:bold;margin:0;color:#DC2626'>{$absent}</p>
                    <p style='margin:4px 0 0;color:#64748B;font-size:12px'>Absences</p>
                </div>
                <div style='flex:1;min-width:120px;background:#F8FAFC;border-radius:8px;padding:12px;text-align:center;border:1px solid #E2E8F0'>
                    <p style='font-size:28px;font-weight:bold;margin:0;color:#D97706'>{$retard}</p>
                    <p style='margin:4px 0 0;color:#64748B;font-size:12px'>Retards</p>
                </div>
                <div style='flex:1;min-width:120px;background:#F8FAFC;border-radius:8px;padding:12px;text-align:center;border:1px solid #E2E8F0'>
                    <p style='font-size:28px;font-weight:bold;margin:0;color:#1E40AF'>{$rate}%</p>
                    <p style='margin:4px 0 0;color:#64748B;font-size:12px'>Taux d\'assiduité</p>
                </div>
            </div>

            {$atRiskSection}

            <hr style='border:none;border-top:1px solid #E2E8F0;margin:20px 0'>
            <p style='color:#94A3B8;font-size:11px;text-align:center'>Généré automatiquement par GASAprésences le " . date('d/m/Y à H:i') . "</p>
        </div>
        </body></html>";
    }

    private function computeAtRiskStudents(array $seances, int $threshold): array
    {
        if (empty($seances)) return [];

        $ids = array_map(fn($s) => $s->getId(), $seances);
        $presences = $this->em->getRepository(Presence::class)->createQueryBuilder('p')
            ->leftJoin('p.etudiant', 'e')
            ->leftJoin('e.filiere', 'f')
            ->select('p', 'e', 'f')
            ->where('p.seance IN (:ids)')
            ->andWhere('p.etudiant IS NOT NULL')
            ->setParameter('ids', $ids)
            ->getQuery()->getResult();

        $byStudent = [];
        foreach ($presences as $p) {
            $e   = $p->getEtudiant();
            $eid = $e->getId();
            if (!isset($byStudent[$eid])) {
                $byStudent[$eid] = [
                    'nom'       => $e->getNom(),
                    'prenom'    => $e->getPrenom(),
                    'matricule' => $e->getMatricule(),
                    'classe'    => ($e->getNiveau() ?? '') . ' ' . ($e->getFiliere()?->getNom() ?? ''),
                    'total'     => 0, 'absents' => 0,
                ];
            }
            $byStudent[$eid]['total']++;
            if ($p->getStatut() === 'absent') $byStudent[$eid]['absents']++;
        }

        $result = [];
        foreach ($byStudent as $row) {
            $rate = $row['total'] > 0 ? round($row['absents'] / $row['total'] * 100, 1) : 0;
            $result[] = array_merge($row, ['absenceRate' => $rate, 'isAtRisk' => $rate >= $threshold]);
        }

        usort($result, fn($a, $b) => $b['absenceRate'] <=> $a['absenceRate']);
        return $result;
    }
}
