<?php

namespace App\Entity;

use App\Repository\SeanceRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: SeanceRepository::class)]
class Seance
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(type: Types::DATE_MUTABLE)]
    private ?\DateTime $date = null;

    #[ORM\Column]
    private ?\DateTime $heureDebut = null;

    #[ORM\Column]
    private ?\DateTime $heureFin = null;

    // Émargement de l'enseignant (entrée / sortie réelles). Nullable : renseigné
    // au moment où l'enseignant pointe (demarrerSeance / terminerSeance).
    #[ORM\Column(type: Types::TIME_MUTABLE, nullable: true)]
    private ?\DateTime $heureEntreeEns = null;

    #[ORM\Column(type: Types::TIME_MUTABLE, nullable: true)]
    private ?\DateTime $heureSortieEns = null;

    #[ORM\Column(length: 15)]
    private ?string $type = null;

    #[ORM\Column(length: 15)]
    private ?string $statut = null;

    #[ORM\ManyToOne(inversedBy: 'seances')]
    #[ORM\JoinColumn(nullable: false)]
    private ?Cours $cours = null;

    // Enseignant qui effectue la séance.
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true)]
    private ?Enseignant $enseignant = null;

    /**
     * Cours participants à cette séance (séance mutualisée entre plusieurs options).
     * Inclut toujours le cours principal. Permet à plusieurs groupes d'assister ensemble.
     * @var Collection<int, Cours>
     */
    #[ORM\ManyToMany(targetEntity: Cours::class)]
    #[ORM\JoinTable(name: 'seance_cours')]
    private Collection $coursParticipants;

    #[ORM\ManyToOne(inversedBy: 'seances')]
    #[ORM\JoinColumn(nullable: false)]
    private ?Salle $salle = null;

    /**
     * Option ciblée par cette séance précise.
     * Permet de planifier le même cours pour des options différentes.
     */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true)]
    private ?Options $option = null;

    /**
     * @var Collection<int, Presence>
     */
    #[ORM\OneToMany(targetEntity: Presence::class, mappedBy: 'seance', cascade: ['remove'], orphanRemoval: true)]
    private Collection $presences;

    public function __construct()
    {
        $this->presences = new ArrayCollection();
        $this->coursParticipants = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getDate(): ?\DateTime
    {
        return $this->date;
    }

    public function setDate(\DateTime $date): static
    {
        $this->date = $date;

        return $this;
    }

    public function getHeureDebut(): ?\DateTime
    {
        return $this->heureDebut;
    }

    public function setHeureDebut(\DateTime $heureDebut): static
    {
        $this->heureDebut = $heureDebut;

        return $this;
    }

    public function getHeureFin(): ?\DateTime
    {
        return $this->heureFin;
    }

    public function setHeureFin(\DateTime $heureFin): static
    {
        $this->heureFin = $heureFin;

        return $this;
    }

    public function getHeureEntreeEns(): ?\DateTime
    {
        return $this->heureEntreeEns;
    }

    public function setHeureEntreeEns(?\DateTime $heureEntreeEns): static
    {
        $this->heureEntreeEns = $heureEntreeEns;

        return $this;
    }

    public function getHeureSortieEns(): ?\DateTime
    {
        return $this->heureSortieEns;
    }

    public function setHeureSortieEns(?\DateTime $heureSortieEns): static
    {
        $this->heureSortieEns = $heureSortieEns;

        return $this;
    }

    public function getEnseignant(): ?Enseignant
    {
        return $this->enseignant;
    }

    public function setEnseignant(?Enseignant $enseignant): static
    {
        $this->enseignant = $enseignant;

        return $this;
    }

    public function getType(): ?string
    {
        return $this->type;
    }

    public function setType(string $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getStatut(): ?string
    {
        return $this->statut;
    }

    public function setStatut(string $statut): static
    {
        $this->statut = $statut;

        return $this;
    }

    public function getCours(): ?Cours
    {
        return $this->cours;
    }

    public function setCours(?Cours $cours): static
    {
        $this->cours = $cours;

        return $this;
    }

    /**
     * @return Collection<int, Cours>
     */
    public function getCoursParticipants(): Collection
    {
        return $this->coursParticipants;
    }

    public function addCoursParticipant(Cours $cours): static
    {
        if (!$this->coursParticipants->contains($cours)) {
            $this->coursParticipants->add($cours);
        }

        return $this;
    }

    public function removeCoursParticipant(Cours $cours): static
    {
        $this->coursParticipants->removeElement($cours);

        return $this;
    }

    public function clearCoursParticipants(): static
    {
        $this->coursParticipants->clear();

        return $this;
    }

    public function getSalle(): ?Salle
    {
        return $this->salle;
    }

    public function setSalle(?Salle $salle): static
    {
        $this->salle = $salle;

        return $this;
    }

    public function getOption(): ?Options
    {
        return $this->option;
    }

    public function setOption(?Options $option): static
    {
        $this->option = $option;

        return $this;
    }

    /**
     * @return Collection<int, Presence>
     */
    public function getPresences(): Collection
    {
        return $this->presences;
    }

    public function addPresence(Presence $presence): static
    {
        if (!$this->presences->contains($presence)) {
            $this->presences->add($presence);
            $presence->setSeance($this);
        }

        return $this;
    }

    public function removePresence(Presence $presence): static
    {
        if ($this->presences->removeElement($presence)) {
            if ($presence->getSeance() === $this) {
                $presence->setSeance(null);
            }
        }

        return $this;
    }
}
