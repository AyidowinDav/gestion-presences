<?php
// Migration manuelle : Cours.filiere/options (ManyToOne) -> ManyToMany.
// Crée cours_filiere et cours_options, supprime cours.filiere_id / cours.options_id.
$db = 'gestion_presence2';
$pdo = new PDO("mysql:host=127.0.0.1;dbname=$db;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

function tableExists(PDO $pdo, string $db, string $t): bool {
    $s = $pdo->prepare("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=?");
    $s->execute([$db, $t]);
    return (bool) $s->fetchColumn();
}
function colExists(PDO $pdo, string $db, string $t, string $c): bool {
    $s = $pdo->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME=?");
    $s->execute([$db, $t, $c]);
    return (bool) $s->fetchColumn();
}

echo "== Tables de jointure ==\n";
if (!tableExists($pdo, $db, 'cours_filiere')) {
    $pdo->exec("CREATE TABLE cours_filiere (
        cours_id INT NOT NULL,
        filiere_id INT NOT NULL,
        INDEX IDX_cf_cours (cours_id),
        INDEX IDX_cf_filiere (filiere_id),
        PRIMARY KEY (cours_id, filiere_id),
        CONSTRAINT FK_cf_cours   FOREIGN KEY (cours_id)   REFERENCES cours (id)   ON DELETE CASCADE,
        CONSTRAINT FK_cf_filiere FOREIGN KEY (filiere_id) REFERENCES filiere (id) ON DELETE CASCADE
    ) DEFAULT CHARACTER SET utf8mb4 ENGINE=InnoDB");
    echo "  créé: cours_filiere\n";
} else { echo "  existe déjà: cours_filiere\n"; }

if (!tableExists($pdo, $db, 'cours_options')) {
    $pdo->exec("CREATE TABLE cours_options (
        cours_id INT NOT NULL,
        options_id INT NOT NULL,
        INDEX IDX_co_cours (cours_id),
        INDEX IDX_co_options (options_id),
        PRIMARY KEY (cours_id, options_id),
        CONSTRAINT FK_co_cours   FOREIGN KEY (cours_id)   REFERENCES cours (id)     ON DELETE CASCADE,
        CONSTRAINT FK_co_options FOREIGN KEY (options_id) REFERENCES `options` (id) ON DELETE CASCADE
    ) DEFAULT CHARACTER SET utf8mb4 ENGINE=InnoDB");
    echo "  créé: cours_options\n";
} else { echo "  existe déjà: cours_options\n"; }

echo "== Suppression colonnes cours.filiere_id / options_id ==\n";
foreach (['filiere_id', 'options_id'] as $col) {
    if (!colExists($pdo, $db, 'cours', $col)) { echo "  déjà absent: $col\n"; continue; }
    // Trouver et supprimer la contrainte FK associée
    $s = $pdo->prepare("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA=? AND TABLE_NAME='cours' AND COLUMN_NAME=? AND REFERENCED_TABLE_NAME IS NOT NULL");
    $s->execute([$db, $col]);
    foreach ($s->fetchAll(PDO::FETCH_COLUMN) as $fk) {
        $pdo->exec("ALTER TABLE cours DROP FOREIGN KEY `$fk`");
        echo "  FK supprimée: $fk\n";
    }
    $pdo->exec("ALTER TABLE cours DROP COLUMN `$col`");
    echo "  colonne supprimée: $col\n";
}

echo "== Terminé ==\n";
