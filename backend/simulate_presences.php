<?php
/*
 * Simulation réaliste des présences jusqu'au 10/06/2026 :
 *  - ~7% des séances sont ANNULÉES (statut 'annule', aucune présence).
 *  - Enseignant : présent 85% / retard 10% / absent 5%  (pour la masse horaire).
 *  - Étudiants  : présent 72% / retard 13% / absent 15% ; ~8% de sorties anticipées.
 * Génère la table presence (étudiants + enseignants).
 */
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$LIMITE = '2026-06-10';
mt_srand(20260610);

// Étudiants actifs groupés par (option_id, niveau)
$studs=[]; foreach($pdo->query("SELECT id,options_id,niveau FROM etudiant WHERE statut='actif' AND options_id IS NOT NULL") as $r){
  $studs[$r['options_id']][$r['niveau']][] = (int)$r['id'];
}

// Séances à simuler (<= 10/06) avec niveau + enseignant
$seances = $pdo->query("SELECT se.id,se.date,se.heure_debut,se.heure_fin,se.option_id,c.niveau,c.enseignant_id
  FROM seance se JOIN cours c ON c.id=se.cours_id WHERE se.date <= '$LIMITE' ORDER BY se.id")->fetchAll(PDO::FETCH_ASSOC);

$pdo->exec("DELETE FROM presence");
$updCancel = $pdo->prepare("UPDATE seance SET statut='annule' WHERE id=?");
$updDone   = $pdo->prepare("UPDATE seance SET statut='terminee' WHERE id=?");

// Insertion par lots
$buf=[]; $cols=10;
$flush=function() use(&$buf,$pdo,$cols){ if(!$buf)return;
  $ph=implode(',',array_fill(0,count($buf),'('.implode(',',array_fill(0,$cols,'?')).')'));
  $st=$pdo->prepare("INSERT INTO presence (heure_entree,heure_sortie,mode_entree,mode_sortie,statut,sortie_anticipee,etudiant_id,enseignant_id,seance_id,sortie_anticipee_type) VALUES $ph");
  $st->execute(array_merge(...$buf)); $buf=[];
};
$add=function(array $row) use(&$buf,$flush){ $buf[]=$row; if(count($buf)>=400)$flush(); };
$modes=['RFID','RFID','RFID','QR','manuel'];

$stat=['seances'=>0,'annulees'=>0,'pres'=>0,'ret'=>0,'abs'=>0,'profPres'=>0,'profRet'=>0,'profAbs'=>0];
foreach($seances as $s){
  $stat['seances']++;
  $deb=$s['heure_debut']; $fin=$s['heure_fin']; $sid=(int)$s['id'];
  // Annulation
  if(mt_rand(1,100)<=7){ $updCancel->execute([$sid]); $stat['annulees']++; continue; }
  $updDone->execute([$sid]);

  // ---- Enseignant ----  (retard = arrivée dans les 15 min de tolérance ; absent = aucune entrée)
  if($s['enseignant_id']){ $r=mt_rand(1,100);
    if($r<=85){ $st='present'; $he=$deb; $hs=$fin; $stat['profPres']++; }
    elseif($r<=95){ $st='retard'; $he=date('Y-m-d H:i:s',strtotime($deb)+mt_rand(1,15)*60); $hs=$fin; $stat['profRet']++; }
    else { $st='absent'; $he=null; $hs=null; $stat['profAbs']++; }
    $add([$he,$hs,$st==='absent'?'auto':'manuel',$hs?'manuel':null,$st,0,null,(int)$s['enseignant_id'],$sid,null]);
  }

  // ---- Étudiants du groupe (option + niveau) ----
  $list = $studs[$s['option_id']][$s['niveau']] ?? [];
  foreach($list as $eid){ $r=mt_rand(1,100);
    if($r<=72){ // présent (à l'heure)
      $sa=0; $hs=$fin; $type=null;
      if(mt_rand(1,100)<=8){ $sa=1; $hs=date('Y-m-d H:i:s',strtotime($fin)-mt_rand(20,90)*60); $type=mt_rand(0,1)?'justifiee':'non_justifiee'; }
      $add([$deb,$hs,$modes[array_rand($modes)],'RFID','present',$sa,$eid,null,$sid,$type]); $stat['pres']++;
    } elseif($r<=85){ // retard : arrivée dans les 15 min tolérées
      $he=date('Y-m-d H:i:s',strtotime($deb)+mt_rand(1,15)*60);
      $add([$he,$fin,$modes[array_rand($modes)],'RFID','retard',0,$eid,null,$sid,null]); $stat['ret']++;
    } else { // absent : aucune heure d'entrée (n'est pas venu, ou > 15 min)
      $add([null,null,'auto',null,'absent',0,$eid,null,$sid,null]); $stat['abs']++;
    }
  }
}
$flush();

echo "== Simulation jusqu'au $LIMITE ==\n";
echo "  séances traitées : {$stat['seances']} (dont annulées : {$stat['annulees']})\n";
echo "  ÉTUDIANTS  -> présents : {$stat['pres']} | retards : {$stat['ret']} | absents : {$stat['abs']}\n";
echo "  ENSEIGNANTS-> présents : {$stat['profPres']} | retards : {$stat['profRet']} | absents : {$stat['profAbs']}\n";
echo "  Total lignes présence : ".$pdo->query("SELECT COUNT(*) FROM presence")->fetchColumn()."\n";
