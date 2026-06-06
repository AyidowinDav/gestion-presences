<?php

namespace App\Entity;

use App\Repository\CoursRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: CoursRepository::class)]
class Cours
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    // Le code n'est plus unique globalement : un même code peut servir
    // pour différentes filières / options.
    #[ORM\Column(length: 15)]
    private ?string $code = null;

    #[ORM\Column(length: 100)]
    private ?string $intitule = null;

    #[ORM\Column(length: 10)]
    private ?string $niveau = null;

    #[ORM\Column]
    private ?int $semestre = null;

    #[ORM\Column]
    private ?int $credits = null;

    #[ORM\Column]
    private ?int $nbHeures = null;

    #[ORM\ManyToOne(inversedBy: 'cours')]
    #[ORM\JoinColumn(nullable: true)]
    private ?Enseignant $enseignant = null;

    /**
     * Un cours peut concerner plusieurs filières (ex. matière partagée GE + Biotech).
     * @var Collection<int, Filiere>
     */
    #[ORM\ManyToMany(targetEntity: Filiere::class, inversedBy: 'cours')]
    #[ORM\JoinTable(name: 'cours_filiere')]
    private Collection $filieres;

    /**
     * Un cours peut concerner plusieurs options.
     * @var Collection<int, Options>
     */
    #[ORM\ManyToMany(targetEntity: Options::class, inversedBy: 'cours')]
    #[ORM\JoinTable(name: 'cours_options')]
    private Collection $optionsList;

    /**
     * @var Collection<int, Seance>
     */
    #[ORM\OneToMany(targetEntity: Seance::class, mappedBy: 'cours')]
    private Collection $seances;

    public function __construct()
    {
        $this->filieres    = new ArrayCollection();
        $this->optionsList = new ArrayCollection();
        $this->seances     = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCode(): ?string
    {
        return $this->code;
    }

    public function setCode(string $code): static
    {
        $this->code = $code;

        return $this;
    }

    public function getIntitule(): ?string
    {
        return $this->intitule;
    }

    public function setIntitule(string $intitule): static
    {
        $this->intitule = $intitule;

        return $this;
    }

    public function getNiveau(): ?string
    {
        return $this->niveau;
    }

    public function setNiveau(string $niveau): static
    {
        $this->niveau = $niveau;

        return $this;
    }

    public function getSemestre(): ?int
    {
        return $this->semestre;
    }

    public function setSemestre(int $semestre): static
    {
        $this->semestre = $semestre;

        return $this;
    }

    public function getCredits(): ?int
    {
        return $this->credits;
    }

    public function setCredits(int $credits): static
    {
        $this->credits = $credits;

        return $this;
    }

    public function getNbHeures(): ?int
    {
        return $this->nbHeures;
    }

    public function setNbHeures(int $nbHeures): static
    {
        $this->nbHeures = $nbHeures;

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

    // ── Filières (ManyToMany) ───────────────────────────────────────────────
    /**
     * @return Collection<int, Filiere>
     */
    public function getFilieres(): Collection
    {
        return $this->filieres;
    }

    public function addFiliere(Filiere $filiere): static
    {
        if (!$this->filieres->contains($filiere)) {
            $this->filieres->add($filiere);
        }

        return $this;
    }

    public function removeFiliere(Filiere $filiere): static
    {
        $this->filieres->removeElement($filiere);

        return $this;
    }

    public function clearFilieres(): static
    {
        $this->filieres->clear();

        return $this;
    }

    /** Accès rétro-compatible : première filière (ou null). */
    public function getFiliere(): ?Filiere
    {
        return $this->filieres->first() ?: null;
    }

    /** Rétro-compatible : remplace l'ensemble par une seule filière. */
    public function setFiliere(?Filiere $filiere): static
    {
        $this->filieres->clear();
        if ($filiere !== null) {
            $this->filieres->add($filiere);
        }

        return $this;
    }

    // ── Options (ManyToMany) ────────────────────────────────────────────────
    /**
     * @return Collection<int, Options>
     */
    public function getOptionsList(): Collection
    {
        return $this->optionsList;
    }

    public function addOption(Options $option): static
    {
        if (!$this->optionsList->contains($option)) {
            $this->optionsList->add($option);
        }

        return $this;
    }

    public function removeOption(Options $option): static
    {
        $this->optionsList->removeElement($option);

        return $this;
    }

    public function clearOptions(): static
    {
        $this->optionsList->clear();

        return $this;
    }

    /** Accès rétro-compatible : première option (ou null). */
    public function getOptions(): ?Options
    {
        return $this->optionsList->first() ?: null;
    }

    /** Rétro-compatible : remplace l'ensemble par une seule option. */
    public function setOptions(?Options $options): static
    {
        $this->optionsList->clear();
        if ($options !== null) {
            $this->optionsList->add($options);
        }

        return $this;
    }

    /**
     * @return Collection<int, Seance>
     */
    public function getSeances(): Collection
    {
        return $this->seances;
    }

    public function addSeance(Seance $seance): static
    {
        if (!$this->seances->contains($seance)) {
            $this->seances->add($seance);
            $seance->setCours($this);
        }

        return $this;
    }

    public function removeSeance(Seance $seance): static
    {
        if ($this->seances->removeElement($seance)) {
            if ($seance->getCours() === $this) {
                $seance->setCours(null);
            }
        }

        return $this;
    }
}
