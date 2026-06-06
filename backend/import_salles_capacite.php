<?php
// Ajuste la capacité des salles = effectif du groupe (option, niveau) + 10.
// Exceptions fixes : 3E7, 4E4, 4E5 = 150.
// Crée 2E8 si absente. Ne touche qu'aux salles concernées.
$pdo = new PDO("mysql:host=127.0.0.1;dbname=gestion_presence2;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// [code salle, capacité] — déjà calculée (effectif + 10), 150 pour les 3 grandes.
$caps = [
    '2E3' => 58,  // SIL L1 (48)
    '1E2' => 54,  // SIL L2 (44)
    '3E8' => 94,  // SIL L3 (84)
    '4E4' => 150, // SI L1  (fixe)
    '4E5' => 150, // SI L2  (fixe)
    '3E7' => 150, // SI L3  (fixe)
    '3E5' => 26,  // BIO L1 (16)
    '2E7' => 20,  // BIO L2 (10)
    '2E8' => 23,  // BIO L3 (13)
    '2E5' => 23,  // RIT L2 (13)
    '4E3' => 45,  // RIT L3 (35)
];

$find = $pdo->prepare("SELECT id, nom FROM salle WHERE nom = ? OR nom = ? OR nom LIKE ?");
$upd  = $pdo->prepare("UPDATE salle SET capacite = ? WHERE id = ?");
$ins  = $pdo->prepare("INSERT INTO salle (nom, capacite) VALUES (?, ?)");

echo "== Capacités salles ==\n";
foreach ($caps as $code => $cap) {
    $find->execute([$code, "Salle $code", "%$code"]);
    $row = $find->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        $upd->execute([$cap, $row['id']]);
        echo "  {$row['nom']} -> capacité $cap\n";
    } else {
        $ins->execute(["Salle $code", $cap]);
        echo "  Salle $code CRÉÉE -> capacité $cap\n";
    }
}
echo "== Terminé ==\n";
