# TODO - Règle métier : Filière → au moins une option

## Plan approuvé (oui)

### Étape 1 — Analyse & corrections DB
- [ ] Vérifier les migrations existantes liées à `options_id` et au schéma des tables.
- [ ] Créer une nouvelle migration Doctrine pour rendre `ETUDIANT.options_id` NOT NULL et `COURS.options_id` NOT NULL.
- [ ] Ajuster la contrainte FK (`ON DELETE ...`) pour refléter “option obligatoire”.

### Étape 2 — Validation applicative “Filière ne peut pas être créée sans option”
- [ ] Mettre à jour `FiliereController` (POST) pour refuser la création d’une filière sans options.
- [ ] Vérifier aussi les endpoints d’édition (si présents) et les messages d’erreur.

### Étape 3 — Cohérence Doctrine & sécurité runtime
- [ ] Nettoyer les types/initialisations dans les entités (ex: `Etudiant::getOptions()`).
- [ ] S’assurer que toutes les liaisons option ↔ filière ↔ etudiant/cours sont strictes côté code.

### Étape 4 — Filtres API : Filière → Option → Niveau
- [ ] Mettre à jour `EtudiantController` (et `CoursController`, `PresenceController`) pour imposer la chaîne de filtres.
- [ ] Empêcher les réponses incohérentes (ex: filière donnée mais étudiants d’autres options).

### Étape 5 — Formulaires & React
- [ ] Mettre à jour les formulaires Symfony si nécessaire (options obligatoires et filtrage par filière).
- [ ] Mettre à jour les pages React (Students/Courses/Attendance + composants de formulaires) pour forcer le workflow Filière→Option→Niveau.

### Étape 6 — MCD/MLD/UML/Docs
- [ ] Mettre à jour `mld.txt`.
- [ ] Mettre à jour les fichiers dans `docs/` (MCD, MLD, diagramme UML, recap des modifications, relations).

### Étape 7 — Fixtures & Tests
- [ ] Mettre à jour `TestDataFixtures.php` pour ne jamais créer une filière sans option.
- [ ] Mettre à jour tests unitaires/intégration.
- [ ] Exécuter `phpunit` et vérifier la compilation front (optionnel).

