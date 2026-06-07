<?php
// DÉMO Master (cours du soir) : 19h-21h lundi→vendredi + 8h-12h samedi,
// sur 2 semaines à partir de lundi prochain. Salle 4E4, option SI, niveau L4 (Master 1).
// Crée au besoin des cours Master, puis (ré)génère leurs séances du soir.
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// IDs utiles
$salleId = (int) $pdo->query("SELECT id FROM salle WHERE nom LIKE '%4E4'")->fetchColumn();
$optSI   = (int) $pdo->query("SELECT id FROM options WHERE code='SI'")->fetchColumn();
$filGE   = (int) $pdo->query("SELECT id FROM filiere WHERE code='GE'")->fetchColumn();
$ensId   = (int) ($pdo->query("SELECT id FROM enseignant ORDER BY id LIMIT 1")->fetchColumn() ?: 0);

// Cours Master (niveau L4 = Master 1) — créés s'ils n'existent pas
$masterCours = [
    'MAST-SI-SEM'  => 'Séminaire Master (SI)',
    'MAST-SI-PROJ' => 'Projet Master (SI)',
];
$cid = [];
$ins = $pdo->prepare("INSERT INTO cours (code,intitule,niveau,semestre,credits,nb_heures,enseignant_id) VALUES (?,?, 'L4',2,0,0,?)");
$insCF = $pdo->prepare("INSERT IGNORE INTO cours_filiere (cours_id,filiere_id) VALUES (?,?)");
$insCO = $pdo->prepare("INSERT IGNORE INTO cours_options (cours_id,options_id) VALUES (?,?)");
foreach ($masterCours as $code => $lib) {
    $id = $pdo->query("SELECT id FROM cours WHERE code=" . $pdo->quote($code))->fetchColumn();
    if (!$id) { $ins->execute([$code,$lib,$ensId ?: null]); $id = (int)$pdo->lastInsertId(); $insCF->execute([$id,$filGE]); $insCO->execute([$id,$optSI]); }
    $cid[$code] = (int)$id;
}

// Plage : 2 semaines à partir de lundi prochain
$start = new DateTime('next monday');
$end   = (clone $start)->modify('+13 days');

// Purge des séances du soir de ces cours sur la plage (rejouable)
$ids = implode(',', array_values($cid));
$pdo->prepare("DELETE FROM presence WHERE seance_id IN (SELECT id FROM seance WHERE cours_id IN ($ids) AND date BETWEEN ? AND ?)")->execute([$start->format('Y-m-d'),$end->format('Y-m-d')]);
$del = $pdo->prepare("DELETE FROM seance WHERE cours_id IN ($ids) AND date BETWEEN ? AND ?");
$del->execute([$start->format('Y-m-d'),$end->format('Y-m-d')]);

$insS = $pdo->prepare(
    "INSERT INTO seance (date,heure_debut,heure_fin,type,statut,cours_id,salle_id,option_id)
     VALUES (?,?,?,'CM','planifie',?,?,?)"
);

$codes = array_keys($cid); $n = 0; $d = clone $start;
while ($d <= $end) {
    $dow = (int)$d->format('N'); $ds = $d->format('Y-m-d');
    $c = $cid[$codes[($dow - 1) % count($codes)]]; // alterne les 2 cours selon le jour
    if ($dow >= 1 && $dow <= 5) {                    // lun→ven : 19h-21h
        $insS->execute([$ds, "$ds 19:00:00", "$ds 21:00:00", $c, $salleId, $optSI]); $n++;
    } elseif ($dow === 6) {                           // samedi : 8h-12h (2 segments, récré 10h-10h30)
        foreach ([['08:00','10:00'], ['10:30','12:00']] as [$a,$b]) { $insS->execute([$ds, "$ds $a:00", "$ds $b:00", $c, $salleId, $optSI]); $n++; }
    }
    $d->modify('+1 day');
}

echo "Cours Master: " . implode(', ', array_keys($cid)) . "\n";
echo "Séances Master du soir créées (" . $start->format('d/m') . " → " . $end->format('d/m') . ") : $n\n";
