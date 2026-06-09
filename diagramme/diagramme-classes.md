# Diagramme de classes — Gestion des présences

Modèle **fidèle aux entités Doctrine** (`backend/src/Entity/`).
Aperçu direct dans VS Code : ouvrir ce fichier puis `Ctrl+Shift+V` (l'aperçu Markdown rend Mermaid nativement).

## Règles de multiplicité

Les cardinalités sont déduites des annotations `#[ORM\JoinColumn(nullable: ...)]` :

| Côté propriétaire | Signification |
|---|---|
| `nullable: false` | exactement **1** |
| `nullable: true`  | **0..1** |

> ⚠️ `User` ne sert qu'à l'authentification (Symfony Security) — aucune association avec le domaine.
> Les champs `createdBy` / `updatedBy` des anciennes maquettes **ne sont pas implémentés** dans les entités.

```mermaid
classDiagram
    class User {
        -int id
        -string email
        -string[] roles
        -string password
        -string nom
        -string prenom
        +getUserIdentifier() string
        +getRoles() string[]
    }
    class Filiere {
        -int id
        -string nom
        -string code
        +getOptions() Collection
        +getEtudiants() Collection
        +getCours() Collection
    }
    class Options {
        -int id
        -string nom
        -string code
        +getFiliere() Filiere
    }
    class Etudiant {
        -int id
        -string matricule
        -string nom
        -string prenom
        -string niveau
        -string uidRfid
        -string qrCodeData
        -string statut
        +getNomComplet() string
        +estActif() bool
    }
    class Enseignant {
        -int id
        -string nom
        -string prenom
        -string grade
        -string uidRfid
        -string qrCodeData
        +getNomComplet() string
    }
    class Cours {
        -int id
        -string code
        -string intitule
        -string niveau
        -int semestre
        -int credits
        -int nbHeures
        +assignerEnseignant()
        +calculerHeuresEffectuees() int
    }
    class Salle {
        -int id
        -string nom
        -int capacite
        +estDisponible() bool
    }
    class Seance {
        -int id
        -date date
        -time heureDebut
        -time heureFin
        -string type
        -string statut
        +demarrerSeance()
        +terminerSeance()
        +estEnCours() bool
    }
    class Presence {
        -int id
        -datetime heureEntree
        -datetime heureSortie
        -string modeEntree
        -string modeSortie
        -string statut
        -bool sortieAnticipee
        -string sortieAnticipeeType
        +enregistrerEntree()
        +enregistrerSortie()
        +calculerStatut()
    }

    Filiere "1" --> "0..*" Etudiant : regroupe
    Filiere "1" --> "0..*" Etudiant : possède
    Filiere "0..1" --> "0..*" Options : possède
    Filiere "0..1" --> "0..*" Cours : propose
    Options "0..1" --> "0..*" Etudiant : spécialise
    Options "0..1" --> "0..*" Cours : cible
    Options "1" --> "0..*" Etudiant : regroupe
    Options "1" --> "0..*" Cours : spécialise
    Enseignant "0..1" --> "0..*" Cours : dispense
    Cours "1" --> "0..*" Seance : planifie
    Salle "1" --> "0..*" Seance : accueille
    Options "0..1" --> "0..*" Seance : concerne
    Etudiant "0..1" --> "0..*" Presence : effectue
    Enseignant "0..1" --> "0..*" Presence : émarge
    Seance "1" *-- "0..*" Presence : enregistre
    Cours "0..*" --> "0..*" Seance : participe
```

## Récapitulatif des associations

| De | Vers | Multiplicité | Verbe | Source (entité) |
|---|---|---|---|---|
| Filiere | Etudiant | 1 → 0..* | regroupe | `Etudiant.filiere` (non-null) |
| Filiere | Options | 0..1 → 0..* | possède | `Options.filiere` (null) |
| Filiere | Cours | 0..1 → 0..* | propose | `Cours.filiere` (null) |
| Options | Etudiant | 0..1 → 0..* | spécialise | `Etudiant.options` (null) |
| Options | Cours | 0..1 → 0..* | cible | `Cours.options` (null) |
| Enseignant | Cours | 0..1 → 0..* | dispense | `Cours.enseignant` (null) |
| Cours | Seance | 1 → 0..* | planifie | `Seance.cours` (non-null) |
| Salle | Seance | 1 → 0..* | accueille | `Seance.salle` (non-null) |
| Options | Seance | 0..1 → 0..* | concerne | `Seance.option` (null) |
| Etudiant | Presence | 0..1 → 0..* | effectue | `Presence.etudiant` (null) |
| Enseignant | Presence | 0..1 → 0..* | émarge | `Presence.enseignant` (null) |
| Seance | Presence | 1 ◆→ 0..* | enregistre **(composition)** | `Presence.seance` non-null + cascade remove |
| Cours | Seance | 0..* → 0..* | participe (ManyToMany) | `Seance.coursParticipants` |

## Rendre le `.puml` en image (optionnel)

Le fichier `diagramme-classes.puml` (PlantUML) donne le même résultat. Pour l'exporter en PNG/SVG :

- **VS Code** : extension *PlantUML* (jebbs) → `Alt+D` pour l'aperçu.
- **CLI** : `java -jar plantuml.jar diagramme-classes.puml`
- **En ligne** : copier le contenu sur https://www.plantuml.com/plantuml
