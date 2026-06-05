<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260605120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajoute option_id sur seance : permet de planifier le même cours pour différentes options';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE seance ADD option_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE seance ADD CONSTRAINT FK_DF7DFD0EA7C41D6F FOREIGN KEY (option_id) REFERENCES options (id)');
        $this->addSql('CREATE INDEX IDX_DF7DFD0EA7C41D6F ON seance (option_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE seance DROP FOREIGN KEY FK_DF7DFD0EA7C41D6F');
        $this->addSql('DROP INDEX IDX_DF7DFD0EA7C41D6F ON seance');
        $this->addSql('ALTER TABLE seance DROP option_id');
    }
}
