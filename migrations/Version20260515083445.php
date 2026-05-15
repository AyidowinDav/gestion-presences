<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260515083445 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9CE455FCC0 FOREIGN KEY (enseignant_id) REFERENCES enseignant (id)');
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9C180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9C3ADB05F1 FOREIGN KEY (options_id) REFERENCES options (id)');
        $this->addSql('ALTER TABLE etudiant ADD CONSTRAINT FK_717E22E3180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('ALTER TABLE etudiant ADD CONSTRAINT FK_717E22E33ADB05F1 FOREIGN KEY (options_id) REFERENCES options (id)');
        $this->addSql('ALTER TABLE filiere ADD CONSTRAINT FK_2ED05D9EA7C41D6F FOREIGN KEY (option_id) REFERENCES options (id)');
        $this->addSql('ALTER TABLE filiere RENAME INDEX idx_filiere_option TO IDX_2ED05D9EA7C41D6F');
        $this->addSql('ALTER TABLE presence ADD enseignant_id INT DEFAULT NULL, CHANGE etudiant_id etudiant_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE presence ADD CONSTRAINT FK_6977C7A5DDEAB1A3 FOREIGN KEY (etudiant_id) REFERENCES etudiant (id)');
        $this->addSql('ALTER TABLE presence ADD CONSTRAINT FK_6977C7A5E455FCC0 FOREIGN KEY (enseignant_id) REFERENCES enseignant (id)');
        $this->addSql('ALTER TABLE presence ADD CONSTRAINT FK_6977C7A5E3797A94 FOREIGN KEY (seance_id) REFERENCES seance (id)');
        $this->addSql('CREATE INDEX IDX_6977C7A5E455FCC0 ON presence (enseignant_id)');
        $this->addSql('ALTER TABLE seance ADD CONSTRAINT FK_DF7DFD0E7ECF78B0 FOREIGN KEY (cours_id) REFERENCES cours (id)');
        $this->addSql('ALTER TABLE seance ADD CONSTRAINT FK_DF7DFD0EDC304035 FOREIGN KEY (salle_id) REFERENCES salle (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9CE455FCC0');
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9C180AA129');
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9C3ADB05F1');
        $this->addSql('ALTER TABLE etudiant DROP FOREIGN KEY FK_717E22E3180AA129');
        $this->addSql('ALTER TABLE etudiant DROP FOREIGN KEY FK_717E22E33ADB05F1');
        $this->addSql('ALTER TABLE filiere DROP FOREIGN KEY FK_2ED05D9EA7C41D6F');
        $this->addSql('ALTER TABLE filiere RENAME INDEX idx_2ed05d9ea7c41d6f TO IDX_FILIERE_OPTION');
        $this->addSql('ALTER TABLE presence DROP FOREIGN KEY FK_6977C7A5DDEAB1A3');
        $this->addSql('ALTER TABLE presence DROP FOREIGN KEY FK_6977C7A5E455FCC0');
        $this->addSql('ALTER TABLE presence DROP FOREIGN KEY FK_6977C7A5E3797A94');
        $this->addSql('DROP INDEX IDX_6977C7A5E455FCC0 ON presence');
        $this->addSql('ALTER TABLE presence DROP enseignant_id, CHANGE etudiant_id etudiant_id INT NOT NULL');
        $this->addSql('ALTER TABLE seance DROP FOREIGN KEY FK_DF7DFD0E7ECF78B0');
        $this->addSql('ALTER TABLE seance DROP FOREIGN KEY FK_DF7DFD0EDC304035');
    }
}
