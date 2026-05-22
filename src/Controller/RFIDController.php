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
            $uid  = trim($data['uid'] ?? '');

            if (!$uid) {
                return new JsonResponse(['success' => false, 'message' => 'UID RFID requis'], 400);
            }

            // 1. Trouver l'étudiant
            $etudiantRepo = $this->entityManager->getRepository(Etudiant::class);
            $etudiant = $etudiantRepo->findOneBy(['uidRfid' => $uid])
                     ?? $etudiantRepo->findOneBy(['uidRfid' => strtoupper($uid)])
                     ?? $etudiantRepo->findOneBy(['matricule' => $uid])
                     ?? $etudiantRepo->findOneBy(['matricule' => strtoupper($uid)]);

            $enseignantRepo = $this->entityManager->getRepository(Enseignant::class);
            $enseignant = null;

            if (!$etudiant) {
                $enseignant = $enseignantRepo->findOneBy(['uidRfid' => $uid])
                    ?? $enseignantRepo->findOneBy(['uidRfid' => strtoupper($uid)]);

                if ($enseignant) {
                    // Chercher si l'enseignant a une séance maintenant
                    $now = new \DateTime();
                    $todayStart = new \DateTime($now->format('Y-m-d') . ' 00:00:00');
                    $todayEnd   = new \DateTime($now->format('Y-m-d') . ' 23:59:59');

                    $seances = $this->entityManager->getRepository(Seance::class)
                        ->createQueryBuilder('s')
                        ->innerJoin('s.cours', 'c')
                        ->where('c.enseignant = :ens')
                        ->andWhere('s.date >= :start AND s.date <= :end')
                        ->setParameter('ens', $enseignant)
                        ->setParameter('start', $todayStart)
                        ->setParameter('end', $todayEnd)
                        ->getQuery()
                        ->getResult();

                    $activeSeance = null;
                    foreach ($seances as $s) {
                        $debut = $s->getHeureDebut();
                        $fin = $s->getHeureFin();
                        // Si on est dans la plage (avec 15min d'avance autorisées)
                        if ($now >= (clone $debut)->modify('-15 minutes') && $now <= $fin) {
                            $activeSeance = $s;
                            break;
                        }
                    }

                    // Si une séance active est trouvée et l'enseignant est en retard
                    if ($activeSeance && $now > $activeSeance->getHeureDebut()) {
                        $activeSeance->setIsEnseignantRetard(true);
                        $this->entityManager->flush(); // Sauvegarder le changement
                    }
                    $isLate = $activeSeance && $now > $activeSeance->getHeureDebut();

                    return new JsonResponse([
                        'success' => true,
                        'action' => 'entree',
                        'message' => $isLate ? 'Enseignant reconnu (en retard)' : 'Enseignant reconnu (à l\'heure)',
                        'enseignant' => $this->formatEnseignantInfo($enseignant),
                        'seance' => $activeSeance ? $this->formatSeanceInfo($activeSeance) : null,
                        'data' => [
                            'uid' => $uid,
                            'type' => 'enseignant',
                            'isLate' => $isLate
                        ],
                    ]);
                }

                return new JsonResponse([
                    'success' => false,
                    'message' => 'Badge non reconnu',
                    'details' => 'Aucun étudiant ou enseignant trouvé avec cet UID',
                ]);
            }

            if (strtolower((string) $etudiant->getStatut()) !== 'actif') {
                return new JsonResponse([
                    'success' => false,
                    'message' => 'Étudiant non autorisé',
                    'details' => 'Statut du compte : ' . $etudiant->getStatut(),
                    'etudiant' => $this->formatEtudiantInfo($etudiant),
                ]);
            }

            // 2. Charger toutes les séances d'aujourd'hui avec toutes leurs relations
            $now        = new \DateTime();
            $nowTime    = $now->format('H:i');
            $todayStart = new \DateTime($now->format('Y-m-d') . ' 00:00:00');
            $todayEnd   = new \DateTime($now->format('Y-m-d') . ' 23:59:59');

            /** @var Seance[] $seances */
            $seances = $this->entityManager->getRepository(Seance::class)
                ->createQueryBuilder('s')
                ->select('s', 'c', 'cf', 'co', 'sa', 'ens')
                ->innerJoin('s.cours', 'c')
                ->leftJoin('c.filiere', 'cf')
                ->leftJoin('c.options', 'co')
                ->leftJoin('s.salle', 'sa')
                ->leftJoin('c.enseignant', 'ens')
                ->where('s.date >= :todayStart AND s.date <= :todayEnd')
                ->setParameter('todayStart', $todayStart)
                ->setParameter('todayEnd', $todayEnd)
                ->getQuery()
                ->getResult();

            // Profil de l'étudiant
            $etudFiliere = $etudiant->getFiliere();
            $etudOption  = $etudiant->getOptions();
            $etudNiveau  = $etudiant->getNiveau();

            $activeSeance = null;
            $debugLog     = [];

            foreach ($seances as $seance) {
                $debut = $seance->getHeureDebut()?->format('H:i');
                $fin   = $seance->getHeureFin()?->format('H:i');

                if (!$debut || !$fin) {
                    $debugLog[] = ['seance_id' => $seance->getId(), 'skip' => 'heureDebut ou heureFin manquante'];
                    continue;
                }

                // Vérification plage horaire (tolérance 15 min avant le début, jusqu'à la fin)
                $debutTolerance = (clone $seance->getHeureDebut())->modify('-15 minutes')->format('H:i');
                if ($nowTime < $debutTolerance || $nowTime > $fin) {
                    $debugLog[] = [
                        'seance_id' => $seance->getId(),
                        'skip' => 'hors plage horaire',
                        'now' => $nowTime, 'debut_tolerance' => $debutTolerance, 'fin' => $fin,
                    ];
                    continue;
                }

                $cours       = $seance->getCours();
                $coursFiliere = $cours->getFiliere();
                $coursOption  = $cours->getOptions();
                $coursNiveau  = $cours->getNiveau();

                // Vérification filière
                if ($coursFiliere && $etudFiliere
                    && $coursFiliere->getId() !== $etudFiliere->getId()) {
                    $debugLog[] = [
                        'seance_id' => $seance->getId(),
                        'skip' => 'filiere mismatch',
                        'cours_filiere' => $coursFiliere->getNom(),
                        'etud_filiere'  => $etudFiliere->getNom(),
                    ];
                    continue;
                }

                // Vérification niveau
                if ($coursNiveau && $etudNiveau && $coursNiveau !== $etudNiveau) {
                    $debugLog[] = [
                        'seance_id'    => $seance->getId(),
                        'skip'         => 'niveau mismatch',
                        'cours_niveau' => $coursNiveau,
                        'etud_niveau'  => $etudNiveau,
                    ];
                    continue;
                }

                // Vérification option:
                // Si le cours a une option définie, l'étudiant doit avoir cette même option.
                // Si le cours n'a pas d'option définie, l'option de l'étudiant n'est pas un critère de filtrage ici.
                $etudOptionId = $etudOption ? $etudOption->getId() : null;
                $coursOptionId = $coursOption ? $coursOption->getId() : null;

                if ($coursOptionId !== null && $etudOptionId !== $coursOptionId) {
                    $debugLog[] = [
                        'seance_id'   => $seance->getId(),
                        'skip'        => 'option mismatch (course requires specific option)',
                        'cours_option' => $coursOption ? $coursOption->getNom() : 'N/A',
                        'etud_option'  => $etudOption ? $etudOption->getNom() : 'N/A',
                        'cours_option_id' => $coursOptionId,
                        'etud_option_id'  => $etudOptionId,

                    ];
                    continue;
                }

                $activeSeance = $seance;
                break;
            }

            if (!$activeSeance) {
                return new JsonResponse([
                    'success' => false,
                    'message' => 'Aucune séance active trouvée',
                    'details' => 'Aucune séance en cours ne correspond à votre filière / niveau / option',
                    'etudiant' => $this->formatEtudiantInfo($etudiant),
                    'debug' => [
                        'now'              => $nowTime,
                        'today'            => $now->format('Y-m-d'),
                        'seances_today'    => \count($seances),
                        'etud_filiere'     => $etudFiliere?->getNom(),
                        'etud_option'      => $etudOption?->getNom(),
                        'etud_niveau'      => $etudNiveau,
                        'checks'           => $debugLog,
                    ],
                ]);
            }

            // 3. Présence existante ?
            $presence = $this->entityManager->getRepository(Presence::class)->findOneBy([
                'etudiant' => $etudiant,
                'seance'   => $activeSeance,
            ]);

            $seanceInfo  = $this->formatSeanceInfo($activeSeance);

            if (!$presence) {
                // 4. Vérifier la limite de retard (accès refusé après +15 min)
                $heureDebutStr = $activeSeance->getHeureDebut()->format('H:i');
                $debutPlus15   = (clone $activeSeance->getHeureDebut())->modify('+15 minutes')->format('H:i');

                if ($nowTime > $debutPlus15) {
                    return new JsonResponse([
                        'success' => false,
                        'message' => 'Accès refusé — Retard excessif',
                        'details' => "L'entrée est refusée après 15 minutes de retard (cours débuté à $heureDebutStr)",
                        'etudiant' => $this->formatEtudiantInfo($etudiant),
                        'seance'   => $seanceInfo,
                    ]);
                }

                $statut = ($nowTime <= $heureDebutStr) ? 'present' : 'retard';

                $presence = new Presence();
                $presence->setHeureEntree($now);
                $presence->setModeEntree('rfid');
                $presence->setStatut($statut);
                $presence->setSortieAnticipee(false);
                $presence->setEtudiant($etudiant);
                $presence->setSeance($activeSeance);

                $this->entityManager->persist($presence);
                $this->entityManager->flush();

                return new JsonResponse([
                    'success'     => true,
                    'action'      => 'entree',
                    'message'     => $statut === 'present' ? 'Entrée enregistrée — Présent' : 'Entrée enregistrée — Retard',
                    'statut'      => $statut,
                    'heureEntree' => $now->format('H:i'),
                    'heureSortie' => null,
                    'etudiant'    => $this->formatEtudiantInfo($etudiant),
                    'seance'      => $seanceInfo,
                    'presenceId'  => $presence->getId(),
                ]);
            }

            // 5a. Présence avec sortie enregistrée → ré-entrée en salle
            if ($presence->getHeureSortie()) {
                // L'étudiant revient : on annule la sortie et le statut sortie anticipée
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

            // 5b. Présence sans sortie → enregistrer la sortie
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

        } catch (\Throwable $e) {
            return new JsonResponse([
                'success' => false,
                'message' => 'Erreur serveur',
                'details' => $e->getMessage(),
            ], 500);
        }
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
