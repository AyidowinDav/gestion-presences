<?php

namespace App\Controller;

use App\Entity\Etudiant;
use App\Entity\Enseignant;
use App\Entity\Presence;
use App\Entity\Seance;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/rfid')]
class RFIDController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/scan', name: 'api_rfid_scan', methods: ['POST'])]
    public function scan(Request $request): JsonResponse
    {
        try {
            $data = json_decode($request->getContent(), true);
            $uid  = strtoupper(trim($data['uid'] ?? ''));

            if (!$uid) {
                return new JsonResponse(['success' => false, 'message' => 'UID RFID requis'], 400);
            }

            // ── 1. Identifier l'utilisateur ────────────────────────────────
            $etudiantRepo = $this->entityManager->getRepository(Etudiant::class);
            $etudiant = $etudiantRepo->findOneBy(['uidRfid' => $uid])
                     ?? $etudiantRepo->findOneBy(['matricule' => $uid]);

            $enseignant = null;
            if (!$etudiant) {
                $enseignant = $this->entityManager->getRepository(Enseignant::class)
                    ->findOneBy(['uidRfid' => $uid]);

                if (!$enseignant) {
                    return new JsonResponse([
                        'success' => false,
                        'message' => 'Badge non reconnu',
                        'details' => "Aucun étudiant ou enseignant associé à l'UID $uid",
                    ]);
                }

                return $this->handleEnseignantScan($enseignant);
            }

            // ── Étudiant inactif ───────────────────────────────────────────
            if (strtolower((string) $etudiant->getStatut()) !== 'actif') {
                return new JsonResponse([
                    'success' => false,
                    'message' => 'Compte étudiant inactif',
                    'details' => 'Statut : ' . $etudiant->getStatut(),
                    'etudiant' => $this->formatEtudiantInfo($etudiant),
                ]);
            }

            return $this->handleEtudiantScan($etudiant);

        } catch (\Throwable $e) {
            return new JsonResponse([
                'success' => false,
                'message' => 'Erreur serveur',
                'details' => $e->getMessage(),
            ], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Scan étudiant
    // ─────────────────────────────────────────────────────────────────────────
    private function handleEtudiantScan(Etudiant $etudiant): JsonResponse
    {
        $now        = new \DateTime();
        $nowTime    = $now->format('H:i');
        $todayStart = new \DateTime('today midnight');
        $todayEnd   = new \DateTime('tomorrow midnight');

        // Auto-clôture globale : tous les étudiants/enseignants dont la séance est terminée
        $this->autoCloseEndedPresences($todayStart, $todayEnd, $nowTime);

        // Charger toutes les séances du jour
        $seancesAujourdhui = $this->entityManager->getRepository(Seance::class)
            ->createQueryBuilder('s')
            ->select('s', 'c', 'cf', 'co', 'sa', 'ens')
            ->innerJoin('s.cours', 'c')
            ->leftJoin('c.filiere', 'cf')
            ->leftJoin('c.options', 'co')
            ->leftJoin('s.salle', 'sa')
            ->leftJoin('c.enseignant', 'ens')
            ->where('s.date >= :todayStart AND s.date < :todayEnd')
            ->setParameter('todayStart', $todayStart)
            ->setParameter('todayEnd',   $todayEnd)
            ->getQuery()
            ->getResult();

        $etudFiliere = $etudiant->getFiliere();
        $etudOption  = $etudiant->getOptions();
        $etudNiveau  = $etudiant->getNiveau();

        $activeSeance = null;
        $skipped      = [];

        foreach ($seancesAujourdhui as $seance) {
            $debut = $seance->getHeureDebut()?->format('H:i');
            $fin   = $seance->getHeureFin()?->format('H:i');

            if (!$debut || !$fin) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => 'heures manquantes'];
                continue;
            }

            // Fenêtre active : 30 min avant le début jusqu'à la fin du cours
            $debutAvec30Min = (clone $seance->getHeureDebut())->modify('-30 minutes')->format('H:i');

            if ($nowTime < $debutAvec30Min) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "cours pas encore ouvert (début $debut, ouverture $debutAvec30Min, maintenant $nowTime)"];
                continue;
            }

            if ($nowTime > $fin) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "cours terminé (fin $fin, maintenant $nowTime)"];
                continue;
            }

            // Cours participants (séance mutualisée) ; fallback sur le cours principal
            $participants = $seance->getCoursParticipants()->toArray();
            if (empty($participants)) {
                $participants = [$seance->getCours()];
            }
            $single = count($participants) === 1;

            // L'étudiant est compatible s'il l'est avec AU MOINS un cours participant
            $compatible = false;
            $raisons = [];
            foreach ($participants as $cours) {
                $coursFiliere = $cours->getFiliere();
                // Option de la séance (override) seulement si un seul cours, sinon option du cours
                $coursOption  = ($single ? $seance->getOption() : null) ?? $cours->getOptions();
                $coursNiveau  = $cours->getNiveau();

                if ($coursFiliere && $etudFiliere && $coursFiliere->getId() !== $etudFiliere->getId()) {
                    $raisons[] = "filière {$coursFiliere->getNom()} ≠ {$etudFiliere->getNom()}";
                    continue;
                }
                if ($coursNiveau && $etudNiveau && $coursNiveau !== $etudNiveau) {
                    $raisons[] = "niveau $coursNiveau ≠ $etudNiveau";
                    continue;
                }
                if ($coursOption && $etudOption && $coursOption->getId() !== $etudOption->getId()) {
                    $raisons[] = "option {$coursOption->getNom()} ≠ {$etudOption->getNom()}";
                    continue;
                }
                $compatible = true;
                break;
            }

            if (!$compatible) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => 'profil incompatible (' . implode(' ; ', $raisons) . ')'];
                continue;
            }

            $activeSeance = $seance;
            break;
        }

        if (!$activeSeance) {
            return new JsonResponse([
                'success' => false,
                'message' => 'Aucune séance active',
                'details' => count($seancesAujourdhui) === 0
                    ? "Aucune séance planifiée aujourd'hui"
                    : "Aucune séance en cours ne correspond à votre profil (filière / niveau / option)",
                'etudiant' => $this->formatEtudiantInfo($etudiant),
                'debug'    => [
                    'now'           => $nowTime,
                    'today'         => $todayStart->format('Y-m-d'),
                    'seances_today' => count($seancesAujourdhui),
                    'etud_filiere'  => $etudFiliere?->getNom() ?? '(aucune)',
                    'etud_option'   => $etudOption?->getNom()  ?? '(aucune)',
                    'etud_niveau'   => $etudNiveau             ?? '(aucun)',
                    'checks'        => array_map(fn($s) => [
                        'seance_id' => $s['id'],
                        'skip'      => $s['raison'],
                    ], $skipped),
                ],
            ]);
        }

        // ── Présence existante ?
        $presence = $this->entityManager->getRepository(Presence::class)->findOneBy([
            'etudiant' => $etudiant,
            'seance'   => $activeSeance,
        ]);

        $seanceInfo = $this->formatSeanceInfo($activeSeance);
        $heureDebut = $activeSeance->getHeureDebut()->format('H:i');

        // Pas encore de présence → enregistrer l'entrée
        if (!$presence) {
            $debutPlus15 = (clone $activeSeance->getHeureDebut())->modify('+15 minutes')->format('H:i');

            // Retard excessif : entrée bloquée après heureDebut + 15 min
            if ($nowTime > $debutPlus15) {
                return new JsonResponse([
                    'success' => false,
                    'message' => 'Accès refusé — Retard excessif',
                    'details' => sprintf(
                        'Le délai d\'entrée autorisé est dépassé. Cours commencé à %s, limite à %s, il est %s.',
                        $heureDebut, $debutPlus15, $nowTime
                    ),
                    'etudiant' => $this->formatEtudiantInfo($etudiant),
                    'seance'   => $seanceInfo,
                ]);
            }

            // Statut : présent si arrivé avant ou à l'heure de début, retard sinon
            $statut = ($nowTime <= $heureDebut) ? 'present' : 'retard';

            $presence = new Presence();
            $presence->setHeureEntree($now);
            $presence->setModeEntree('rfid');
            $presence->setStatut($statut);
            $presence->setSortieAnticipee(false);
            $presence->setEtudiant($etudiant);
            $presence->setSeance($activeSeance);
            $this->entityManager->persist($presence);
            $this->entityManager->flush();

            $msg = $statut === 'present'
                ? 'Entrée enregistrée — Présent'
                : sprintf('Entrée enregistrée — Retard (%s min)', $this->minutesDiff($heureDebut, $nowTime));

            return new JsonResponse([
                'success'     => true,
                'action'      => 'entree',
                'message'     => $msg,
                'statut'      => $statut,
                'heureEntree' => $now->format('H:i'),
                'heureSortie' => null,
                'etudiant'    => $this->formatEtudiantInfo($etudiant),
                'seance'      => $seanceInfo,
                'presenceId'  => $presence->getId(),
            ]);
        }

        // Sortie déjà enregistrée → ré-entrée
        if ($presence->getHeureSortie()) {
            $presence->setHeureSortie(null);
            $presence->setModeSortie(null);
            $presence->setSortieAnticipee(false);
            $this->entityManager->flush();

            return new JsonResponse([
                'success'     => true,
                'action'      => 'rentree',
                'message'     => 'Ré-entrée enregistrée',
                'statut'      => $presence->getStatut(),
                'heureEntree' => $presence->getHeureEntree()->format('H:i'),
                'heureSortie' => null,
                'etudiant'    => $this->formatEtudiantInfo($etudiant),
                'seance'      => $seanceInfo,
                'presenceId'  => $presence->getId(),
            ]);
        }

        // Présence sans sortie → enregistrer la sortie
        $heureFin   = $activeSeance->getHeureFin();
        $finMoins10 = (clone $heureFin)->modify('-10 minutes')->format('H:i');

        if ($nowTime >= $finMoins10) {
            // Dans les 10 dernières minutes ou après → cours considéré terminé, heureSortie = heureFin
            $exitDt = clone $todayStart;
            $exitDt->setTime((int) $heureFin->format('H'), (int) $heureFin->format('i'), 0);
            $presence->setHeureSortie($exitDt);
            $presence->setModeSortie('rfid');
            $presence->setSortieAnticipee(false);
            $this->entityManager->flush();

            return new JsonResponse([
                'success'         => true,
                'action'          => 'sortie',
                'message'         => 'Sortie enregistrée — Cours complété',
                'statut'          => $presence->getStatut(),
                'heureEntree'     => $presence->getHeureEntree()->format('H:i'),
                'heureSortie'     => $heureFin->format('H:i'),
                'sortieAnticipee' => false,
                'etudiant'        => $this->formatEtudiantInfo($etudiant),
                'seance'          => $seanceInfo,
                'presenceId'      => $presence->getId(),
            ]);
        }

        // Sortie anticipée — tolérée si ≥ finMoins10, non tolérée sinon
        // Ici : nowTime < finMoins10 → sortie anticipée non tolérée
        $finMoins20 = (clone $heureFin)->modify('-20 minutes')->format('H:i');
        $typeSortie = ($nowTime >= $finMoins20) ? 'toleree' : 'non_toleree';

        $presence->setHeureSortie($now);
        $presence->setModeSortie('rfid');
        $presence->setSortieAnticipee(true);
        if (method_exists($presence, 'setSortieAnticipeeType')) {
            $presence->setSortieAnticipeeType($typeSortie);
        }
        $this->entityManager->flush();

        $msg = $typeSortie === 'toleree'
            ? 'Sortie anticipée tolérée (dans les 20 dernières minutes)'
            : 'Sortie anticipée non tolérée';

        return new JsonResponse([
            'success'              => true,
            'action'               => 'sortie',
            'message'              => $msg,
            'statut'               => $presence->getStatut(),
            'heureEntree'          => $presence->getHeureEntree()->format('H:i'),
            'heureSortie'          => $now->format('H:i'),
            'sortieAnticipee'      => true,
            'sortieAnticipeeType'  => $typeSortie,
            'etudiant'             => $this->formatEtudiantInfo($etudiant),
            'seance'               => $seanceInfo,
            'presenceId'           => $presence->getId(),
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Scan enseignant
    // ─────────────────────────────────────────────────────────────────────────
    private function handleEnseignantScan(Enseignant $enseignant): JsonResponse
    {
        $now        = new \DateTime();
        $nowTime    = $now->format('H:i');
        $todayStart = new \DateTime('today midnight');
        $todayEnd   = new \DateTime('tomorrow midnight');

        // Auto-clôture globale : tous les étudiants/enseignants dont la séance est terminée
        $this->autoCloseEndedPresences($todayStart, $todayEnd, $nowTime);

        $seancesAujourdhui = $this->entityManager->getRepository(Seance::class)
            ->createQueryBuilder('s')
            ->select('s', 'c', 'sa')
            ->innerJoin('s.cours', 'c')
            ->leftJoin('s.salle', 'sa')
            ->where('s.date >= :todayStart AND s.date < :todayEnd')
            ->andWhere('c.enseignant = :enseignant')
            ->setParameter('todayStart', $todayStart)
            ->setParameter('todayEnd',   $todayEnd)
            ->setParameter('enseignant', $enseignant)
            ->getQuery()
            ->getResult();

        $activeSeance = null;
        foreach ($seancesAujourdhui as $seance) {
            $debut = $seance->getHeureDebut()?->format('H:i');
            $fin   = $seance->getHeureFin()?->format('H:i');
            if (!$debut || !$fin) continue;

            $debutAvec30Min = (clone $seance->getHeureDebut())->modify('-30 minutes')->format('H:i');
            if ($nowTime >= $debutAvec30Min && $nowTime <= $fin) {
                $activeSeance = $seance;
                break;
            }
        }

        if (!$activeSeance) {
            return new JsonResponse([
                'success'    => true,
                'action'     => 'info',
                'message'    => 'Badge enseignant reconnu — Aucune séance active',
                'details'    => count($seancesAujourdhui) === 0
                    ? "Aucun cours planifié aujourd'hui"
                    : "Aucun cours en cours actuellement (heure : $nowTime)",
                'enseignant' => $this->formatEnseignantInfo($enseignant),
            ]);
        }

        $seanceInfo = $this->formatSeanceInfo($activeSeance);
        $presenceEns = $this->entityManager->getRepository(Presence::class)->findOneBy([
            'enseignant' => $enseignant,
            'seance'     => $activeSeance,
        ]);

        $heureDebut = $activeSeance->getHeureDebut()->format('H:i');

        if (!$presenceEns) {
            $statut = ($nowTime <= $heureDebut) ? 'present' : 'retard';
            $presenceEns = new Presence();
            $presenceEns->setHeureEntree($now);
            $presenceEns->setModeEntree('rfid');
            $presenceEns->setStatut($statut);
            $presenceEns->setSortieAnticipee(false);
            $presenceEns->setEnseignant($enseignant);
            $presenceEns->setSeance($activeSeance);
            $this->entityManager->persist($presenceEns);
            $this->entityManager->flush();

            return new JsonResponse([
                'success'     => true,
                'action'      => 'entree',
                'message'     => 'Entrée enseignant enregistrée',
                'statut'      => $statut,
                'heureEntree' => $now->format('H:i'),
                'heureSortie' => null,
                'enseignant'  => $this->formatEnseignantInfo($enseignant),
                'seance'      => $seanceInfo,
                'presenceId'  => $presenceEns->getId(),
            ]);
        }

        if ($presenceEns->getHeureSortie()) {
            $presenceEns->setHeureSortie(null);
            $presenceEns->setModeSortie(null);
            $presenceEns->setSortieAnticipee(false);
            $this->entityManager->flush();

            return new JsonResponse([
                'success'     => true,
                'action'      => 'rentree',
                'message'     => 'Ré-entrée enseignant enregistrée',
                'statut'      => $presenceEns->getStatut(),
                'heureEntree' => $presenceEns->getHeureEntree()->format('H:i'),
                'heureSortie' => null,
                'enseignant'  => $this->formatEnseignantInfo($enseignant),
                'seance'      => $seanceInfo,
                'presenceId'  => $presenceEns->getId(),
            ]);
        }

        $finMoins10 = (clone $activeSeance->getHeureFin())->modify('-10 minutes')->format('H:i');
        $sortieAnticipee = $nowTime < $finMoins10;
        $presenceEns->setHeureSortie($now);
        $presenceEns->setModeSortie('rfid');
        $presenceEns->setSortieAnticipee($sortieAnticipee);
        $this->entityManager->flush();

        return new JsonResponse([
            'success'         => true,
            'action'          => 'sortie',
            'message'         => $sortieAnticipee ? 'Sortie anticipée enseignant' : 'Sortie enseignant enregistrée',
            'statut'          => $presenceEns->getStatut(),
            'heureEntree'     => $presenceEns->getHeureEntree()->format('H:i'),
            'heureSortie'     => $now->format('H:i'),
            'sortieAnticipee' => $sortieAnticipee,
            'enseignant'      => $this->formatEnseignantInfo($enseignant),
            'seance'          => $seanceInfo,
            'presenceId'      => $presenceEns->getId(),
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Clôture automatiquement toutes les présences ouvertes (sans heureSortie)
     * dont la séance est terminée. heureSortie = heureFin, modeSortie = 'auto'.
     * Appelée à chaque scan pour que les absences de fin de cours soient closes
     * sans attendre que l'étudiant bade à nouveau.
     */
    private function autoCloseEndedPresences(
        \DateTime $todayStart,
        \DateTime $todayEnd,
        string    $nowTime
    ): void {
        $openPresences = $this->entityManager->getRepository(Presence::class)
            ->createQueryBuilder('p')
            ->join('p.seance', 's')
            ->where('p.heureSortie IS NULL')
            ->andWhere('s.date >= :todayStart AND s.date < :todayEnd')
            ->setParameter('todayStart', $todayStart)
            ->setParameter('todayEnd',   $todayEnd)
            ->getQuery()
            ->getResult();

        $changed = false;
        foreach ($openPresences as $presence) {
            $heureFin = $presence->getSeance()->getHeureFin();
            if (!$heureFin) continue;

            // Clôturer dès que la séance est terminée (heureFin dépassée)
            if ($nowTime > $heureFin->format('H:i')) {
                $exitDt = clone $todayStart;
                $exitDt->setTime((int) $heureFin->format('H'), (int) $heureFin->format('i'), 0);
                $presence->setHeureSortie($exitDt);
                $presence->setModeSortie('auto');
                $presence->setSortieAnticipee(false);
                $changed = true;
            }
        }

        if ($changed) {
            $this->entityManager->flush();
        }
    }

    private function minutesDiff(string $heureDebut, string $nowTime): int
    {
        [$hD, $mD] = array_map('intval', explode(':', $heureDebut));
        [$hN, $mN] = array_map('intval', explode(':', $nowTime));
        return max(0, ($hN * 60 + $mN) - ($hD * 60 + $mD));
    }

    private function formatEtudiantInfo(Etudiant $e): array
    {
        return [
            'id'        => $e->getId(),
            'nom'       => $e->getNom(),
            'prenom'    => $e->getPrenom(),
            'matricule' => $e->getMatricule(),
            'niveau'    => $e->getNiveau(),
            'filiere'   => $e->getFiliere()?->getNom(),
            'option'    => $e->getOptions()?->getNom(),
        ];
    }

    private function formatEnseignantInfo(Enseignant $e): array
    {
        return [
            'id'      => $e->getId(),
            'nom'     => $e->getNom(),
            'prenom'  => $e->getPrenom(),
            'grade'   => $e->getGrade(),
            'uidRfid' => $e->getUidRfid(),
        ];
    }

    private function formatSeanceInfo(Seance $s): array
    {
        $optionEffective = $s->getOption() ?? $s->getCours()->getOptions();
        return [
            'id'         => $s->getId(),
            'cours'      => $s->getCours()->getIntitule(),
            'code'       => $s->getCours()->getCode(),
            'niveau'     => $s->getCours()->getNiveau(),
            'option'     => $optionEffective?->getNom(),
            'salle'      => $s->getSalle()?->getNom(),
            'heureDebut' => $s->getHeureDebut()->format('H:i'),
            'heureFin'   => $s->getHeureFin()->format('H:i'),
            'type'       => $s->getType(),
        ];
    }
}
