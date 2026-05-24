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
        // Les données de test ont été supprimées.
        // L'application est maintenant prête à fonctionner avec les données que l'utilisateur va entrer via l'interface.
    }
}
