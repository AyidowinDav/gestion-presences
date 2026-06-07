<?php

namespace App\Entity;

use App\Repository\PresenceRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PresenceRepository::class)]
class Presence
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    // Nullable : un étudiant absent n'a pas d'heure d'entrée.
    #[ORM\Column(nullable: true)]
    private ?\DateTime $heureEntree = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTime $heureSortie = null;

    #[ORM\Column(length: 150)]
    private ?string $modeEntree = null;

    #[ORM\Column(length: 150, nullable: true)]
    private ?string $modeSortie = null;

    #[ORM\Column(length: 20)]
    private ?string $statut = null;

    #[ORM\Column]
    private ?bool $sortieAnticipee = null;

    /**
     * 'toleree' = sortie dans les 10 dernières minutes (tolérée)
     * 'non_toleree' = sortie bien avant la fin
     */
    #[ORM\Column(length: 20, nullable: true)]
    private ?string $sortieAnticipeeType = null;

    #[ORM\ManyToOne(inversedBy: 'presences')]
    #[ORM\JoinColumn(nullable: true)]
    private ?Etudiant $etudiant = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true)]
    private ?Enseignant $enseignant = null;

    #[ORM\ManyToOne(inversedBy: 'presences')]
    #[ORM\JoinColumn(nullable: false)]
    private ?Seance $seance = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getHeureEntree(): ?\DateTime
    {
        return $this->heureEntree;
    }

    public function setHeureEntree(?\DateTime $heureEntree): static
    {
        $this->heureEntree = $heureEntree;

        return $this;
    }

    public function getHeureSortie(): ?\DateTime
    {
        return $this->heureSortie;
    }

    public function setHeureSortie(?\DateTime $heureSortie): static
    {
        $this->heureSortie = $heureSortie;

        return $this;
    }

    public function getModeEntree(): ?string
    {
        return $this->modeEntree;
    }

    public function setModeEntree(string $modeEntree): static
    {
        $this->modeEntree = $modeEntree;

        return $this;
    }

    public function getModeSortie(): ?string
    {
        return $this->modeSortie;
    }

    public function setModeSortie(?string $modeSortie): static
    {
        $this->modeSortie = $modeSortie;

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

    public function isSortieAnticipee(): ?bool
    {
        return $this->sortieAnticipee;
    }

    public function setSortieAnticipee(bool $sortieAnticipee): static
    {
        $this->sortieAnticipee = $sortieAnticipee;

        return $this;
    }

    public function getSortieAnticipeeType(): ?string
    {
        return $this->sortieAnticipeeType;
    }

    public function setSortieAnticipeeType(?string $type): static
    {
        $this->sortieAnticipeeType = $type;

        return $this;
    }

    public function getEtudiant(): ?Etudiant
    {
        return $this->etudiant;
    }

    public function setEtudiant(?Etudiant $etudiant): static
    {
        $this->etudiant = $etudiant;

        return $this;
    }

    public function getSeance(): ?Seance
    {
        return $this->seance;
    }

    public function setSeance(?Seance $seance): static
    {
        $this->seance = $seance;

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
}
