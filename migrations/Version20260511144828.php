<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260511144828 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('DROP INDEX idx_cours_option ON cours');
        $this->addSql('ALTER TABLE cours DROP option_id, CHANGE enseignant_id enseignant_id INT DEFAULT NULL, CHANGE filiere_id filiere_id INT DEFAULT NULL, CHANGE options_id options_id INT DEFAULT NULL, CHANGE credits credits INT NOT NULL, CHANGE nb_heures nb_heures INT NOT NULL');
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9CE455FCC0 FOREIGN KEY (enseignant_id) REFERENCES enseignant (id)');
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9C180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('ALTER TABLE cours ADD CONSTRAINT FK_FDCA8C9C3ADB05F1 FOREIGN KEY (options_id) REFERENCES options (id)');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_FDCA8C9C77153098 ON cours (code)');
        $this->addSql('DROP INDEX idx_etudiant_option ON etudiant');
        $this->addSql('ALTER TABLE etudiant DROP option_id, CHANGE options_id options_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE etudiant ADD CONSTRAINT FK_717E22E3180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('ALTER TABLE etudiant ADD CONSTRAINT FK_717E22E33ADB05F1 FOREIGN KEY (options_id) REFERENCES options (id)');
        $this->addSql('ALTER TABLE options ADD CONSTRAINT FK_D035FA87180AA129 FOREIGN KEY (filiere_id) REFERENCES filiere (id)');
        $this->addSql('ALTER TABLE presence ADD CONSTRAINT FK_6977C7A5DDEAB1A3 FOREIGN KEY (etudiant_id) REFERENCES etudiant (id)');
        $this->addSql('ALTER TABLE presence ADD CONSTRAINT FK_6977C7A5E3797A94 FOREIGN KEY (seance_id) REFERENCES seance (id)');
        $this->addSql('ALTER TABLE seance CHANGE type type VARCHAR(15) NOT NULL');
        $this->addSql('ALTER TABLE seance ADD CONSTRAINT FK_DF7DFD0E7ECF78B0 FOREIGN KEY (cours_id) REFERENCES cours (id)');
        $this->addSql('ALTER TABLE seance ADD CONSTRAINT FK_DF7DFD0EDC304035 FOREIGN KEY (salle_id) REFERENCES salle (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9CE455FCC0');
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9C180AA129');
        $this->addSql('ALTER TABLE cours DROP FOREIGN KEY FK_FDCA8C9C3ADB05F1');
        $this->addSql('DROP INDEX UNIQ_FDCA8C9C77153098 ON cours');
        $this->addSql('ALTER TABLE cours ADD option_id INT NOT NULL, CHANGE credits credits INT DEFAULT NULL, CHANGE nb_heures nb_heures INT DEFAULT NULL, CHANGE enseignant_id enseignant_id INT NOT NULL, CHANGE filiere_id filiere_id INT NOT NULL, CHANGE options_id options_id INT NOT NULL');
        $this->addSql('CREATE INDEX idx_cours_option ON cours (option_id)');
        $this->addSql('ALTER TABLE etudiant DROP FOREIGN KEY FK_717E22E3180AA129');
        $this->addSql('ALTER TABLE etudiant DROP FOREIGN KEY FK_717E22E33ADB05F1');
        $this->addSql('ALTER TABLE etudiant ADD option_id INT NOT NULL, CHANGE options_id options_id INT NOT NULL');
        $this->addSql('CREATE INDEX idx_etudiant_option ON etudiant (option_id)');
        $this->addSql('ALTER TABLE options DROP FOREIGN KEY FK_D035FA87180AA129');
        $this->addSql('ALTER TABLE presence DROP FOREIGN KEY FK_6977C7A5DDEAB1A3');
        $this->addSql('ALTER TABLE presence DROP FOREIGN KEY FK_6977C7A5E3797A94');
        $this->addSql('ALTER TABLE seance DROP FOREIGN KEY FK_DF7DFD0E7ECF78B0');
        $this->addSql('ALTER TABLE seance DROP FOREIGN KEY FK_DF7DFD0EDC304035');
        $this->addSql('ALTER TABLE seance CHANGE type type VARCHAR(15) DEFAULT NULL');
    }
}
