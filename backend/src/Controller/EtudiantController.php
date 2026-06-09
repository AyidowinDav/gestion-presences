<?php

namespace App\Controller;

use App\Entity\AnneeAcademique;
use App\Entity\Centre;
use App\Entity\Etudiant;
use App\Entity\Filiere;
use App\Entity\Inscription;
use App\Entity\Options;
use App\Entity\Presence;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/etudiants')]
class EtudiantController extends AbstractController
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ) {}

    #[Route('/check-unique', name: 'api_etudiants_check_unique', methods: ['GET'])]
    public function checkUnique(Request $request): JsonResponse
    {
        try {
            $matricule = $request->query->get('matricule', '');
            $excludeId = $request->query->get('exclude_id');

            $qb = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
                ->select('COUNT(e.id)')
                ->where('e.matricule = :matricule')
                ->setParameter('matricule', $matricule);

            if ($excludeId) {
                $qb->andWhere('e.id != :excludeId')->setParameter('excludeId', $excludeId);
            }

            $count = $qb->getQuery()->getSingleScalarResult();

            return new JsonResponse(['isUnique' => (int)$count === 0]);
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('', name: 'api_etudiants_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $filiereId = $request->query->get('filiere_id');
        $optionId = $request->query->get('option_id');
        $niveau = $request->query->get('niveau');
        $search = $request->query->get('search');

        $qb = $this->entityManager->getRepository(Etudiant::class)->createQueryBuilder('e')
            ->leftJoin('e.filiere', 'f')
            ->leftJoin('e.options', 'o')
            ->select('e', 'f', 'o');

        if ($filiereId) {
            $qb->andWhere('e.filiere = :filiereId')
               ->setParameter('filiereId', $filiereId);

            if (!$optionId) {
                $options = $this->entityManager->getRepository(Options::class)
                    ->createQueryBuilder('opt')
                    ->where('opt.filiere = :filiereId')
                    ->setParameter('filiereId', $filiereId)
                    ->getQuery()
                    ->getResult();

                if (!empty($options)) {
                    $qb->andWhere('e.options IN (:options)')
                       ->setParameter('options', $options);
                }
            }
        }

        if ($optionId) {
            $qb->andWhere('e.options = :optionId')
               ->setParameter('optionId', $optionId);
        }

        if ($niveau) {
            $qb->andWhere('e.niveau = :niveau')
               ->setParameter('niveau', $niveau);
        }

        if ($search) {
            $qb->andWhere('e.nom LIKE :search OR e.prenom LIKE :search OR e.matricule LIKE :search')
               ->setParameter('search', '%' . $search . '%');
        }

        $etudiants = $qb->getQuery()->getResult();

        $data = [];
        foreach ($etudiants as $etudiant) {
            $data[] = $this->formatEtudiant($etudiant);
        }

        return new JsonResponse($data);
    }

    #[Route('', name: 'api_etudiants_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        if (!isset($data['matricule']) || !isset($data['nom']) || !isset($data['prenom']) || !isset($data['niveau'])) {
            return new JsonResponse(['error' => 'Matricule, nom, prénom et niveau sont requis'], 400);
        }

        // Vérifier unicité du matricule
        $existing = $this->entityManager->getRepository(Etudiant::class)->findOneBy(['matricule' => $data['matricule']]);
        if ($existing) {
            return new JsonResponse(['error' => 'Ce matricule existe déjà'], 409);
        }

        $etudiant = new Etudiant();
        $etudiant->setMatricule($data['matricule']);
        $etudiant->setNom($data['nom']);
        $etudiant->setPrenom($data['prenom']);
        $etudiant->setNiveau($data['niveau']);
        $etudiant->setStatut($data['statut'] ?? 'actif');

        if (!empty($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $etudiant->setFiliere($filiere);
            }
        }

        $option = null;
        if (!empty($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $etudiant->setOptions($option);
            }
        }

        // ── Inscription (centre + année académique) ─────────────────────────────
        // Une inscription est créée lorsque le centre ET l'année sont fournis.
        // L'option est obligatoire pour l'inscription (la filière en découle).
        if (!empty($data['centre_id']) && !empty($data['annee_id'])) {
            if (!$option) {
                return new JsonResponse(['error' => "L'option est requise pour inscrire l'étudiant"], 400);
            }
            $centre = $this->entityManager->getRepository(Centre::class)->find($data['centre_id']);
            $annee  = $this->entityManager->getRepository(AnneeAcademique::class)->find($data['annee_id']);
            if (!$centre || !$annee) {
                return new JsonResponse(['error' => 'Centre ou année académique introuvable'], 404);
            }

            $inscription = new Inscription();
            $inscription->setEtudiant($etudiant);
            $inscription->setCentre($centre);
            $inscription->setAnneeAcademique($annee);
            $inscription->setOption($option);
            $this->entityManager->persist($inscription);
        }

        // Génération automatique de l'UID RFID (8 hex uniques)
        do {
            $uid = strtoupper(bin2hex(random_bytes(4)));
        } while ($this->entityManager->getRepository(Etudiant::class)->findOneBy(['uidRfid' => $uid]));
        $etudiant->setUidRfid($uid);

        // QR code = matricule encodé en base64 pour lecture rapide
        $etudiant->setQrCodeData(base64_encode($data['matricule']));

        $this->entityManager->persist($etudiant);
        $this->entityManager->flush();

        return new JsonResponse([
            'id'         => $etudiant->getId(),
            'uidRfid'    => $uid,
            'qrCodeData' => $etudiant->getQrCodeData(),
            'message'    => 'Étudiant créé avec succès',
        ], 201);
    }

    #[Route('/import', name: 'api_etudiants_import', methods: ['POST'])]
    public function import(Request $request): JsonResponse
    {
        $file      = $request->files->get('file');
        $filiereId = $request->request->get('filiere_id');
        $defNiveau = $request->request->get('niveau');     // niveau par défaut (optionnel)
        $defOptId  = $request->request->get('option_id');  // option par défaut (optionnel)

        if (!$file)      return new JsonResponse(['error' => 'Aucun fichier fourni'], 400);
        if (!$filiereId) return new JsonResponse(['error' => 'La filière est requise'], 400);

        $filiere = $this->entityManager->getRepository(Filiere::class)->find($filiereId);
        if (!$filiere) return new JsonResponse(['error' => 'Filière introuvable'], 404);

        // Options de la filière, indexées par code et par nom (insensible casse + accents)
        $normSimple = fn(string $s) => strtr(mb_strtolower(trim($s)), [
            'é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','à'=>'a','â'=>'a','ä'=>'a',
            'î'=>'i','ï'=>'i','ô'=>'o','ö'=>'o','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c',
        ]);
        $optByKey = [];
        foreach ($filiere->getOptions() as $o) {
            $optByKey[$normSimple($o->getCode())] = $o;
            $optByKey[$normSimple($o->getNom())]  = $o;
        }
        $defOption = $defOptId ? $this->entityManager->getRepository(Options::class)->find($defOptId) : null;

        // Lecture + nettoyage BOM
        $content = (string) file_get_contents($file->getPathname());
        $content = preg_replace('/^\x{FEFF}/u', '', $content);
        $rows = preg_split('/\r\n|\r|\n/', $content);

        // Séparateur : ; ou , (le plus fréquent sur la 1re ligne non vide)
        $first = '';
        foreach ($rows as $r) { if (trim($r) !== '') { $first = $r; break; } }
        $sep = substr_count($first, ';') >= substr_count($first, ',') ? ';' : ',';

        // En-tête -> index de colonnes
        $headerCells = array_map(fn($c) => $normSimple($c), str_getcsv($first, $sep));
        $col = ['matricule'=>-1,'nom'=>-1,'prenom'=>-1,'niveau'=>-1,'option'=>-1];
        foreach ($headerCells as $i => $h) {
            if (str_contains($h,'matricule'))            $col['matricule']=$i;
            elseif ($h==='nom')                          $col['nom']=$i;
            elseif (str_contains($h,'prenom')||str_contains($h,'prénom')) $col['prenom']=$i;
            elseif (str_contains($h,'niveau'))           $col['niveau']=$i;
            elseif (str_contains($h,'option')||str_contains($h,'filiere')) $col['option']=$i;
        }
        $hasHeader = $col['nom'] !== -1 || $col['prenom'] !== -1;
        if (!$hasHeader) {
            // Pas d'en-tête reconnu : ordre supposé matricule;nom;prenom;niveau;option
            $col = ['matricule'=>0,'nom'=>1,'prenom'=>2,'niveau'=>3,'option'=>4];
        }

        $imported = 0; $skipped = 0; $tmp = 0; $errors = [];
        $seen = [];
        $repo = $this->entityManager->getRepository(Etudiant::class);

        foreach ($rows as $idx => $line) {
            if (trim($line) === '') continue;
            if ($hasHeader && $idx === 0) continue;
            $c = str_getcsv($line, $sep);
            $get = fn(string $k) => ($col[$k] >= 0 && isset($c[$col[$k]])) ? trim($c[$col[$k]]) : '';

            $nom = $get('nom'); $prenom = $get('prenom');
            if ($nom === '' && $prenom === '') continue; // ligne vide
            if ($nom === '') { $errors[] = "Ligne ".($idx+1)." : nom manquant"; continue; }

            $niveau = $get('niveau') ?: $defNiveau;
            if (!$niveau) { $errors[] = "Ligne ".($idx+1)." : niveau manquant"; continue; }

            // Option : code/nom du fichier, sinon option par défaut
            $optCode = $get('option');
            $option = $optCode !== '' ? ($optByKey[$normSimple($optCode)] ?? null) : $defOption;

            // Matricule : fourni (unique) sinon généré
            $mat = $get('matricule');
            if ($mat === '' || $mat === '—' || isset($seen[$mat]) || $repo->findOneBy(['matricule' => $mat])) {
                if ($mat !== '' && (isset($seen[$mat]) || $repo->findOneBy(['matricule' => $mat]))) { $skipped++; continue; }
                do { $mat = sprintf('IMP-%s-%04d', $filiere->getCode(), ++$tmp); }
                while (isset($seen[$mat]) || $repo->findOneBy(['matricule' => $mat]));
            }
            $seen[$mat] = true;

            $e = new Etudiant();
            $e->setMatricule($mat);
            $e->setNom($nom);
            $e->setPrenom($prenom);
            $e->setNiveau($niveau);
            $e->setStatut('actif');
            $e->setFiliere($filiere);
            if ($option) $e->setOptions($option);
            do { $uid = strtoupper(bin2hex(random_bytes(4))); }
            while ($repo->findOneBy(['uidRfid' => $uid]));
            $e->setUidRfid($uid);
            $e->setQrCodeData(base64_encode($mat));

            $this->entityManager->persist($e);
            $imported++;
        }

        $this->entityManager->flush();

        return new JsonResponse([
            'imported' => $imported,
            'skipped'  => $skipped,
            'errors'   => array_slice($errors, 0, 20),
            'message'  => "$imported étudiant(s) importé(s)" . ($skipped ? ", $skipped ignoré(s) (matricule existant)" : ''),
        ], 201);
    }

    #[Route('/{id}', name: 'api_etudiants_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(int $id): JsonResponse
    {
        try {
            $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

            if (!$etudiant) {
                return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
            }

            return new JsonResponse($this->formatEtudiant($etudiant));
        } catch (\Throwable $e) {
            return new JsonResponse(['error' => 'Erreur lors de la récupération de l\'étudiant', 'message' => $e->getMessage()], 500);
        }
    }

    #[Route('/{id}', name: 'api_etudiants_update', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function update(int $id, Request $request): JsonResponse
    {
        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        $data = json_decode($request->getContent(), true);

        if (isset($data['matricule'])) {
            // Vérifier unicité si le matricule change
            if ($data['matricule'] !== $etudiant->getMatricule()) {
                $existing = $this->entityManager->getRepository(Etudiant::class)->findOneBy(['matricule' => $data['matricule']]);
                if ($existing) {
                    return new JsonResponse(['error' => 'Ce matricule existe déjà'], 409);
                }
            }
            $etudiant->setMatricule($data['matricule']);
        }
        if (isset($data['nom'])) {
            $etudiant->setNom($data['nom']);
        }
        if (isset($data['prenom'])) {
            $etudiant->setPrenom($data['prenom']);
        }
        if (isset($data['niveau'])) {
            $etudiant->setNiveau($data['niveau']);
        }
        if (isset($data['statut'])) {
            $etudiant->setStatut($data['statut']);
        }
        if (array_key_exists('uid_rfid', $data)) {
            $etudiant->setUidRfid($data['uid_rfid'] ?: null);
        }
        if (array_key_exists('qr_code_data', $data)) {
            $etudiant->setQrCodeData($data['qr_code_data'] ?: null);
        }

        if (!empty($data['filiere_id'])) {
            $filiere = $this->entityManager->getRepository(Filiere::class)->find($data['filiere_id']);
            if ($filiere) {
                $etudiant->setFiliere($filiere);
            }
        }

        if (!empty($data['option_id'])) {
            $option = $this->entityManager->getRepository(Options::class)->find($data['option_id']);
            if ($option) {
                $etudiant->setOptions($option);
            }
        }

        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Étudiant mis à jour avec succès']);
    }

    #[Route('/{id}', name: 'api_etudiants_delete', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function delete(int $id): JsonResponse
    {
        $etudiant = $this->entityManager->getRepository(Etudiant::class)->find($id);

        if (!$etudiant) {
            return new JsonResponse(['error' => 'Étudiant non trouvé'], 404);
        }

        // Détacher les présences (etudiant_id nullable → on met NULL, les records restent)
        $presences = $this->entityManager->getRepository(Presence::class)
            ->findBy(['etudiant' => $etudiant]);
        foreach ($presences as $p) {
            $p->setEtudiant(null);
        }

        $this->entityManager->remove($etudiant);
        $this->entityManager->flush();

        return new JsonResponse(['message' => 'Étudiant supprimé avec succès']);
    }

    private function formatEtudiant(Etudiant $etudiant): array
    {
        return [
            'id' => $etudiant->getId(),
            'matricule' => $etudiant->getMatricule(),
            'nom' => $etudiant->getNom(),
            'prenom' => $etudiant->getPrenom(),
            'niveau' => $etudiant->getNiveau(),
            'statut' => $etudiant->getStatut(),
            'uidRfid' => $etudiant->getUidRfid(),
            'qrCodeData' => $etudiant->getQrCodeData(),
            'filiere' => $etudiant->getFiliere() ? [
                'id' => $etudiant->getFiliere()->getId(),
                'nom' => $etudiant->getFiliere()->getNom(),
                'code' => $etudiant->getFiliere()->getCode()
            ] : null,
            'options' => $etudiant->getOptions() ? [
                'id'   => $etudiant->getOptions()->getId(),
                'nom'  => $etudiant->getOptions()->getNom(),
                'code' => $etudiant->getOptions()->getCode(),
            ] : null,
            'centre' => ($insc = $etudiant->getInscriptionCourante()) && $insc->getCentre() ? [
                'id'  => $insc->getCentre()->getId(),
                'nom' => $insc->getCentre()->getNom(),
            ] : null,
            'anneeAcademique' => ($insc = $etudiant->getInscriptionCourante()) && $insc->getAnneeAcademique() ? [
                'id'              => $insc->getAnneeAcademique()->getId(),
                'anneeAcademique' => $insc->getAnneeAcademique()->getAnneeAcademique(),
            ] : null,
        ];
    }
}
