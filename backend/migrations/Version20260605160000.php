<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260605160000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Table de jointure seance_cours : une séance peut regrouper plusieurs cours (options participantes)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE seance_cours (
            seance_id INT NOT NULL,
            cours_id INT NOT NULL,
            INDEX IDX_SEANCE_COURS_SEANCE (seance_id),
            INDEX IDX_SEANCE_COURS_COURS (cours_id),
            PRIMARY KEY(seance_id, cours_id)
        ) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE seance_cours ADD CONSTRAINT FK_SEANCE_COURS_SEANCE FOREIGN KEY (seance_id) REFERENCES seance (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE seance_cours ADD CONSTRAINT FK_SEANCE_COURS_COURS FOREIGN KEY (cours_id) REFERENCES cours (id) ON DELETE CASCADE');

        // Initialiser : chaque séance existante participe avec son cours principal
        $this->addSql('INSERT INTO seance_cours (seance_id, cours_id) SELECT id, cours_id FROM seance WHERE cours_id IS NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE seance_cours');
    }
}
