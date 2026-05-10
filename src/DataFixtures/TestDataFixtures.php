<?php

namespace App\DataFixtures;

use App\Entity\Filiere;
use App\Entity\Options;
use App\Entity\Etudiant;
use App\Entity\Enseignant;
use App\Entity\Salle;
use App\Entity\Cours;
use App\Entity\Seance;
use App\Entity\Presence;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class TestDataFixtures extends Fixture
{
    public function __construct(
        private UserPasswordHasherInterface $passwordHasher
    ) {}

    public function load(ObjectManager $manager): void
    {
        // Créer des filières
        $filiereInfo = new Filiere();
        $filiereInfo->setNom('Informatique');
        $filiereInfo->setCode('INFO');
        $manager->persist($filiereInfo);

        $filiereGestion = new Filiere();
        $filiereGestion->setNom('Gestion');
        $filiereGestion->setCode('GEST');
        $manager->persist($filiereGestion);

        // Créer des options
        $optionDev = new Options();
        $optionDev->setNom('Développement Web');
        $optionDev->setCode('DEV');
        $optionDev->setFiliere($filiereInfo);
        $manager->persist($optionDev);

        // Créer des enseignants
        $enseignant1 = new Enseignant();
        $enseignant1->setNom('Fall');
        $enseignant1->setPrenom('Cheikh');
        $enseignant1->setGrade('Professeur');
        $manager->persist($enseignant1);

        $enseignant2 = new Enseignant();
        $enseignant2->setNom('Diop');
        $enseignant2->setPrenom('Aminata');
        $enseignant2->setGrade('Professeur');
        $manager->persist($enseignant2);

        // Créer des salles
        $salle1 = new Salle();
        $salle1->setNom('A101');
        $salle1->setCapacite(50);
        $manager->persist($salle1);

        $salle2 = new Salle();
        $salle2->setNom('B205');
        $salle2->setCapacite(40);
        $manager->persist($salle2);

        // Flush pour avoir les IDs
        $manager->flush();

// Créer des cours
        $cours1 = new Cours();
        $cours1->setIntitule('Programmation Web');
        $cours1->setCode('INF301');
        $cours1->setNiveau('L3');
        $cours1->setSemestre(1);
        $cours1->setCredits(6);
        $cours1->setNbHeures(48);
        $cours1->setFiliere($filiereInfo);
        $cours1->setEnseignant($enseignant1);
        $manager->persist($cours1);

        $cours2 = new Cours();
        $cours2->setIntitule('Base de Données');
        $cours2->setCode('INF302');
        $cours2->setNiveau('L3');
        $cours2->setSemestre(1);
        $cours2->setCredits(4);
        $cours2->setNbHeures(32);
        $cours2->setFiliere($filiereInfo);
        $cours2->setEnseignant($enseignant2);
        $manager->persist($cours2);

        // Créer quelques étudiants avec tous les champs requis
        for ($i = 1; $i <= 5; $i++) {
            $etudiant = new Etudiant();
            $etudiant->setNom("Etudiant$i");
            $etudiant->setPrenom("Prenom$i");
            $etudiant->setMatricule("ETU2024" . str_pad($i, 3, '0', STR_PAD_LEFT));
            $etudiant->setNiveau('L3');
            $etudiant->setStatut('actif'); // Assurer que le statut est bien défini
            $etudiant->setFiliere($filiereInfo);
            $etudiant->setOptions($optionDev);
            $manager->persist($etudiant);
        }

// Créer une séance
        $seance1 = new Seance();
        $seance1->setDate(new \DateTime());
        $seance1->setHeureDebut(new \DateTime('08:00'));
        $seance1->setHeureFin(new \DateTime('10:00'));
        $seance1->setType('CM');
        $seance1->setStatut('planifiee');
        $seance1->setCours($cours1);
        $seance1->setSalle($salle1);
        $manager->persist($seance1);

        $manager->flush();

        echo "✅ Données de test simplifiées créées avec succès !\n";
        echo "📊 Statistiques:\n";
        echo "   - 2 filières créées\n";
        echo "   - 1 option créée\n";
        echo "   - 2 enseignants créés\n";
        echo "   - 2 salles créées\n";
        echo "   - 2 cours créés\n";
        echo "   - 5 étudiants créés\n";
        echo "   - 1 séance créée\n";
    }
}
