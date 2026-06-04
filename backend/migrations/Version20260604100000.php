<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260604100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Contraintes UNIQUE sur filière (nom, code) et salle (nom) + colonne sortie_anticipee_type dans presence';
    }

    public function up(Schema $schema): void
    {
        // UNIQUE sur filière
        $this->addSql('CREATE UNIQUE INDEX uq_filiere_nom  ON filiere (nom)');
        $this->addSql('CREATE UNIQUE INDEX uq_filiere_code ON filiere (code)');

        // UNIQUE sur salle
        $this->addSql('CREATE UNIQUE INDEX uq_salle_nom ON salle (nom)');

        // Colonne sortie_anticipee_type dans presence
        $this->addSql("ALTER TABLE presence ADD sortie_anticipee_type VARCHAR(20) DEFAULT NULL COMMENT 'toleree ou non_toleree'");
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP INDEX uq_filiere_nom  ON filiere');
        $this->addSql('DROP INDEX uq_filiere_code ON filiere');
        $this->addSql('DROP INDEX uq_salle_nom    ON salle');
        $this->addSql('ALTER TABLE presence DROP COLUMN sortie_anticipee_type');
    }
}
