<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260605140000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Retire l\'unicité globale du code cours : un même code peut servir pour différentes filières/options';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('DROP INDEX UNIQ_FDCA8C9C77153098 ON cours');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('CREATE UNIQUE INDEX UNIQ_FDCA8C9C77153098 ON cours (code)');
    }
}
