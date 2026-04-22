# Plan pour corriger les pages blanches dans l'application de gestion des présences

## Étape 1: Diagnostics et serveurs [EN COURS]
- [x] Analyser structure fichiers (main.tsx, App.tsx, routes.tsx, api.ts, StudentsPage.tsx, DashboardLayout.tsx)
- [ ] Vérifier erreurs console/network (attendre infos utilisateur)
- [ ] Confirmer serveurs démarrés (Symfony + Vite)

## Étape 2: Démarrer les serveurs
```
# Terminal 1 - Backend Symfony
symfony serve -d

# Terminal 2 - Frontend Vite dev
cd "Applicationdegestiondesprsences-main"
npm install
npm run dev
```

## Étape 3: Corrections code (après diagnostics)
- [ ] Ajouter ErrorBoundary dans App.tsx
- [ ] Corriger API_BASE_URL dans api.ts (vers /api)
- [ ] Ajouter guards auth dans routes.tsx
- [ ] Configurer Symfony pour servir API correctement

## Étape 4: Tests
- [ ] Tester login et pages protégées
- [ ] Vérifier console/network sans erreurs
- [ ] Build prod si nécessaire

**Prochaine action: Lancer les commandes de démarrage des serveurs.**

