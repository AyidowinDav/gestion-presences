<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260522122045 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE filiere DROP FOREIGN KEY `FK_2ED05D9EA7C41D6F`');
        $this->addSql('DROP INDEX IDX_2ED05D9EA7C41D6F ON filiere');
        $this->addSql('ALTER TABLE filiere DROP option_id');
        $this->addSql('ALTER TABLE options ADD filiere_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE options ADD CONSTRAINT FK_D035FA87180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('CREATE INDEX IDX_D035FA87180AA129 ON options (filiere_id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE filiere ADD option_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE filiere ADD CONSTRAINT `FK_2ED05D9EA7C41D6F` FOREIGN KEY (option_id) REFERENCES options (id) ON UPDATE NO ACTION ON DELETE NO ACTION');
        $this->addSql('CREATE INDEX IDX_2ED05D9EA7C41D6F ON filiere (option_id)');
        $this->addSql('ALTER TABLE options DROP FOREIGN KEY FK_D035FA87180AA129');
        $this->addSql('DROP INDEX IDX_D035FA87180AA129 ON options');
        $this->addSql('ALTER TABLE options DROP filiere_id');
    }
}
