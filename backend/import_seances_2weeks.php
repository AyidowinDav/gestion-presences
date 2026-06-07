<?php
// Séances de DÉMO : 2 semaines à partir de lundi prochain (Lun-Sam).
// Matinée scindée (07:30-10:00 / 10:30-12:00), après-midi 13:00-17:00.
// Rejouable : purge d'abord la plage de dates.
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

$coursId = []; foreach ($pdo->query("SELECT code,id FROM cours") as $r) $coursId[$r['code']] = (int)$r['id'];
$salleId = []; foreach ($pdo->query("SELECT nom,id FROM salle") as $r) if (preg_match('/([0-9][A-Z][0-9])/', $r['nom'], $m)) $salleId[$m[1]] = (int)$r['id'];
$optId   = []; foreach ($pdo->query("SELECT o.code,o.id FROM options o JOIN filiere f ON f.id=o.filiere_id WHERE f.code='GE'") as $r) $optId[$r['code']] = (int)$r['id'];

$start = new DateTime('next monday');           // lundi prochain
$end   = (clone $start)->modify('+13 days');    // 2 semaines (jusqu'au dimanche de la 2e semaine)
$startS = $start->format('Y-m-d'); $endS = $end->format('Y-m-d');

function am(int $d, string $m): array { return [$d,'07:30','12:00',$m]; }

// flux : code => [salle, option|null, grille hebdo]
$streams = [
 'SIA' => ['4E4','SI',  [am(1,'PHYS'),am(2,'ELN'),am(3,'TPRMMES'),am(4,'LANGC'),am(5,'ELC'),am(6,'DESSIN'),
    [1,'13:00','17:00','MECGEN'],[2,'13:00','17:00','TECHSCH'],[3,'13:00','17:00','AUTO'],[4,'13:00','17:00','ELECBAT'],[5,'13:00','17:00','TPPY']]],
 'SIB' => ['2E4','ER',  [am(1,'LANGC'),am(2,'PHYS'),am(3,'MECGEN'),am(4,'ELN'),am(5,'TECHSCH'),am(6,'CHIMIE'),
    [1,'13:00','17:00','AUTO'],[2,'13:00','17:00','ELA'],[3,'13:00','17:00','TPPY'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','ELC']]],
 'SIL' => ['2E3','SIL', [am(1,'ELN'),am(2,'LANGC'),am(3,'PWEB1'),am(4,'MATFIN'),am(5,'COMPTA'),
    [1,'13:00','17:00','ENVLOG1'],[2,'13:00','17:00','TPPY'],[3,'13:00','17:00','GRAPHES'],[4,'13:00','17:00','MERISE1'],[5,'13:00','17:00','BDD1']]],
 'RIT' => ['2E6','RIT', [am(1,'LANGC'),am(2,'ELN'),am(3,'PWEB1'),am(4,'ELC'),am(5,'PHYS'),
    [6,'07:30','10:00','COMMUT1'],[6,'10:30','12:00','TRANSM1'],
    [1,'13:00','17:00','AUTO'],[2,'13:00','17:00','TPPY'],[3,'13:00','17:00','BDD1'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','MERISE1']]],
 'BIO' => ['3E5',null,  [am(2,'ANAMAT'),am(4,'INFOND'),am(5,'STATPRO'),
    [4,'13:00','17:00','TEEO'],[5,'13:00','17:00','ANG1']]],
];

// purge plage
$pdo->prepare("DELETE FROM presence WHERE seance_id IN (SELECT id FROM seance WHERE date BETWEEN ? AND ?)")->execute([$startS,$endS]);
$del = $pdo->prepare("DELETE FROM seance WHERE date BETWEEN ? AND ?"); $del->execute([$startS,$endS]);
echo "Purge $startS -> $endS : {$del->rowCount()} séances\n";

$ins = $pdo->prepare(
    "INSERT INTO seance (date, heure_debut, heure_fin, type, statut, cours_id, salle_id, option_id)
     VALUES (?, ?, ?, 'CM', 'planifie', ?, ?, ?)"
);

$total = 0;
$d = clone $start;
while ($d <= $end) {
    $dow = (int)$d->format('N'); $ds = $d->format('Y-m-d');
    if ($dow <= 6) { // Lun-Sam
        foreach ($streams as [$room,$opt,$grid]) {
            $sid = $salleId[$room] ?? null; if (!$sid) continue;
            $oid = $opt !== null ? ($optId[$opt] ?? null) : null;
            foreach ($grid as [$sd,$hd,$hf,$mat]) {
                if ($sd !== $dow) continue;
                $cid = $coursId[$mat] ?? null; if (!$cid) continue;
                if ($hd === '07:30' && $hf === '12:00') $segs = [['07:30','10:00'],['10:30','12:00']];
                elseif ($hd >= '13:00')                 $segs = [['13:00','15:00'],['15:30','17:00']];
                else                                    $segs = [[$hd,$hf]];
                foreach ($segs as [$a,$b]) { $ins->execute([$ds, "$ds $a:00", "$ds $b:00", $cid, $sid, $oid]); $total++; }
            }
        }
    }
    $d->modify('+1 day');
}

echo "Séances créées du $startS au $endS : $total\n";
