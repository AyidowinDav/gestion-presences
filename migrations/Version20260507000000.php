<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260507000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Rendre option_id non nullable dans les tables etudiant et cours';
    }

    public function up(Schema $schema): void
    {
        // 1. Ajouter une colonne temporaire option_id_temp avec NOT NULL (si absente)
        $this->addSql("SET @has_col := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'etudiant' AND column_name = 'option_id_temp');");
        $this->addSql("SET @sql_etudiant := IF(@has_col = 0, 'ALTER TABLE etudiant ADD COLUMN option_id_temp INT NOT NULL DEFAULT 0', 'SELECT 1');");
        $this->addSql('PREPARE stmt FROM @sql_etudiant;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');

        $this->addSql("SET @has_col := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'cours' AND column_name = 'option_id_temp');");
        $this->addSql("SET @sql_cours := IF(@has_col = 0, 'ALTER TABLE cours ADD COLUMN option_id_temp INT NOT NULL DEFAULT 0', 'SELECT 1');");
        $this->addSql('PREPARE stmt FROM @sql_cours;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');



        // 2. Créer une option par défaut si elle n'existe pas
        $this->addSql("
            INSERT IGNORE INTO options (nom, code, filiere_id)
            SELECT 'Option par défaut', 'OPT_DEF', MIN(id)
            FROM filiere
            WHERE NOT EXISTS (
                SELECT 1 FROM options WHERE code = 'OPT_DEF'
            )
        ");

        // 3. Mettre à jour les enregistrements sans option
        // (selon l'état courant de la DB, la colonne option_id peut déjà être non NULL ou renommée)
        $this->addSql("
            UPDATE etudiant e 
            SET e.option_id_temp = (
                SELECT o.id
                FROM options o 
                WHERE o.filiere_id = e.filiere_id
                LIMIT 1
            )
            WHERE e.option_id_temp IS NULL
               OR e.option_id_temp = 0
        ");

        $this->addSql("
            UPDATE cours c 
            SET c.option_id_temp = (
                SELECT o.id
                FROM options o 
                WHERE o.filiere_id = c.filiere_id
                LIMIT 1
            )
            WHERE c.option_id_temp IS NULL
               OR c.option_id_temp = 0
        ");


        // 4. Supprimer l'ancienne colonne option_id (si elle existe)
        $this->addSql("SET @has_fk_etudiant := (SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema = DATABASE() AND table_name = 'etudiant' AND constraint_name = 'fk_etudiant_option');");
        $this->addSql("SET @sql_fk_etudiant := IF(@has_fk_etudiant = 0, 'SELECT 1', 'ALTER TABLE etudiant DROP FOREIGN KEY fk_etudiant_option');");
        $this->addSql('PREPARE stmt FROM @sql_fk_etudiant;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');

        $this->addSql("SET @has_col_etudiant := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'etudiant' AND column_name = 'option_id');");
        $this->addSql("SET @sql_col_etudiant := IF(@has_col_etudiant = 0, 'SELECT 1', 'ALTER TABLE etudiant DROP COLUMN option_id');");
        $this->addSql('PREPARE stmt FROM @sql_col_etudiant;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');

        $this->addSql("SET @has_fk_cours := (SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema = DATABASE() AND table_name = 'cours' AND constraint_name = 'fk_cours_option');");
        $this->addSql("SET @sql_fk_cours := IF(@has_fk_cours = 0, 'SELECT 1', 'ALTER TABLE cours DROP FOREIGN KEY fk_cours_option');");
        $this->addSql('PREPARE stmt FROM @sql_fk_cours;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');

        $this->addSql("SET @has_col_cours := (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'cours' AND column_name = 'option_id');");
        $this->addSql("SET @sql_col_cours := IF(@has_col_cours = 0, 'SELECT 1', 'ALTER TABLE cours DROP COLUMN option_id');");
        $this->addSql('PREPARE stmt FROM @sql_col_cours;');
        $this->addSql('EXECUTE stmt;');
        $this->addSql('DEALLOCATE PREPARE stmt;');

        // 5. Renommer la colonne temporaire
        $this->addSql('ALTER TABLE etudiant CHANGE COLUMN option_id_temp option_id INT NOT NULL');
        $this->addSql('ALTER TABLE cours CHANGE COLUMN option_id_temp option_id INT NOT NULL');

        // 6. Recréer les contraintes de clé étrangère
        $this->addSql("
            ALTER TABLE etudiant 
            ADD CONSTRAINT fk_etudiant_option 
            FOREIGN KEY (option_id) REFERENCES options (id)
            ON DELETE RESTRICT
        ");

        $this->addSql("
            ALTER TABLE cours 
            ADD CONSTRAINT fk_cours_option 
            FOREIGN KEY (option_id) REFERENCES options (id)
            ON DELETE RESTRICT
        ");

        // 7. Ajouter des contraintes de validation
        $this->addSql("
            ALTER TABLE etudiant 
            ADD CONSTRAINT chk_etudiant_has_option 
            CHECK (option_id IS NOT NULL)
        ");

        $this->addSql("
            ALTER TABLE cours 
            ADD CONSTRAINT chk_cours_has_option 
            CHECK (option_id IS NOT NULL)
        ");

        // 8. Ajouter des index pour optimiser les performances
        $this->addSql('CREATE INDEX idx_etudiant_option ON etudiant (option_id)');
        $this->addSql('CREATE INDEX idx_cours_option ON cours (option_id)');
    }

    public function down(Schema $schema): void
    {
        // Supprimer les contraintes ajoutées
        $this->addSql('ALTER TABLE etudiant DROP FOREIGN KEY fk_etudiant_option');
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY fk_cours_option');
        $this->addSql('ALTER TABLE etudiant DROP CONSTRAINT chk_etudiant_has_option');
        $this->addSql('ALTER TABLE cours DROP CONSTRAINT chk_cours_has_option');

        // Remettre option_id en nullable
        $this->addSql('ALTER TABLE etudiant MODIFY COLUMN option_id INT NULL');
        $this->addSql('ALTER TABLE cours MODIFY COLUMN option_id INT NULL');

        // Recréer les contraintes de clé étrangère
        $this->addSql("
            ALTER TABLE etudiant 
            ADD CONSTRAINT fk_etudiant_option 
            FOREIGN KEY (option_id) REFERENCES option (id_option) 
            ON DELETE SET NULL
        ");

        $this->addSql("
            ALTER TABLE cours 
            ADD CONSTRAINT fk_cours_option 
            FOREIGN KEY (option_id) REFERENCES option (id_option) 
            ON DELETE SET NULL
        ");
    }
}
