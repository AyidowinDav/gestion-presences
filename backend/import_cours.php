<?php
// Import catalogue de cours + enseignants de GE1 / BIOTECH1 (L1)
// Source : emploi du temps GBEGAMEY 2024-2025 (N°1 à N°13).
// MODÈLE : 1 cours = (matière × option). Chaque cours porte donc une option.
// Les groupes du planning sont éclatés en options :
//   - "SI1 - ER1"  -> options SI et ER
//   - "SIL1"       -> option SIL
//   - "RIT1"       -> option RIT
//   - "BIOTECH 1"  -> options IAA et CCQ (filière Biotechnologie)
//   - "SG 1"       -> ignoré (pas d'équivalent en base)
// Ignoré : TPE, RECREATION, Férié, Fini, REVISIONS NOUVEAUX, TPE PROJET, salles.
// NE TOUCHE PAS aux étudiants / filières / options / salles.

$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

echo "== Nettoyage (cours + jointures + enseignant) ==\n";
$pdo->exec("SET FOREIGN_KEY_CHECKS=0");
foreach (['cours_filiere', 'cours_options', 'cours', 'enseignant'] as $t) { $pdo->exec("TRUNCATE TABLE `$t`"); echo "  vidé: $t\n"; }
$pdo->exec("SET FOREIGN_KEY_CHECKS=1");

// --- Options (toutes filières) : code => [id, filiere_id] ---
$opt = [];
foreach ($pdo->query("SELECT code, id, filiere_id FROM options") as $r) {
    $opt[$r['code']] = ['id' => (int) $r['id'], 'fil' => (int) $r['filiere_id']];
}
echo "  options trouvées: " . implode(',', array_keys($opt)) . "\n";

// --- Enseignants ---
echo "== Enseignants ==\n";
$enseignants = [
    'DEGBOE'=>['DEGBOE','D.'],          'AKPONNA'=>['AKPONNA','Marc-Aurèle'],
    'LALEYE'=>['LALEYE',''],            'AHOUANSOU'=>['AHOUANSOU',''],
    'DJOHOU'=>['DJOHOU',''],            'SEFOU'=>['SEFOU',''],
    'LAURIANO'=>['LAURIANO',''],        'AGBOCOU'=>['AGBOCOU',''],
    'FANDE'=>['FANDE',''],              'AGUEGUE'=>['AGUEGUE',''],
    'HOUETO'=>['HOUETO','W.'],          'KWAK'=>['KWAK',''],
    'ADEGBOLA'=>['ADEGBOLA',''],        'ALLOGNON'=>['ALLOGNON',''],
    'AYITEVI'=>['AYITEVI',''],          'DOVONON'=>['DOVONON',''],
    'SANNI'=>['SANNI','S.'],            'HOUSSOU'=>['HOUSSOU','B.'],
    'MONTCHO'=>['MONTCHO',''],          'SAGBO'=>['SAGBO','F.'],
    'EGBAKO'=>['EGBAKO',''],            'YATOKPA'=>['YATOKPA',''],
    'AHOUANDJINOU'=>['AHOUANDJINOU',''],
];
$ensId = [];
$insEns = $pdo->prepare("INSERT INTO enseignant (nom, prenom, grade) VALUES (?, ?, '')");
foreach ($enseignants as $k => [$nom, $pre]) { $insEns->execute([$nom, $pre]); $ensId[$k] = (int) $pdo->lastInsertId(); }
echo "  " . count($ensId) . " enseignants insérés\n";

// --- Matières : code => [intitulé, semestre, prof par défaut, [options]] ---
$matieres = [
    // Tronc partagé GE + BIOTECH
    'INFOND'  => ['Informatique Fondamentale',               1, 'DEGBOE',   ['SI','ER','SIL','RIT','IAA','CCQ']],
    'TEEO'    => ['TEEO',                                     1, 'LALEYE',   ['SI','ER','SIL','RIT','IAA','CCQ']],
    'REVMAT'  => ['Révisions Maths',                          1, 'AHOUANSOU',['SI','ER','SIL','RIT','IAA','CCQ']],
    'ANAMAT'  => ['Analyse Mathématique',                     2, 'AHOUANSOU',['SI','ER','SIL','RIT','IAA','CCQ']],
    'STATPRO' => ['Statistiques et Probabilités',             1, 'AGUEGUE',  ['SI','ER','SIL','RIT','IAA','CCQ']],
    'ANG1'    => ['Anglais',                                  1, 'LAURIANO', ['SI','ER','SIL','RIT','IAA','CCQ']],
    // Tronc GE (SI, ER, SIL, RIT)
    'SYSNUM'  => ['Systèmes de Numération',                   1, 'AKPONNA',  ['SI','ER','SIL','RIT']],
    'ATO'     => ['ATO',                                      1, 'DJOHOU',   ['SI','ER','SIL','RIT']],
    'ELN'     => ['Électronique (ELN)',                       1, 'AKPONNA',  ['SI','ER','SIL','RIT']],
    'ALP'     => ['ALP (Algorithmique et Programmation)',     1, 'KWAK',     ['SI','ER','SIL','RIT']],
    'LANGC'   => ['Langage C',                                2, 'KWAK',     ['SI','ER','SIL','RIT']],
    'TPPY'    => ['TP Python',                                2, 'DJOHOU',   ['SI','ER','SIL','RIT']],
    // Électronique / industriel (SI, ER, RIT)
    'ELC'     => ['Électronique (ELC)',                       1, 'HOUETO',   ['SI','ER','RIT']],
    'TPCOMP'  => ['TP Composants',                            1, 'SEFOU',    ['SI','ER','RIT']],
    'TPRMMES' => ['TP RM/MES',                                2, 'SEFOU',    ['SI','ER','RIT']],
    'PHYS'    => ['Physique',                                 2, 'ADEGBOLA', ['SI','ER','RIT']],
    'AUTO'    => ['Automatique',                              2, 'HOUETO',   ['SI','ER','RIT']],
    'ELA'     => ['ELA 01',                                   2, 'HOUETO',   ['SI','ER','RIT']],
    // Industriel pur (SI, ER)
    'MECGEN'  => ['Mécanique Générale',                       2, 'ALLOGNON', ['SI','ER']],
    'TECHSCH' => ['Technologie et Schémas 1',                 2, 'AYITEVI',  ['SI','ER']],
    'ELECBAT' => ['Électricité Bâtiment',                     2, 'DOVONON',  ['SI','ER']],
    'DESSIN'  => ['Dessin Technique',                         2, 'ALLOGNON', ['SI','ER']],
    // Informatique logicielle/réseau (SIL, RIT)
    'PWEB1'   => ['Programmation Web 1',                      2, 'SANNI',    ['SIL','RIT']],
    'BDD1'    => ['Bases de Données et SGBDR',                2, 'MONTCHO',  ['SIL','RIT']],
    'MERISE1' => ['Merise 1',                                 2, 'MONTCHO',  ['SIL','RIT']],
    'ALGO2'   => ['Algorithmique 2',                          2, 'KWAK',     ['SIL','RIT']],
    // SIL uniquement
    'ENVLOG1' => ['Environnement Logiciel 1',                 2, 'HOUSSOU',  ['SIL']],
    'GRAPHES' => ['Théorie des Graphes',                      2, 'AGBOCOU',  ['SIL']],
    'MATFIN'  => ['Mathématiques Fines',                      2, 'AGUEGUE',  ['SIL']],
    'COMPTA'  => ['Comptabilité Générale',                    2, 'EGBAKO',   ['SIL']],
    // RIT uniquement
    'COMMUT1' => ['Commutation 1',                            2, 'ADEGBOLA', ['RIT']],
    'TRANSM1' => ['Transmission 1',                           2, 'ADEGBOLA', ['RIT']],
    // ER uniquement
    'CHIMIE'  => ['Chimie / Thermochimie',                    2, 'SAGBO',    ['ER']],
    'INTROER' => ['Introduction aux Énergies Renouvelables',  2, 'YATOKPA',  ['ER']],
];

// Profs différents selon le groupe (maths) : "MATIERE:OPTION" => prof
$override = [
    'REVMAT:SIL'=>'AGBOCOU','REVMAT:IAA'=>'AGBOCOU','REVMAT:CCQ'=>'AGBOCOU',
    'ANAMAT:SIL'=>'AGBOCOU','ANAMAT:IAA'=>'AGBOCOU','ANAMAT:CCQ'=>'AGBOCOU',
];

echo "== Cours (1 par matière, liens multiples) ==\n";
$insCours = $pdo->prepare(
    "INSERT INTO cours (code, intitule, niveau, semestre, credits, nb_heures, enseignant_id)
     VALUES (?, ?, 'L1', ?, 0, 0, ?)"
);
$insCO = $pdo->prepare("INSERT INTO cours_options (cours_id, options_id) VALUES (?, ?)");
$insCF = $pdo->prepare("INSERT INTO cours_filiere (cours_id, filiere_id) VALUES (?, ?)");

$n = 0; $nCO = 0; $nCF = 0;
foreach ($matieres as $code => [$intitule, $sem, $profDef, $options]) {
    // L'enseignant unique du cours = prof par défaut de la matière.
    $eid = $ensId[$profDef] ?? null;
    $insCours->execute([$code, $intitule, $sem, $eid]);
    $cid = (int) $pdo->lastInsertId();
    $n++;

    $filieresVues = [];
    foreach ($options as $oc) {
        if (!isset($opt[$oc])) { fwrite(STDERR, "option inconnue ignorée: $oc ($code)\n"); continue; }
        $insCO->execute([$cid, $opt[$oc]['id']]); $nCO++;
        $filieresVues[$opt[$oc]['fil']] = true; // dédup filière
    }
    foreach (array_keys($filieresVues) as $fid) {
        $insCF->execute([$cid, $fid]); $nCF++;
    }
}

echo "== Terminé ==\n";
echo "  enseignants: " . count($ensId) . "\n";
echo "  cours: $n\n";
echo "  liens cours-option: $nCO\n";
echo "  liens cours-filière: $nCF\n";
