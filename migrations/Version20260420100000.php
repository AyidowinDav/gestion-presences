<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260420100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add credits, nb_heures to cours table and type to seance table';
    }

    public function up(Schema $schema): void
    {
        // Add credits and nb_heures columns to cours table
        $this->addSql('ALTER TABLE cours ADD credits INT DEFAULT NULL');
        $this->addSql('ALTER TABLE cours ADD nb_heures INT DEFAULT NULL');

        // Add type column to seance table
        $this->addSql('ALTER TABLE seance ADD type VARCHAR(15) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE cours DROP credits');
        $this->addSql('ALTER TABLE cours DROP nb_heures');
        $this->addSql('ALTER TABLE seance DROP type');
    }
}
