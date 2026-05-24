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

            // Fenêtre active : 15 min avant le début jusqu'à la fin du cours
            $debutAvec15Min = (clone $seance->getHeureDebut())->modify('-15 minutes')->format('H:i');

            if ($nowTime < $debutAvec15Min) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "cours pas encore ouvert (début $debut, ouverture $debutAvec15Min, maintenant $nowTime)"];
                continue;
            }

            if ($nowTime > $fin) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "cours terminé (fin $fin, maintenant $nowTime)"];
                continue;
            }

            $cours        = $seance->getCours();
            $coursFiliere = $cours->getFiliere();
            $coursOption  = $cours->getOptions();
            $coursNiveau  = $cours->getNiveau();

            // Vérification filière — obligatoire seulement si le cours ET l'étudiant ont une filière
            if ($coursFiliere && $etudFiliere && $coursFiliere->getId() !== $etudFiliere->getId()) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "filière incompatible ({$coursFiliere->getNom()} ≠ {$etudFiliere->getNom()})"];
                continue;
            }

            // Vérification niveau — obligatoire seulement si les deux ont un niveau
            if ($coursNiveau && $etudNiveau && $coursNiveau !== $etudNiveau) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "niveau incompatible ($coursNiveau ≠ $etudNiveau)"];
                continue;
            }

            // Vérification option — obligatoire seulement si les deux ont une option
            if ($coursOption && $etudOption && $coursOption->getId() !== $etudOption->getId()) {
                $skipped[] = ['id' => $seance->getId(), 'raison' => "option incompatible ({$coursOption->getNom()} ≠ {$etudOption->getNom()})"];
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
        $finMoins10      = (clone $activeSeance->getHeureFin())->modify('-10 minutes')->format('H:i');
        $sortieAnticipee = $nowTime < $finMoins10;

        $presence->setHeureSortie($now);
        $presence->setModeSortie('rfid');
        $presence->setSortieAnticipee($sortieAnticipee);
        $this->entityManager->flush();

        return new JsonResponse([
            'success'         => true,
            'action'          => 'sortie',
            'message'         => $sortieAnticipee ? 'Sortie anticipée enregistrée' : 'Sortie enregistrée',
            'statut'          => $presence->getStatut(),
            'heureEntree'     => $presence->getHeureEntree()->format('H:i'),
            'heureSortie'     => $now->format('H:i'),
            'sortieAnticipee' => $sortieAnticipee,
            'etudiant'        => $this->formatEtudiantInfo($etudiant),
            'seance'          => $seanceInfo,
            'presenceId'      => $presence->getId(),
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

            $debutAvec15Min = (clone $seance->getHeureDebut())->modify('-15 minutes')->format('H:i');
            if ($nowTime >= $debutAvec15Min && $nowTime <= $fin) {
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
        return [
            'id'         => $s->getId(),
            'cours'      => $s->getCours()->getIntitule(),
            'code'       => $s->getCours()->getCode(),
            'niveau'     => $s->getCours()->getNiveau(),
            'salle'      => $s->getSalle()?->getNom(),
            'heureDebut' => $s->getHeureDebut()->format('H:i'),
            'heureFin'   => $s->getHeureFin()->format('H:i'),
            'type'       => $s->getType(),
        ];
    }
}
