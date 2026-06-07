<?php
// Séances de DÉMO pour aujourd'hui (pour tester l'app en live).
// N'affecte pas les autres dates. Rejouable : purge d'abord les séances du jour.
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

$coursId = []; foreach ($pdo->query("SELECT code,id FROM cours") as $r) $coursId[$r['code']] = (int)$r['id'];
$salleId = []; foreach ($pdo->query("SELECT nom,id FROM salle") as $r) if (preg_match('/([0-9][A-Z][0-9])/', $r['nom'], $m)) $salleId[$m[1]] = (int)$r['id'];
$optId   = []; foreach ($pdo->query("SELECT o.code,o.id FROM options o JOIN filiere f ON f.id=o.filiere_id WHERE f.code='GE'") as $r) $optId[$r['code']] = (int)$r['id'];

$today = (new DateTime())->format('Y-m-d');

// purge des séances du jour (idempotent)
$pdo->prepare("DELETE FROM presence WHERE seance_id IN (SELECT id FROM seance WHERE date=?)")->execute([$today]);
$del = $pdo->prepare("DELETE FROM seance WHERE date=?"); $del->execute([$today]);
echo "Séances du $today purgées: {$del->rowCount()}\n";

// [salle, option|null, matière matin, matière après-midi]
$plan = [
    ['4E4', 'SI',  'PHYS',   'MECGEN'],   // SI1-A
    ['2E4', 'ER',  'ELN',    'ELC'],      // SI1-B + ER1
    ['2E3', 'SIL', 'PWEB1',  'MERISE1'],  // SIL1
    ['2E6', 'RIT', 'ELN',    'TPRMMES'],  // RIT1
    ['3E5', null,  'INFOND', 'TEEO'],     // BIOTECH1
];

$ins = $pdo->prepare(
    "INSERT INTO seance (date, heure_debut, heure_fin, type, statut, cours_id, salle_id, option_id)
     VALUES (?, ?, ?, 'CM', 'planifie', ?, ?, ?)"
);

$n = 0;
foreach ($plan as [$room, $opt, $matAM, $matPM]) {
    $sid = $salleId[$room] ?? null; if (!$sid) { echo "  salle $room introuvable\n"; continue; }
    $oid = $opt !== null ? ($optId[$opt] ?? null) : null;

    // matin : 2 segments (récré 10h-10h30)
    $cid = $coursId[$matAM] ?? null;
    if ($cid) foreach ([['07:30','10:00'], ['10:30','12:00']] as [$a,$b]) { $ins->execute([$today, "$today $a:00", "$today $b:00", $cid, $sid, $oid]); $n++; }
    // après-midi : 2 segments (récré 15h-15h30)
    $cid = $coursId[$matPM] ?? null;
    if ($cid) foreach ([['13:00','15:00'], ['15:30','17:00']] as [$a,$b]) { $ins->execute([$today, "$today $a:00", "$today $b:00", $cid, $sid, $oid]); $n++; }
}

echo "Séances créées pour $today : $n\n";
