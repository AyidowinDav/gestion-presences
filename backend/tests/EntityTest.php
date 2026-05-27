<?php

namespace App\Tests;

use App\Entity\Etudiant;
use App\Entity\Enseignant;
use App\Entity\Filiere;
use App\Entity\Salle;
use App\Entity\Cours;
use App\Entity\Seance;
use App\Entity\Presence;
use App\Entity\Options;
use App\Entity\User;
use PHPUnit\Framework\TestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class EntityTest extends TestCase
{
    public function testEtudiantCreation(): void
    {
        $etudiant = new Etudiant();
        $etudiant->setNom('Dupont');
        $etudiant->setPrenom('Jean');
        $etudiant->setMatricule('ETU2024001');
        $etudiant->setNiveau('L3');
        $etudiant->setStatut('actif');
        
        $this->assertEquals('Dupont', $etudiant->getNom());
        $this->assertEquals('Jean', $etudiant->getPrenom());
        $this->assertEquals('ETU2024001', $etudiant->getMatricule());
        $this->assertEquals('L3', $etudiant->getNiveau());
        $this->assertEquals('actif', $etudiant->getStatut());
    }
    
    public function testEnseignantCreation(): void
    {
        $enseignant = new Enseignant();
        $enseignant->setNom('Fall');
        $enseignant->setPrenom('Cheikh');
        $enseignant->setGrade('Professeur');
        
        $this->assertEquals('Fall', $enseignant->getNom());
        $this->assertEquals('Cheikh', $enseignant->getPrenom());
        $this->assertEquals('Professeur', $enseignant->getGrade());
    }
    
    public function testFiliereCreation(): void
    {
        $filiere = new Filiere();
        $filiere->setNom('Informatique');
        $filiere->setCode('INFO');
        
        $this->assertEquals('Informatique', $filiere->getNom());
        $this->assertEquals('INFO', $filiere->getCode());
    }
    
    public function testSalleCreation(): void
    {
        $salle = new Salle();
        $salle->setNom('A101');
        $salle->setCapacite(50);
        
        $this->assertEquals('A101', $salle->getNom());
        $this->assertEquals(50, $salle->getCapacite());
    }
    
    public function testCoursCreation(): void
    {
        $cours = new Cours();
        $cours->setCode('INF301');
        $cours->setIntitule('Programmation Web');
        $cours->setNiveau('L3');
        $cours->setSemestre(1);
        $cours->setCredits(6);
        $cours->setNbHeures(48);
        
        $this->assertEquals('INF301', $cours->getCode());
        $this->assertEquals('Programmation Web', $cours->getIntitule());
        $this->assertEquals('L3', $cours->getNiveau());
        $this->assertEquals(1, $cours->getSemestre());
        $this->assertEquals(6, $cours->getCredits());
        $this->assertEquals(48, $cours->getNbHeures());
    }
    
    public function testSeanceCreation(): void
    {
        $seance = new Seance();
        $seance->setDate(new \DateTime('2024-01-15'));
        $seance->setHeureDebut(new \DateTime('08:00'));
        $seance->setHeureFin(new \DateTime('10:00'));
        $seance->setType('CM');
        $seance->setStatut('planifiee');
        
        $this->assertEquals('2024-01-15', $seance->getDate()->format('Y-m-d'));
        $this->assertEquals('08:00', $seance->getHeureDebut()->format('H:i'));
        $this->assertEquals('10:00', $seance->getHeureFin()->format('H:i'));
        $this->assertEquals('CM', $seance->getType());
        $this->assertEquals('planifiee', $seance->getStatut());
    }
    
    public function testOptionsCreation(): void
    {
        $option = new Options();
        $option->setNom('Développement Web');
        $option->setCode('DEV');
        
        $this->assertEquals('Développement Web', $option->getNom());
        $this->assertEquals('DEV', $option->getCode());
    }
    
public function testPresenceCreation(): void
    {
        $presence = new Presence();
        $presence->setHeureEntree(new \DateTime('08:00'));
        $presence->setHeureSortie(new \DateTime('10:00'));
        $presence->setModeEntree('badge');
        $presence->setModeSortie('badge');
        $presence->setStatut('present');
        $presence->setSortieAnticipee(false);
        
        $this->assertEquals('08:00', $presence->getHeureEntree()->format('H:i'));
        $this->assertEquals('10:00', $presence->getHeureSortie()->format('H:i'));
        $this->assertEquals('badge', $presence->getModeEntree());
        $this->assertEquals('badge', $presence->getModeSortie());
        $this->assertEquals('present', $presence->getStatut());
        $this->assertFalse($presence->isSortieAnticipee());
    }
}
