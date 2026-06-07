<?php
/*
 * Recrée tout l'emploi du temps du 18/05 au 20/06/2026 pour TOUS les niveaux (L1→M2).
 * - Chaque OPTION a sa propre grille (même quand des cours sont "faits ensemble").
 * - Crée au besoin les cours L2 (fidèles au GE2) + L3/M1/M2 (génériques).
 * - Supprime TOUTES les séances + présences avant de régénérer.
 * - Matin 07:30-12:00 et après-midi 13:00-17:00 scindés par la récré (segments).
 *   Master (L4/L5) : cours du soir 19:00-21:00 (lun-ven) + samedi 08:00-12:00.
 */
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$optId = []; foreach ($pdo->query("SELECT code,id,filiere_id FROM options") as $r) $optId[$r['code']] = ['id'=>(int)$r['id'],'fil'=>(int)$r['filiere_id']];
$salleId = []; foreach ($pdo->query("SELECT nom,id FROM salle") as $r) if (preg_match('/([0-9][A-Z][0-9])/',$r['nom'],$m)) $salleId[$m[1]]=(int)$r['id'];

// ---- upsert enseignant (clé = nom) — closure PAR RÉFÉRENCE ----
$ensCache = [];
foreach ($pdo->query("SELECT id,nom FROM enseignant") as $r) $ensCache[mb_strtoupper($r['nom'])] = (int)$r['id'];
$insEns = $pdo->prepare("INSERT INTO enseignant (nom,prenom,grade) VALUES (?,?,'')");
$T = function(string $nom,string $prenom='') use (&$ensCache,$pdo,$insEns):int{
  $k=mb_strtoupper($nom); if(isset($ensCache[$k]))return $ensCache[$k];
  $insEns->execute([$nom,$prenom]); return $ensCache[$k]=(int)$pdo->lastInsertId();
};

// ---- upsert cours (code unique) + liens filière/option — closure PAR RÉFÉRENCE ----
$insCours = $pdo->prepare("INSERT INTO cours (code,intitule,niveau,semestre,credits,nb_heures,enseignant_id) VALUES (?,?,?,?,0,0,?)");
$insCF = $pdo->prepare("INSERT IGNORE INTO cours_filiere (cours_id,filiere_id) VALUES (?,?)");
$insCO = $pdo->prepare("INSERT IGNORE INTO cours_options (cours_id,options_id) VALUES (?,?)");
$coursCache=[]; foreach($pdo->query("SELECT code,id FROM cours") as $r)$coursCache[$r['code']]=(int)$r['id'];
$C = function(string $code,string $int,string $niv,int $eid,array $opts) use (&$coursCache,$pdo,$insCours,$insCF,$insCO,$optId):int{
  if(isset($coursCache[$code]))return $coursCache[$code];
  $insCours->execute([$code,$int,$niv,2,$eid]); $cid=(int)$pdo->lastInsertId(); $coursCache[$code]=$cid;
  $fils=[]; foreach($opts as $oc){ if(!isset($optId[$oc]))continue; $insCO->execute([$cid,$optId[$oc]['id']]); $fils[$optId[$oc]['fil']]=true; }
  foreach(array_keys($fils) as $f)$insCF->execute([$cid,$f]);
  return $cid;
};

// ================= COURS L2 (depuis le GE2) =================

$L2 = [
 // code, intitulé, prof, options
 ['ACC',     'Accès Réseaux (ACC)',            $T('LAFITTE'),    ['SI','ER','RIT']],
 ['TPRMMES2','TP RM/MES',                       $T('SEFOU'),      ['SI','ER','RIT']],
 ['CONSTDES','Construction et Dessin',          $T('AGANI'),      ['SI','ER']],
 ['ELA2',    'ELA 04',                          $T('HOUETO'),     ['SI','ER','RIT']],
 ['ELN04',   'Électronique 04',                 $T('AKPONNA'),    ['SI','ER','RIT']],
 ['CPP',     'C++',                             $T('AKPONNA'),    ['SI','ER','RIT','SIL']],
 ['TEEO2',   'TEEO',                            $T('LALEYE'),     ['SI','ER','RIT','SIL']],
 ['ALGLIN',  'Algèbre Linéaire',                $T('AHOUANSOU'),  ['SI','ER','RIT','SIL']],
 ['ANG2',    'Anglais',                         $T('LAURIANO'),   ['SI','ER','RIT','SIL']],
 ['AUTOIND', 'Automatisme Industriel',          $T('KOUAMINA'),   ['SI','ER']],
 ['TPWORDP', 'TP WordPress',                    $T('SANNI','S.'), ['RIT','SIL']],
 ['TPPWEB2', 'TP Programmation Web 2',          $T('SANNI','S.'), ['RIT','SIL']],
 ['MERISE2', 'Merise 2 / SGBD-SQL',             $T('OLOUBO'),     ['SIL']],
 ['ENVLOG2', 'Environnement Logiciel 2',        $T('HOUSSOU','B.'),['SIL']],
 ['GRAPH',   'Graphisme',                       $T('TOSSOU','A.'),['SIL']],
 ['VBNET',   'VB.NET',                          $T('GNAHOUI'),    ['RIT','SIL']],
 ['TRANSCOM','Transmission / Commutation',      $T('AGOSSOU','F.'),['RIT']],
 ['RO',      'Recherche Opérationnelle',        $T('AGBOCOU'),    ['SIL']],
 ['AMSM',    'AMSM',                            $T('AKPAOKA'),    ['SI','RIT','SIL']],
 ['AMSI',    'AMSI',                            $T('VODOUNON'),   ['SI','RIT','SIL']],
 ['TIR',     'TIR',                             $T('HONFOGA','Dr'),['SI','RIT','SIL']],
 ['PMOBILE', 'Programmation Mobile',            $T('OGUNDE'),     ['RIT','SIL']],
 ['JAVA',    'Java',                            $T('OUSMANE','B.'),['RIT','SIL']],
 ['UML',     'UML',                             $T('OLOUBO'),     ['RIT','SIL']],
 ['RXMOB',   'Réseaux Mobiles',                 $T('AGOSSOU','F.'),['RIT']],
 ['ENSOL',   'Énergie Solaire Thermique',       $T('SAIZONOU'),   ['ER']],
 ['ENEOL',   'Énergie Éolienne',                $T('SAIZONOU'),   ['ER']],
 ['CHIM2',   'Chimie / Thermochimie',           $T('SAGBO','F.'), ['ER']],
 ['INTROER2','Introduction aux E.R.',           $T('YATOKPA'),    ['ER']],
 ['TPMICRO', 'TP Microcontrôleurs',             $T('HOUETO'),     ['SI']],
 ['TPMICSIM','TP MIC & SIM',                    $T('HOUETO'),     ['SI','ER']],
 ['METHRECH','Méthodologie de Recherche',       $T('DEGBOE','Dr'),['SI','RIT','SIL']],
 ['TECHSCH2','Technologie et Schémas 2',        $T('HOUNZANDJI'), ['SI','ER']],
 ['ELP',     'ELP / ELT',                       $T('LAFITTE'),    ['SI','ER']],
];
foreach($L2 as $c)$C($c[0],$c[1],'L2',$c[2],$c[3]);

// ================= COURS L3 / M1 / M2 (génériques) =================
$pool = ['AKPONNA','SEFOU','HOUETO','LALEYE','AHOUANSOU','SANNI','OLOUBO','AGOSSOU','OGUNDE','SAIZONOU','VODOUNON','AKPAOKA','HONFOGA','DEGBOE'];
$mk = function(string $niv,string $opt,int $n,string $pref) use($C,$T,$pool){
  $codes=[]; for($i=1;$i<=$n;$i++){ $code=$opt.$niv.'-'.$i; $tn=$pool[($i+strlen($opt))%count($pool)];
    $C($code, "$pref $opt $i", $niv, $T($tn), [$opt]); $codes[]=$code; } return $codes;
};

// ================= GROUPES (niveau|option => [salle, sessions[day,slot,code], evening?]) =================
$groups=[];
// ---- L1 (réutilise les cours L1 existants) ----
$groups['L1|SI']=['4E4',[[1,'am','PHYS'],[1,'pm','MECGEN'],[2,'am','ELN'],[2,'pm','TECHSCH'],[3,'am','TPRMMES'],[3,'pm','AUTO'],[4,'am','LANGC'],[4,'pm','ELECBAT'],[5,'am','ELC'],[5,'pm','TPPY'],[6,'am','DESSIN']]];
$groups['L1|ER']=['2E4',[[1,'am','LANGC'],[1,'pm','AUTO'],[2,'am','PHYS'],[2,'pm','ELA'],[3,'am','MECGEN'],[3,'pm','TPPY'],[4,'am','ELN'],[4,'pm','TPRMMES'],[5,'am','TECHSCH'],[5,'pm','ELC'],[6,'am','CHIMIE']]];
$groups['L1|SIL']=['2E3',[[1,'am','ELN'],[1,'pm','ENVLOG1'],[2,'am','LANGC'],[2,'pm','TPPY'],[3,'am','PWEB1'],[3,'pm','GRAPHES'],[4,'am','MATFIN'],[4,'pm','MERISE1'],[5,'am','COMPTA'],[5,'pm','BDD1']]];
$groups['L1|RIT']=['2E6',[[1,'am','LANGC'],[1,'pm','AUTO'],[2,'am','ELN'],[2,'pm','TPPY'],[3,'am','PWEB1'],[3,'pm','BDD1'],[4,'am','ELC'],[4,'pm','TPRMMES'],[5,'am','PHYS'],[5,'pm','MERISE1']]];
// ---- L2 (GE2) ----
$groups['L2|SI']=['4E5',[[1,'am','ACC'],[1,'pm','ELN04'],[2,'am','TPRMMES2'],[2,'pm','CPP'],[3,'am','CONSTDES'],[3,'pm','AMSI'],[4,'am','TPRMMES2'],[4,'pm','TEEO2'],[5,'am','ELA2'],[5,'pm','ALGLIN'],[6,'am','AMSM']]];
$groups['L2|ER']=['3E4',[[1,'am','ELP'],[1,'pm','TECHSCH2'],[2,'am','TPRMMES2'],[2,'pm','AUTOIND'],[3,'am','ENSOL'],[3,'pm','ENEOL'],[4,'am','TPMICSIM'],[4,'pm','INTROER2'],[5,'am','ENSOL'],[5,'pm','CHIM2'],[6,'am','CONSTDES']]];
$groups['L2|RIT']=['2E5',[[1,'am','ACC'],[1,'pm','ELN04'],[2,'am','TPWORDP'],[2,'pm','CPP'],[3,'am','TPPWEB2'],[3,'pm','AMSI'],[4,'am','TPRMMES2'],[4,'pm','TEEO2'],[5,'am','ELA2'],[5,'pm','UML'],[6,'am','TRANSCOM']]];
$groups['L2|SIL']=['1E2',[[1,'am','TEEO2'],[1,'pm','PMOBILE'],[2,'am','TPWORDP'],[2,'pm','CPP'],[3,'am','TPPWEB2'],[3,'pm','ENVLOG2'],[4,'am','ALGLIN'],[4,'pm','RO'],[5,'am','MERISE2'],[5,'pm','JAVA'],[6,'am','GRAPH']]];
// ---- L3 (génériques) ----
foreach(['SI'=>'3E7','SIL'=>'3E8','RIT'=>'4E3','ER'=>'3E1'] as $opt=>$room){
  $cd=$mk('L3',$opt,8,'Cours L3'); $sess=[]; $i=0;
  foreach([1,2,3,4,5] as $d){ $sess[]=[$d,'am',$cd[$i++%8]]; $sess[]=[$d,'pm',$cd[$i++%8]]; }
  $groups["L3|$opt"]=[$room,$sess];
}
// ---- M1 (L4) et M2 (L5) : cours du soir ----
// Salles des masters : libres le soir ET le samedi (salles des L3 = sans cours le samedi, + salles libres)
$ev=['L4'=>['SI'=>'3E7','SIL'=>'3E8','RIT'=>'4E3'], 'L5'=>['SI'=>'3E1','SIL'=>'1E1','RIT'=>'2E7']];
foreach($ev as $niv=>$rooms){ $lbl=$niv==='L4'?'Master 1':'Master 2';
  foreach($rooms as $opt=>$room){ $cd=$mk($niv,$opt,4,$lbl); $sess=[];
    foreach([1,2,3,4,5] as $d){ $sess[]=[$d,'ev',$cd[($d-1)%4]]; } $sess[]=[6,'am',$cd[0]];
    $groups["$niv|$opt"]=[$room,$sess,true];
  }
}

// ================= NETTOYAGE =================
$pdo->exec("SET FOREIGN_KEY_CHECKS=0");
foreach(['presence','seance_cours','seance'] as $t)$pdo->exec("TRUNCATE TABLE `$t`");
$pdo->exec("SET FOREIGN_KEY_CHECKS=1");
echo "Séances + présences supprimées.\n";

// ================= GÉNÉRATION 18/05 -> 20/06/2026 =================
$slots=['am'=>[['07:30','10:00'],['10:30','12:00']], 'pm'=>[['13:00','15:00'],['15:30','17:00']], 'ev'=>[['19:00','21:00']]];
$insS=$pdo->prepare("INSERT INTO seance (date,heure_debut,heure_fin,type,statut,cours_id,salle_id,option_id) VALUES (?,?,?,'CM','planifie',?,?,?)");
$start=new DateTime('2026-05-18'); $end=new DateTime('2026-06-20');
$total=0; $perNiv=[];
for($d=clone $start;$d<=$end;$d->modify('+1 day')){
  $dow=(int)$d->format('N'); if($dow>6)continue; $ds=$d->format('Y-m-d');
  foreach($groups as $key=>$g){ [$niv,$opt]=explode('|',$key); $room=$g[0]; $sid=$salleId[$room]??null; if(!$sid)continue; $oid=$optId[$opt]['id'];
    foreach($g[1] as [$sd,$slot,$code]){ if($sd!==$dow)continue; $cid=$coursCache[$code]??null; if(!$cid)continue;
      foreach($slots[$slot] as [$a,$b]){ $insS->execute([$ds,"$ds $a:00","$ds $b:00",$cid,$sid,$oid]); $total++; $perNiv[$niv]=($perNiv[$niv]??0)+1; }
    }
  }
}
echo "== Séances créées : $total ==\n"; foreach($perNiv as $n=>$c)echo "  $n : $c\n";
echo "Cours total: ".$pdo->query("SELECT COUNT(*) FROM cours")->fetchColumn()." | Enseignants: ".$pdo->query("SELECT COUNT(*) FROM enseignant")->fetchColumn()."\n";
