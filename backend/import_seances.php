<?php
/*
 * Génération des séances L1 sur l'année académique 2024-2025 (dates réelles).
 * Modèle : un emploi du temps hebdomadaire REPRÉSENTATIF par groupe et par semestre,
 * déroulé sur le calendrier réel (dimanches + fériés exclus).
 * Groupes L1 : SI1 (4E4), SIL1 (2E3), RIT1 (avec les autres -> 4E4), BIOTECH1 (3E5).
 * Éditable : ajuste les grilles ci-dessous pour coller à une semaine précise.
 *
 * Séance = [jour(1=Lun..6=Sam), 'HH:MM' début, 'HH:MM' fin, code matière].
 */
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// --- maps id ---
$coursId = [];
foreach ($pdo->query("SELECT code,id FROM cours") as $r) { $coursId[$r['code']] = (int)$r['id']; }
$salleId = [];
foreach ($pdo->query("SELECT nom,id FROM salle") as $r) {
    if (preg_match('/([0-9][A-Z][0-9])/', $r['nom'], $m)) { $salleId[$m[1]] = (int)$r['id']; }
}
$optId = [];
foreach ($pdo->query("SELECT o.code,o.id FROM options o JOIN filiere f ON f.id=o.filiere_id WHERE f.code='GE'") as $r) {
    $optId[$r['code']] = (int)$r['id'];
}

// --- calendrier (plages d'enseignement réelles) ---
$rangesS1 = [['2024-10-14','2024-12-21'], ['2025-01-06','2025-01-25']];
$rangesS2 = [['2025-02-03','2025-05-24']];
$feries   = ['2024-11-01']; // Toussaint (marqué "Férié" dans l'emploi N°2)

// --- grilles hebdo par groupe ---
$M = 'matin';
$groups = [
    'SI1' => ['room'=>'4E4','option'=>'SI', 'S1'=>[
        [1,'07:30','12:00','INFOND'], [1,'13:00','16:00','ANAMAT'],
        [2,'07:30','12:00','ELN'],    [2,'13:00','14:00','STATPRO'], [2,'14:00','15:00','ANG1'],
        [3,'07:30','12:00','TPCOMP'], [3,'13:00','15:00','ELC'],
        [4,'07:30','12:00','TEEO'],   [4,'13:00','15:00','TPCOMP'],
        [5,'07:30','12:00','ATO'],
    ], 'S2'=>[
        [1,'07:30','12:00','PHYS'],   [1,'13:00','15:00','DESSIN'],
        [2,'07:30','12:00','ELN'],    [2,'13:00','15:00','MECGEN'],
        [3,'07:30','12:00','TPRMMES'],[3,'13:00','15:00','AUTO'],
        [4,'07:30','12:00','LANGC'],  [4,'13:00','15:00','TECHSCH'], [4,'15:00','17:00','ELECBAT'],
        [5,'07:30','12:00','ELC'],    [5,'13:00','15:00','ELA'],     [5,'15:00','17:00','TPPY'],
    ]],
    'SIL1' => ['room'=>'2E3','option'=>'SIL', 'S1'=>[
        [1,'07:30','12:00','ELN'],    [1,'13:00','14:00','ATO'],
        [2,'07:30','12:00','ANAMAT'],
        [3,'07:30','12:00','SYSNUM'],
        [4,'07:30','12:00','INFOND'], [4,'13:00','14:00','TEEO'],
        [5,'07:30','12:00','STATPRO'],[5,'14:00','15:00','ANG1'],
    ], 'S2'=>[
        [1,'07:30','12:00','ELN'],    [1,'13:00','15:00','ENVLOG1'],
        [2,'07:30','12:00','LANGC'],  [2,'13:00','15:00','TPPY'],    [2,'15:00','16:00','ALGO2'],
        [3,'07:30','12:00','PWEB1'],  [3,'13:00','15:00','GRAPHES'],
        [4,'07:30','12:00','MATFIN'], [4,'13:00','15:00','MERISE1'],
        [5,'07:30','12:00','COMPTA'], [5,'13:00','15:00','BDD1'],
    ]],
    'RIT1' => ['room'=>'4E4','option'=>'RIT', 'S1'=>[
        [1,'07:30','12:00','INFOND'], [1,'13:00','15:00','ANAMAT'],
        [2,'07:30','12:00','ELN'],    [2,'13:00','14:00','STATPRO'], [2,'14:00','15:00','ANG1'],
        [3,'07:30','12:00','TPCOMP'], [3,'13:00','15:00','ELC'],
        [4,'07:30','12:00','TEEO'],
        [5,'07:30','12:00','ATO'],
    ], 'S2'=>[
        [1,'07:30','12:00','LANGC'],  [1,'13:00','15:00','PWEB1'],
        [2,'07:30','12:00','ELN'],    [2,'13:00','15:00','BDD1'],
        [3,'07:30','12:00','TPRMMES'],[3,'13:00','15:00','MERISE1'],
        [4,'07:30','12:00','ELC'],    [4,'13:00','15:00','AUTO'],
        [5,'07:30','12:00','PHYS'],   [5,'13:00','15:00','COMMUT1'], [5,'15:00','17:00','TRANSM1'],
    ]],
    'BIO1' => ['room'=>'3E5','option'=>null, 'S1'=>[
        [2,'07:30','12:00','REVMAT'],
        [3,'07:30','12:00','ANAMAT'],
        [4,'07:30','12:00','INFOND'], [4,'13:00','14:00','TEEO'],
        [5,'07:30','12:00','STATPRO'],[5,'14:00','15:00','ANG1'],
    ], 'S2'=>[
        [2,'07:30','12:00','ANAMAT'],
        [4,'07:30','12:00','INFOND'], [4,'13:00','14:00','TEEO'],
        [5,'07:30','12:00','STATPRO'],[5,'14:00','15:00','ANG1'],
    ]],
];

// --- nettoyage ---
$pdo->exec("SET FOREIGN_KEY_CHECKS=0");
foreach (['presence','seance_cours','seance'] as $t) { $pdo->exec("TRUNCATE TABLE `$t`"); }
$pdo->exec("SET FOREIGN_KEY_CHECKS=1");
echo "seances/presences vidées.\n";

$ins = $pdo->prepare(
    "INSERT INTO seance (date, heure_debut, heure_fin, type, statut, cours_id, salle_id, option_id)
     VALUES (?, ?, ?, 'CM', 'planifie', ?, ?, ?)"
);

/** dates d'un jour de semaine donné dans une plage, hors fériés */
function datesFor(array $ranges, int $dow, array $feries): array {
    $out = [];
    foreach ($ranges as [$a,$b]) {
        $d = new DateTime($a); $end = new DateTime($b);
        while ($d <= $end) {
            if ((int)$d->format('N') === $dow && !in_array($d->format('Y-m-d'), $feries, true)) {
                $out[] = $d->format('Y-m-d');
            }
            $d->modify('+1 day');
        }
    }
    return $out;
}

$total = 0; $skipped = [];
foreach ($groups as $gname => $g) {
    $sid = $salleId[$g['room']] ?? null;
    $oid = $g['option'] !== null ? ($optId[$g['option']] ?? null) : null;
    if (!$sid) { echo "  !! salle {$g['room']} introuvable, groupe $gname ignoré\n"; continue; }

    foreach (['S1'=>$rangesS1, 'S2'=>$rangesS2] as $sem => $ranges) {
        $n = 0;
        foreach ($g[$sem] as [$dow,$hd,$hf,$mat]) {
            $cid = $coursId[$mat] ?? null;
            if (!$cid) { $skipped[$mat] = true; continue; }
            foreach (datesFor($ranges, $dow, $feries) as $date) {
                $ins->execute([$date, "$date $hd:00", "$date $hf:00", $cid, $sid, $oid]);
                $n++; $total++;
            }
        }
        echo "  $gname / $sem : $n séances (salle {$g['room']})\n";
    }
}

echo "== Terminé ==\n";
echo "  séances totales : $total\n";
if ($skipped) echo "  matières inconnues ignorées : " . implode(',', array_keys($skipped)) . "\n";
