<?php
// Import des étudiants depuis etudiants.csv
// Garde: salle, user. Vide: presence, seance_cours, seance, cours, etudiant, options, enseignant, filiere.

$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

echo "== Nettoyage ==\n";
$pdo->exec("SET FOREIGN_KEY_CHECKS=0");
foreach (['presence', 'seance_cours', 'seance', 'cours', 'etudiant', 'options', 'enseignant', 'filiere'] as $t) {
    $pdo->exec("TRUNCATE TABLE `$t`");
    echo "  vidé: $t\n";
}
$pdo->exec("SET FOREIGN_KEY_CHECKS=1");

echo "== Filières ==\n";
$filieres = [
    'GE'  => 'Génie Électrique',
    'BIO' => 'Biotechnologie',
];
$filId = [];
$insFil = $pdo->prepare("INSERT INTO filiere (nom, code) VALUES (?, ?)");
foreach ($filieres as $code => $nom) {
    $insFil->execute([$nom, $code]);
    $filId[$code] = (int) $pdo->lastInsertId();
    echo "  $code => {$filId[$code]}\n";
}

echo "== Options ==\n";
$options = [
    // code, nom, filiere code
    ['SI',   'Systèmes Industriels',                         'GE'],
    ['SIL',  'Systèmes Informatiques et Logiciels',          'GE'],
    ['RIT',  'Réseaux Informatiques et Télécommunications',  'GE'],
    ['SECU', 'Sécurité Informatique',                        'GE'],
    ['ENR',  'Énergie Renouvelable',                         'GE'],
    ['IAA',  'Industrie Agro-alimentaire',                   'BIO'],
    ['CCQ',  'Chimie et Contrôle de Qualité',                'BIO'],
];
$optId = [];
$insOpt = $pdo->prepare("INSERT INTO options (nom, code, filiere_id) VALUES (?, ?, ?)");
foreach ($options as [$code, $nom, $fc]) {
    $insOpt->execute([$nom, $code, $filId[$fc]]);
    $optId[$fc . ':' . $code] = (int) $pdo->lastInsertId();
    echo "  $fc/$code => {$optId[$fc . ':' . $code]}\n";
}

echo "== Étudiants ==\n";

// etudiants.csv contient une ligne d'en-tête ; les fichiers part_* n'en ont pas.
$fichiers = [
    ['etudiants.csv',     true],
    ['part_l2.csv',       false],
    ['part_l3.csv',       false],
    ['part_l3b.csv',      false],
    ['part_l4l5bio.csv',  false],
];

$insEtu = $pdo->prepare(
    "INSERT INTO etudiant (matricule, nom, prenom, niveau, statut, filiere_id, options_id)
     VALUES (?, ?, ?, ?, 'actif', ?, ?)"
);

$count = 0; $tmp = 0; $errors = 0;
foreach ($fichiers as [$fichier, $hasHeader]) {
    $path = __DIR__ . '/' . $fichier;
    $fh = fopen($path, 'r');
    if (!$fh) { fwrite(STDERR, "$fichier introuvable\n"); $errors++; continue; }
    echo "  -- $fichier\n";

    $line = 0;
    while (($raw = fgets($fh)) !== false) {
        $line++;
        $raw = rtrim($raw, "\r\n");
        if ($raw === '' || ($hasHeader && $line === 1)) continue; // header / vide
        $c = explode(';', $raw);
        if (count($c) < 6) { fwrite(STDERR, "$fichier:$line ignorée: $raw\n"); $errors++; continue; }
        [$mat, $nom, $prenom, $niveau, $fc, $oc] = array_map('trim', $c);

        if ($mat === '' || $mat === '—') {
            $mat = sprintf('SANS-MAT-%04d', ++$tmp);
        }
        if (!isset($filId[$fc])) { fwrite(STDERR, "$fichier:$line filière inconnue: $fc\n"); $errors++; continue; }
        $oid = null;
        if ($oc !== '') {
            $key = $fc . ':' . $oc;
            if (!isset($optId[$key])) { fwrite(STDERR, "$fichier:$line option inconnue: $key\n"); $errors++; continue; }
            $oid = $optId[$key];
        }
        $insEtu->execute([$mat, $nom, $prenom, $niveau, $filId[$fc], $oid]);
        $count++;
    }
    fclose($fh);
}

echo "== Terminé ==\n";
echo "  étudiants insérés: $count\n";
echo "  matricules générés (manquants): $tmp\n";
echo "  erreurs: $errors\n";
