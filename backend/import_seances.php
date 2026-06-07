<?php
/*
 * Séances L1 — fidèles aux emplois du temps N°1 à N°13 (GBEGAMEY 2024-2025),
 * par PÉRIODE RÉELLE et dates réelles. Périodes non chevauchantes => aucun doublon.
 *
 * Flux et salles :
 *   SIA : SI1-A (et SI1-ER1 combiné N°1-3)  -> 4E4, option SI
 *   SIB : SI1-B + ER1 (à partir du 18 nov)  -> 2E4, option ER
 *   SIL : SIL1                               -> 2E3, option SIL
 *   RIT : emploi du temps COMPLET de RIT1 (y compris cours avec les autres) -> 2E6, option RIT
 *   BIO : BIOTECH1                           -> 3E5, sans option (IAA+CCQ)
 * Ignoré : TPE, RECREATION, Férié, Fini, REVISIONS NOUVEAUX, TPE PROJET, SG1.
 *
 * Matinée = 2 blocs (07:30-10:00 et 10:30-12:00, récré 10h-10h30). Après-midi = 13:00-17:00.
 * Session = [jour(1=Lun..6=Sam), 'HH:MM' début, 'HH:MM' fin, code matière].
 */
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// maps
$coursId = []; foreach ($pdo->query("SELECT code,id FROM cours") as $r) $coursId[$r['code']] = (int)$r['id'];
$salleId = []; foreach ($pdo->query("SELECT nom,id FROM salle") as $r) if (preg_match('/([0-9][A-Z][0-9])/', $r['nom'], $m)) $salleId[$m[1]] = (int)$r['id'];
$optId   = []; foreach ($pdo->query("SELECT o.code,o.id FROM options o JOIN filiere f ON f.id=o.filiere_id WHERE f.code='GE'") as $r) $optId[$r['code']] = (int)$r['id'];

$feries = ['2024-11-01']; // Toussaint

$streams = [
    'SIA' => ['4E4','SI'], 'SIB' => ['2E4','ER'], 'SIL' => ['2E3','SIL'],
    'RIT' => ['2E6','RIT'], 'BIO' => ['3E5', null],
];

// helper matinée
function am(int $d, string $m): array { return [$d,'07:30','12:00',$m]; }

$grids = [
 // ---- SI1-A (et combiné N°1-3) ----
 'SIA1'=>[am(1,'INFOND'),am(2,'SYSNUM'),am(3,'INFOND'),am(4,'TEEO'),am(5,'REVMAT'),
          [1,'13:00','16:00','REVMAT'],[2,'14:00','15:00','ANG1'],[3,'13:00','16:00','TPCOMP'],[4,'13:00','15:00','ATO']],
 'SIA2'=>[am(1,'INFOND'),am(2,'ELN'),am(3,'INFOND'),am(4,'TEEO'),
          [1,'13:00','15:00','ANAMAT'],[2,'14:00','15:00','ANG1'],[3,'13:00','14:00','ELC'],[4,'13:00','15:00','TPCOMP']],
 'SIA3'=>[am(1,'INFOND'),am(2,'ELN'),am(3,'INFOND'),am(4,'TEEO'),am(5,'ATO'),
          [1,'13:00','15:00','ANAMAT'],[2,'13:00','14:00','STATPRO'],[3,'13:00','15:00','ELC'],[4,'13:00','15:00','TPCOMP'],[5,'13:00','14:00','ANG1']],
 'SIA4'=>[am(1,'ALP'),am(2,'STATPRO'),am(3,'TPCOMP'),am(4,'TEEO'),am(5,'ATO'),
          [1,'14:00','15:00','ANG1'],[4,'13:00','14:00','INFOND'],[5,'13:00','14:00','ANAMAT']],
 'SIA5'=>[am(1,'ANAMAT'),am(2,'ELN'),am(3,'TPCOMP'),am(4,'ALP'),am(5,'ANG1'),
          [2,'13:00','14:00','STATPRO'],[3,'14:00','15:00','ELC'],[4,'13:00','14:00','INFOND']],
 'SIA6'=>[am(1,'ALP'),am(2,'STATPRO'),am(3,'TPCOMP'),am(4,'TEEO'),am(5,'ATO'),
          [1,'14:00','15:00','ANG1'],[4,'13:00','14:00','INFOND'],[5,'13:00','14:00','ANAMAT']],
 'SIA8'=>[am(2,'ELN'),am(3,'TPCOMP'),am(4,'ALP'),am(5,'ELC'),
          [2,'13:00','14:00','STATPRO'],[4,'13:00','14:00','INFOND']],
 'SIA9'=>[am(1,'PHYS'),am(2,'ELN'),am(3,'TPRMMES'),am(4,'LANGC'),am(5,'ELC'),
          [1,'13:00','14:00','MECGEN'],[2,'13:00','14:00','PHYS'],[3,'13:00','14:00','TECHSCH'],[4,'13:00','14:00','ELECBAT']],
 'SIA10'=>[am(1,'TPPY'),am(2,'ELN'),am(3,'TPRMMES'),am(4,'LANGC'),am(5,'ELC'),
          [1,'13:00','14:00','MECGEN'],[3,'13:00','14:00','TECHSCH'],[4,'13:00','14:00','ELECBAT']],
 'SIA10b'=>[am(1,'TPPY'),am(2,'ELN'),am(3,'TPRMMES'),am(4,'LANGC'),am(5,'ELC'),
          [1,'13:00','14:00','MECGEN'],[2,'13:00','14:00','AUTO'],[3,'13:00','14:00','TECHSCH'],[4,'13:00','14:00','ELECBAT']],
 'SIA11'=>[am(1,'ELN'),am(2,'ELN'),am(3,'TPRMMES'),am(4,'LANGC'),am(6,'ELA'),
          [1,'13:00','14:00','MECGEN'],[2,'13:00','14:00','AUTO'],[3,'13:00','14:00','TECHSCH'],[4,'13:00','14:00','TPPY']],
 'SIA12'=>[am(1,'ELA'),am(2,'LANGC'),am(3,'TPRMMES'),am(4,'ELN'),
          [1,'13:00','15:00','DESSIN'],[3,'13:00','14:00','AUTO'],[4,'13:00','14:00','TPPY']],
 'SIA13'=>[am(1,'ELA'),am(3,'TPRMMES'),
          [1,'13:00','15:00','DESSIN'],[3,'13:00','14:00','AUTO'],[5,'13:00','14:00','ELA']],

 // ---- SI1-B + ER1 (option ER) ----
 'SIB4'=>[am(2,'ELN'),am(3,'INFOND'),
          [1,'13:00','14:00','ANAMAT'],[2,'13:00','14:00','STATPRO'],[3,'14:00','15:00','ELC'],[4,'13:00','14:00','TPCOMP'],[5,'13:00','14:00','ANG1']],
 'SIB5'=>[am(1,'ALP'),am(2,'STATPRO'),am(3,'INFOND'),am(4,'TEEO'),am(5,'ATO'),
          [1,'13:00','14:00','ANAMAT'],[3,'13:00','14:00','ELC']],
 'SIB6'=>[am(1,'TEEO'),am(2,'ELN'),am(3,'INFOND'),am(4,'ALP'),
          [1,'13:00','14:00','ANAMAT'],[3,'13:00','14:00','ELC'],[4,'13:00','14:00','TPCOMP']],
 'SIB7'=>[am(1,'ALP'),am(2,'STATPRO'),am(3,'INFOND'),am(4,'TEEO'),am(5,'ATO'),
          [1,'13:00','14:00','ANAMAT'],[3,'13:00','14:00','ELC'],[4,'13:00','14:00','TPCOMP']],
 'SIB8'=>[am(1,'ALP'),am(2,'STATPRO'),am(3,'INFOND'),am(5,'ELN'),
          [2,'13:00','14:00','ELN'],[4,'13:00','14:00','ELC']],
 'SIB9'=>[am(1,'LANGC'),am(2,'PHYS'),am(3,'MECGEN'),am(4,'ELN'),am(5,'TECHSCH'),
          [2,'13:00','14:00','ELECBAT'],[3,'13:00','14:00','PHYS'],[4,'13:00','14:00','TPRMMES'],[5,'13:00','14:00','ELC']],
 'SIB10'=>[am(1,'LANGC'),am(3,'MECGEN'),am(4,'ELN'),am(5,'TECHSCH'),
          [1,'13:00','14:00','TPPY'],[3,'13:00','14:00','ELECBAT'],[4,'13:00','14:00','TPRMMES']],
 'SIB10b'=>[am(1,'LANGC'),am(2,'TECHSCH'),am(3,'MECGEN'),am(4,'ELN'),am(5,'ELC'),
          [1,'13:00','14:00','TPPY'],[3,'13:00','14:00','ELECBAT'],[4,'13:00','14:00','TPRMMES'],[5,'13:00','14:00','AUTO']],
 'SIB11'=>[am(1,'LANGC'),am(2,'TECHSCH'),am(3,'MECGEN'),am(4,'ELN'),am(5,'ELA'),am(6,'CHIMIE'),
          [1,'13:00','14:00','ELN'],[3,'13:00','14:00','TPPY'],[4,'13:00','14:00','TPRMMES'],[5,'13:00','14:00','AUTO']],
 'SIB12'=>[am(1,'TPPY'),am(2,'ELN'),am(3,'DESSIN'),am(4,'LANGC'),am(5,'ELA'),am(6,'INTROER'),
          [1,'13:00','14:00','AUTO'],[2,'13:00','14:00','ELA'],[4,'13:00','14:00','TPRMMES']],
 'SIB13'=>[am(3,'DESSIN'),am(5,'ELA'),
          [1,'13:00','14:00','AUTO'],[2,'13:00','14:00','ELA'],[4,'13:00','14:00','TPRMMES']],

 // ---- SIL1 ----
 'SIL1'=>[am(1,'SYSNUM'),am(2,'REVMAT'),am(3,'REVMAT'),am(4,'INFOND'),am(5,'ATO'),
          [4,'13:00','14:00','TEEO'],[5,'13:00','14:00','ANG1']],
 'SIL2'=>[am(1,'ELN'),am(2,'REVMAT'),am(3,'REVMAT'),am(4,'INFOND'),
          [4,'13:00','14:00','TEEO']],
 'SIL3'=>[am(1,'ELN'),am(2,'ANAMAT'),am(4,'INFOND'),am(5,'STATPRO'),
          [2,'14:00','15:00','ANG1'],[4,'13:00','14:00','TEEO']],
 'SIL4'=>[am(1,'ELN'),am(2,'ALP'),am(3,'ANAMAT'),am(4,'INFOND'),am(5,'STATPRO'),
          [2,'14:00','15:00','ANG1'],[3,'13:00','14:00','COMPTA'],[4,'13:00','14:00','TEEO']],
 'SIL5'=>[am(1,'ELN'),am(2,'ALP'),am(3,'COMPTA'),am(4,'INFOND'),am(5,'STATPRO'),
          [3,'13:00','14:00','ANAMAT']],
 'SIL6'=>[am(1,'ELN'),am(2,'LANGC'),am(3,'PWEB1'),am(5,'MATFIN'),
          [1,'13:00','14:00','ENVLOG1'],[2,'13:00','14:00','TPPY'],[3,'13:00','14:00','GRAPHES'],[4,'13:00','14:00','ELN']],
 'SIL7'=>[am(2,'LANGC'),am(3,'PWEB1'),am(5,'MATFIN'),
          [1,'13:00','14:00','ENVLOG1'],[2,'13:00','14:00','TPPY'],[3,'13:00','14:00','GRAPHES']],
 'SIL7b'=>[am(2,'LANGC'),am(3,'PWEB1'),am(5,'MATFIN'),
          [1,'13:00','14:00','ENVLOG1'],[2,'13:00','14:00','TPPY'],[3,'13:00','14:00','BDD1']],
 'SIL9'=>[am(1,'LANGC'),am(3,'PWEB1'),
          [3,'13:00','14:00','MERISE1']],
 'SIL10'=>[am(1,'LANGC'),am(2,'LANGC'),am(3,'PWEB1'),am(4,'LANGC'),
          [3,'13:00','14:00','MERISE1'],[5,'13:00','14:00','MERISE1']],

 // ---- BIOTECH1 ----
 'BIO1'=>[am(2,'REVMAT'),am(3,'REVMAT'),am(4,'INFOND'),
          [4,'13:00','14:00','TEEO'],[5,'14:00','15:00','ANG1']],
 'BIO2'=>[am(2,'ANAMAT'),am(4,'INFOND'),am(5,'STATPRO'),
          [2,'14:00','15:00','ANG1'],[4,'13:00','14:00','TEEO']],

 // ---- RIT1 : emploi du temps COMPLET (cours suivis avec les autres inclus) ----
 'RIT1'=>[am(1,'SYSNUM'),am(3,'INFOND'),am(4,'TEEO'),am(5,'REVMAT'),
          [1,'13:00','17:00','REVMAT'],[2,'13:00','17:00','ANG1'],[4,'13:00','17:00','TPCOMP']],
 'RIT2'=>[am(1,'ELN'),am(3,'INFOND'),am(4,'TEEO'),
          [1,'13:00','17:00','ANAMAT'],[2,'13:00','17:00','ANG1'],[3,'13:00','17:00','ELC'],[4,'13:00','17:00','TPCOMP']],
 'RIT3'=>[am(1,'ELN'),am(3,'INFOND'),am(4,'TEEO'),am(5,'STATPRO'),
          [1,'13:00','17:00','ANAMAT'],[2,'13:00','17:00','ANG1'],[3,'13:00','17:00','ELC'],[4,'13:00','17:00','TPCOMP']],
 'RIT4'=>[am(1,'ELN'),am(2,'ALP'),am(3,'INFOND'),am(4,'TEEO'),am(5,'STATPRO'),
          [1,'13:00','17:00','ANAMAT'],[2,'13:00','17:00','ANG1'],[3,'13:00','17:00','ELC'],[4,'13:00','17:00','TPCOMP']],
 'RIT5'=>[am(1,'ELN'),am(2,'ALP'),am(3,'INFOND'),am(5,'STATPRO'),
          [3,'13:00','17:00','ELC'],[4,'13:00','17:00','TPCOMP']],
 'RIT6'=>[am(1,'PHYS'),am(2,'LANGC'),am(3,'PWEB1'),am(4,'ELN'),
          [2,'13:00','17:00','TPPY'],[3,'13:00','17:00','PHYS'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','ELC']],
 'RIT7'=>[am(2,'LANGC'),am(3,'PWEB1'),am(4,'ELN'),
          [2,'13:00','17:00','TPPY'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','ELC']],
 'RIT7b'=>[am(2,'LANGC'),am(3,'PWEB1'),am(4,'ELN'),am(5,'ELC'),[6,'07:30','10:00','COMMUT1'],[6,'10:30','12:00','TRANSM1'],
          [2,'13:00','17:00','TPPY'],[3,'13:00','17:00','BDD1'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','AUTO']],
 'RIT8'=>[am(2,'LANGC'),am(3,'PWEB1'),am(4,'ELN'),am(5,'ELA'),[6,'07:30','10:00','COMMUT1'],[6,'10:30','12:00','TRANSM1'],
          [1,'13:00','17:00','ELN'],[2,'13:00','17:00','TPPY'],[3,'13:00','17:00','BDD1'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','AUTO']],
 'RIT9'=>[am(1,'LANGC'),am(2,'ELN'),am(3,'PWEB1'),am(5,'ELA'),[6,'07:30','10:00','COMMUT1'],[6,'10:30','12:00','TRANSM1'],
          [1,'13:00','17:00','AUTO'],[2,'13:00','17:00','ELA'],[3,'13:00','17:00','MERISE1'],[4,'13:00','17:00','TPRMMES']],
 'RIT10'=>[am(1,'LANGC'),am(2,'LANGC'),am(3,'PWEB1'),am(4,'LANGC'),am(5,'ELA'),[6,'07:30','10:00','COMMUT1'],[6,'10:30','12:00','TRANSM1'],
          [1,'13:00','17:00','AUTO'],[2,'13:00','17:00','ELA'],[3,'13:00','17:00','MERISE1'],[4,'13:00','17:00','TPRMMES'],[5,'13:00','17:00','MERISE1']],
];

// périodes : [stream, début, fin, gridKey]  (dates réelles, non chevauchantes)
$periods = [
 ['SIA','2024-10-14','2024-10-26','SIA1'], ['SIA','2024-10-28','2024-11-02','SIA2'], ['SIA','2024-11-04','2024-11-16','SIA3'],
 ['SIA','2024-11-18','2024-11-23','SIA4'], ['SIA','2024-11-25','2024-11-30','SIA5'], ['SIA','2024-12-02','2024-12-07','SIA6'],
 ['SIA','2024-12-09','2024-12-14','SIA6'], ['SIA','2025-01-06','2025-01-25','SIA8'], ['SIA','2025-02-03','2025-02-22','SIA9'],
 ['SIA','2025-03-03','2025-03-08','SIA10'],['SIA','2025-03-10','2025-03-22','SIA10b'],['SIA','2025-03-24','2025-04-12','SIA11'],
 ['SIA','2025-04-28','2025-05-10','SIA12'],['SIA','2025-05-12','2025-05-24','SIA13'],

 ['SIB','2024-11-18','2024-11-23','SIB4'], ['SIB','2024-11-25','2024-11-30','SIB5'], ['SIB','2024-12-02','2024-12-07','SIB6'],
 ['SIB','2024-12-09','2024-12-14','SIB7'], ['SIB','2025-01-06','2025-01-25','SIB8'], ['SIB','2025-02-03','2025-02-22','SIB9'],
 ['SIB','2025-03-03','2025-03-08','SIB10'],['SIB','2025-03-10','2025-03-22','SIB10b'],['SIB','2025-03-24','2025-04-12','SIB11'],
 ['SIB','2025-04-28','2025-05-10','SIB12'],['SIB','2025-05-12','2025-05-24','SIB13'],

 ['SIL','2024-10-14','2024-10-26','SIL1'], ['SIL','2024-10-28','2024-11-02','SIL2'], ['SIL','2024-11-04','2024-11-16','SIL3'],
 ['SIL','2024-11-18','2024-12-21','SIL4'], ['SIL','2025-01-06','2025-01-25','SIL5'], ['SIL','2025-02-03','2025-02-22','SIL6'],
 ['SIL','2025-03-03','2025-03-08','SIL7'], ['SIL','2025-03-10','2025-03-22','SIL7b'],['SIL','2025-03-24','2025-04-12','SIL7b'],
 ['SIL','2025-04-28','2025-05-10','SIL9'], ['SIL','2025-05-12','2025-05-24','SIL10'],

 ['BIO','2024-10-14','2024-10-26','BIO1'], ['BIO','2024-10-28','2024-11-16','BIO2'],

 ['RIT','2024-10-14','2024-10-26','RIT1'], ['RIT','2024-10-28','2024-11-02','RIT2'], ['RIT','2024-11-04','2024-11-16','RIT3'],
 ['RIT','2024-11-18','2024-12-21','RIT4'], ['RIT','2025-01-06','2025-01-25','RIT5'], ['RIT','2025-02-03','2025-02-22','RIT6'],
 ['RIT','2025-03-03','2025-03-08','RIT7'], ['RIT','2025-03-10','2025-03-22','RIT7b'],['RIT','2025-03-24','2025-04-12','RIT8'],
 ['RIT','2025-04-28','2025-05-10','RIT9'], ['RIT','2025-05-12','2025-05-24','RIT10'],
];

// nettoyage
$pdo->exec("SET FOREIGN_KEY_CHECKS=0");
foreach (['presence','seance_cours','seance'] as $t) $pdo->exec("TRUNCATE TABLE `$t`");
$pdo->exec("SET FOREIGN_KEY_CHECKS=1");
echo "seances/presences vidées.\n";

$ins = $pdo->prepare(
    "INSERT INTO seance (date, heure_debut, heure_fin, type, statut, cours_id, salle_id, option_id)
     VALUES (?, ?, ?, 'CM', 'planifie', ?, ?, ?)"
);

$total = 0; $perStream = []; $missMat = []; $missSalle = [];
foreach ($periods as [$stream,$start,$end,$gk]) {
    [$room,$opt] = $streams[$stream];
    $sid = $salleId[$room] ?? null; if (!$sid) { $missSalle[$room]=true; continue; }
    $oid = $opt !== null ? ($optId[$opt] ?? null) : null;
    $sessions = $grids[$gk] ?? [];

    $d = new DateTime($start); $dEnd = new DateTime($end);
    while ($d <= $dEnd) {
        $dow = (int)$d->format('N'); $ds = $d->format('Y-m-d');
        if ($dow <= 6 && !in_array($ds, $feries, true)) {
            foreach ($sessions as [$sd,$hd,$hf,$mat]) {
                if ($sd !== $dow) continue;
                $cid = $coursId[$mat] ?? null; if (!$cid) { $missMat[$mat]=true; continue; }
                // Découpage en segments réels (récréations 10h-10h30 et pause 12h-13h)
                if ($hd === '07:30' && $hf === '12:00') {
                    $segs = [['07:30','10:00'], ['10:30','12:00']];  // matinée : 2 segments (récré 10h-10h30)
                } elseif ($hd >= '13:00') {
                    $segs = [['13:00','15:00'], ['15:30','17:00']];  // après-midi : 2 segments (récré 15h-15h30)
                } else {
                    $segs = [[$hd,$hf]];                             // cours courts (ex. samedi RIT)
                }
                foreach ($segs as [$a,$b]) {
                    $ins->execute([$ds, "$ds $a:00", "$ds $b:00", $cid, $sid, $oid]);
                    $total++; $perStream[$stream] = ($perStream[$stream] ?? 0) + 1;
                }
            }
        }
        $d->modify('+1 day');
    }
}

echo "== Terminé ==\n";
foreach ($perStream as $s=>$n) echo "  $s : $n séances\n";
echo "  TOTAL : $total\n";
if ($missMat)   echo "  matières inconnues : ".implode(',',array_keys($missMat))."\n";
if ($missSalle) echo "  salles introuvables : ".implode(',',array_keys($missSalle))."\n";
