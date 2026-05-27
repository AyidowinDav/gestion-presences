# GASAprésences — Système de Gestion des Présences

## Structure du projet

```
gestion-presences/
├── backend/      Symfony 7 — API REST + base de données MySQL
└── frontend/     React + Vite + TypeScript — Interface utilisateur
```

## Installation et Démarrage

### Backend (Symfony)

```bash
cd backend
composer install
```

Configure la base de données dans `backend/.env` :
```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/gestion_presence2"
```

```bash
php bin/console doctrine:migrations:migrate
symfony server:start
# API disponible sur http://127.0.0.1:8000
```

### Frontend (React/Vite)

```bash
cd frontend
npm install
npm run dev
# Application disponible sur http://localhost:5173
```

### Accès à l'application

- **Backend API** : http://127.0.0.1:8000/api
- **Frontend** : http://localhost:5173

### Identifiants de test

- **Email** : admin@gestion.presence
- **Mot de passe** : admin123

## Problèmes courants

### Database does not exist
Solution : refaire l'étape 4 de création de base de données

### Migrations absentes
```bash
php bin/console make:migration
php bin/console doctrine:migrations:migrate
```

## Fonctionnalités

### Backend
- API RESTful complète
- Authentification JWT
- Gestion des entités : Étudiants, Enseignants, Filières, Salles, Cours, Séances, Présences
- Base de données MySQL/MariaDB avec Doctrine

### Frontend
- Interface React/TypeScript moderne
- Dashboard avec statistiques
- CRUD complet pour toutes les entités
- Design responsive avec Tailwind CSS
- Formulaires avec validation

## Architecture

```
gestion_presence/
src/                    # Backend Symfony
  Controller/          # Contrôleurs API
  Entity/             # Entités Doctrine
  Repository/         # Repositories
  Service/            # Services métier
  config/            # Configuration

Applicationdegestiondesprsences-main/  # Frontend React
  src/
    app/
      components/     # Composants React
      pages/         # Pages principales
      services/      # Services API
```

## Développement

### Backend
```bash
# Créer une nouvelle migration
php bin/console make:migration

# Vider le cache
php bin/console cache:clear

# Charger les fixtures
php bin/console doctrine:fixtures:load
```

### Frontend
```bash
# Build de production
npm run build

# Preview du build
npm run preview
```

## Fonctionnalités Complètes

### 📊 Dashboard Principal
- **Statistiques en temps réel** : Total étudiants, enseignants, cours, séances du jour
- **Graphiques interactifs** : Visualisation des données avec charts
- **Activités récentes** : Historique des dernières présences
- **Navigation rapide** : Accès direct à tous les modules

### 👥 Gestion des Étudiants
- **CRUD complet** : Créer, lire, modifier, supprimer des étudiants
- **Filtres avancés** : Par nom, matricule, niveau, filière, option
- **Visualisation détaillée** : Informations complètes avec onglets
- **Formulaire d'ajout** : Validation avancée avec matricule unique
- **Formulaire de modification** : Pré-remplissage avec données existantes
- **Import/Export** : Gestion des données en masse

### 👨‍🏫 Gestion des Enseignants
- **CRUD complet** : Gestion complète du personnel enseignant
- **Informations détaillées** : Nom, email, téléphone, spécialité
- **Affectation de cours** : Lien avec les cours enseignés
- **Visualisation détaillée** : Profil complet avec historique
- **Validation des emails** : Format et unicité vérifiés

### 🎓 Gestion des Filières et Options
- **Système hiérarchique** : Filières → Options
- **CRUD filières** : Nom, code, responsable, description
- **CRUD options** : Rattachées aux filières parentes
- **Interface dépliable** : Vue arborescente intuitive
- **Gestion des responsables** : Email et informations de contact

### 🏫 Gestion des Salles
- **CRUD complet** : Gestion des espaces d'enseignement
- **Informations détaillées** : Nom, capacité, équipements, localisation
- **Statut des salles** : Disponible/occupée/maintenance
- **Visualisation détaillée** : Planning et historique d'utilisation

### 📚 Gestion des Cours
- **CRUD complet** : Catalogue des matières
- **Affectation enseignants** : Lien avec le personnel
- **Informations complètes** : Code, description, volume horaire
- **Visualisation détaillée** : Liste des séances associées

### 📅 Gestion des Séances
- **CRUD complet** : Planning des cours
- **Informations temporelles** : Date, heure, durée
- **Affectation ressources** : Salle, enseignant, groupe
- **Visualisation détaillée** : Liste des présences par séance

### ✅ Gestion des Présences
- **Suivi en temps réel** : Pointage RFID/QR Code
- **Historique complet** : Toutes les présences enregistrées
- **Filtres multiples** : Par étudiant, cours, date, statut
- **Visualisation détaillée** : Informations complètes de présence
- **Statistiques de présence** : Taux par étudiant/cours

### 📈 Rapports et Statistiques
- **Génération de rapports** : Export PDF/Excel
- **Statistiques avancées** : Taux de présence, tendances
- **Filtres personnalisés** : Périodes, groupes, cours
- **Visualisations graphiques** : Charts et diagrammes

### 📱 Simulator RFID
- **Interface de test** : Simulation de pointage RFID
- **Génération QR Codes** : Création pour les étudiants
- **Tests de présence** : Validation du système de pointage
- **Logs en temps réel** : Historique des simulations

## API Endpoints

### Authentification
```
POST /api/login              # Connexion
POST /api/logout             # Déconnexion
GET  /api/user/profile      # Profil utilisateur
```

### Étudiants
```
GET    /api/students        # Liste des étudiants
POST   /api/students        # Ajouter un étudiant
GET    /api/students/{id}   # Détails étudiant
PUT    /api/students/{id}   # Modifier étudiant
DELETE /api/students/{id}   # Supprimer étudiant
```

### Enseignants
```
GET    /api/teachers        # Liste des enseignants
POST   /api/teachers        # Ajouter un enseignant
GET    /api/teachers/{id}   # Détails enseignant
PUT    /api/teachers/{id}   # Modifier enseignant
DELETE /api/teachers/{id}   # Supprimer enseignant
```

### Filières
```
GET    /api/filieres        # Liste des filières
POST   /api/filieres        # Ajouter une filière
GET    /api/filieres/{id}   # Détails filière
PUT    /api/filieres/{id}   # Modifier filière
DELETE /api/filieres/{id}   # Supprimer filière
```

### Options
```
GET    /api/options         # Liste des options
POST   /api/options         # Ajouter une option
GET    /api/options/{id}    # Détails option
PUT    /api/options/{id}    # Modifier option
DELETE /api/options/{id}    # Supprimer option
```

### Salles
```
GET    /api/rooms           # Liste des salles
POST   /api/rooms           # Ajouter une salle
GET    /api/rooms/{id}      # Détails salle
PUT    /api/rooms/{id}      # Modifier salle
DELETE /api/rooms/{id}      # Supprimer salle
```

### Cours
```
GET    /api/courses         # Liste des cours
POST   /api/courses         # Ajouter un cours
GET    /api/courses/{id}    # Détails cours
PUT    /api/courses/{id}    # Modifier cours
DELETE /api/courses/{id}    # Supprimer cours
```

### Séances
```
GET    /api/sessions        # Liste des séances
POST   /api/sessions        # Ajouter une séance
GET    /api/sessions/{id}   # Détails séance
PUT    /api/sessions/{id}   # Modifier séance
DELETE /api/sessions/{id}   # Supprimer séance
```

### Présences
```
GET    /api/attendances     # Liste des présences
POST   /api/attendances     # Ajouter une présence
GET    /api/attendances/{id} # Détails présence
PUT    /api/attendances/{id} # Modifier présence
DELETE /api/attendances/{id} # Supprimer présence
```

### Dashboard
```
GET    /api/dashboard/stats  # Statistiques principales
```

## Support

Pour toute question ou problème, consultez la documentation ou ouvrez une issue sur le dépôt.
