# TODO - Fix Options/Filière Linking

## Problème
Dans `MajeursPage.tsx`, les statistiques montrent le bon nombre total d'options, mais lors de l'affichage détaillé d'une filière, aucune option liée n'apparaît.

## Cause
Le backend renvoie les options avec `filiere: { id, nom, code }` mais pas de `filiere_id` directement. Le frontend (`MajeursPage.tsx`, `ProgramsPage.tsx`, `AttendancePage.tsx`, etc.) attend la propriété `filiere_id` pour filtrer les options par filière.

## Plan de Correction
- [x] Analyser le code backend et frontend
- [ ] Modifier `src/Controller/OptionsController.php` pour ajouter `filiere_id` à la réponse
- [ ] Modifier `src/Controller/FiliereController.php` pour ajouter `filiere_id` dans les options imbriquées
- [ ] Vérifier `MajeursPage.tsx` que le filtrage fonctionne correctement

