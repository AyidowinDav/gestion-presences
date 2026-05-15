<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260515000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Inverser la relation Options<->Filiere : filiere.option_id remplace options.filiere_id';
    }

    public function up(Schema $schema): void
    {
        // 1. Supprimer la FK options.filiere_id → filiere
        $this->addSql('ALTER TABLE options DROP FOREIGN KEY FK_D035FA87180AA129');
        $this->addSql('ALTER TABLE options DROP COLUMN filiere_id');

        // 2. Ajouter option_id sur filiere (nullable)
        $this->addSql('ALTER TABLE filiere ADD COLUMN option_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE filiere ADD CONSTRAINT FK_FILIERE_OPTION FOREIGN KEY (option_id) REFERENCES options (id) ON DELETE SET NULL');
        $this->addSql('CREATE INDEX IDX_FILIERE_OPTION ON filiere (option_id)');
    }

    public function down(Schema $schema): void
    {
        // Annuler : supprimer option_id de filiere, rajouter filiere_id sur options
        $this->addSql('ALTER TABLE filiere DROP FOREIGN KEY FK_FILIERE_OPTION');
        $this->addSql('DROP INDEX IDX_FILIERE_OPTION ON filiere');
        $this->addSql('ALTER TABLE filiere DROP COLUMN option_id');

        $this->addSql('ALTER TABLE options ADD COLUMN filiere_id INT NOT NULL');
        $this->addSql('ALTER TABLE options ADD CONSTRAINT FK_D035FA87180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
    }
}
