# Wura · Maison de Création : backend

API de l'atelier : authentification, projets, couche IA, pages d'invitation publiques.

Le principe qui structure tout le code : **le modèle décide, le serveur calcule**. Aucun total, aucune quantité, aucun horaire ne sort d'un modèle de langage. Le modèle propose des parts, des ratios et des décalages, l'arithmétique est faite en TypeScript et testée.

## Démarrer

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:3000
npm test             # aucune clé API nécessaire
npm run typecheck
```

Sans `GEMINI_API_KEY`, le serveur démarre en **mode maquette** : un fournisseur factice renvoie des données conformes aux schémas. Sans `DATABASE_URL`, les données vivent en mémoire. Les deux modes sont annoncés sur `GET /health`, jamais silencieux.

Pour la base réelle : créer une base Postgres, y passer `src/store/schema.sql`, renseigner `DATABASE_URL`.

## Architecture

```
src/
  ai/
    schemas.ts        contrats Zod de toutes les sorties de modèle
    client.ts         appel Gemini, sortie JSON contrainte, validation, réparation, journal de coût
    mock.ts           fournisseur factice conforme aux schémas
    orchestrator.ts   brief, modules en parallèle, dérivations, assistant
    prompts/          règles maison + un fichier par studio
  domain/             argent, quantités, progression : le calcul, testé
  store/              interface unique, mémoire ou Postgres
  http/               routes, authentification, limites de débit, erreurs
```

### 1. Lecture de la demande

`POST /projects` reçoit une phrase libre. Un premier appel la transforme en `Brief` validé : studio, type, invitées, budget, devise, palette, ambiance, date, lieu, et ce qui manque. C'est ce qui remplace les expressions régulières du prototype et qui comprend « une quinzaine de copines » ou « 150 mille ».

### 2. Génération par modules

Un module = un appel = un schéma. Ils partent ensemble via `Promise.allSettled`, donc un module qui échoue n'annule pas le projet : son nom atterrit dans `failed[]` et l'interface peut le relancer avec `POST /projects/:id/regenerate`.

Event : thème, moodboard, répartition budgétaire, courses, menu, playlist, activités, déroulé, messages, checklist, invitation.
Brand : stratégie, noms, identité visuelle, produits, packaging, réseaux, plan de lancement.
Beauty : profil, routines, looks, liste de produits, plan de préparation.

### 3. Sorties structurées, vraiment

Chaque appel force un outil dont le schéma JSON est dérivé du schéma Zod (`toJsonSchema`). La réponse est ensuite relue par Zod. Si elle échoue, **une seule** nouvelle tentative avec l'erreur de validation en contexte, puis abandon propre en `502` avec le nom du module. Rien d'invalide n'atteint l'interface.

### 4. Ce que le modèle n'a pas le droit de faire

| Le modèle donne | Le serveur calcule |
| --- | --- |
| des parts de budget (`share`) | les montants, le total, le restant |
| `perGuest` ou `fixed` par article | les quantités selon le nombre d'invitées |
| des décalages en minutes | les horaires réels du déroulé |
| des idées de tâches | la progression en pourcentage |
| des prix unitaires produits | les totaux et le panier moyen |

`derive()` rejoue ces calculs après chaque modification. Changer le budget ou le nombre d'invitées recalcule tout sans rappeler le modèle, donc sans coût et sans latence.

### 5. Assistant : des opérations, pas du texte

`POST /projects/:id/ask` envoie au modèle un **résumé** du projet, pas le projet entier, et impose une réponse de la forme :

```json
{ "reply": "Budget repassé à 100 000 FCFA, toutes les catégories recalculées.",
  "focus": "logistique",
  "ops": [{ "op": "setBudget", "value": 100000 }] }
```

Les opérations sont une liste fermée validée par Zod (`setBudget`, `setGuests`, `setPalette`, `scaleCategory`, `scalePrices`, `trimRoutine`, `regenerate`…). Le serveur les applique, puis recalcule. Un modèle qui inventerait une opération est rejeté avant toute écriture. C'est la différence entre un chatbot posé à côté du produit et un assistant qui agit dessus.

## Routes

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/health` | mode IA et mode stockage |
| POST | `/auth/register`, `/auth/login` | JWT 30 jours, mot de passe haché en bcrypt |
| GET/PUT | `/auth/me`, `/auth/me/prefs` | profil et préférences apprises |
| GET | `/projects` | liste allégée pour le dashboard |
| POST | `/projects` | crée un projet depuis une phrase |
| GET/DELETE | `/projects/:id` | lecture et suppression, cloisonnées par compte |
| PATCH | `/projects/:id` | cases cochées, dépenses réelles, titre, invitation |
| POST | `/projects/:id/ask` | assistant contextuel |
| POST | `/projects/:id/ops` | opérations directes, sans appel modèle |
| POST | `/projects/:id/regenerate` | relance un module |
| GET | `/projects/_usage/recent` | appels, coût, latence, taux de réparation |
| GET | `/public/i/:slug` | page d'invitation, sans compte |
| POST | `/public/i/:slug/rsvp` | réponse d'une invitée, remplit la liste |

Limites de débit : 12 appels modèle par heure et par compte, 20 RSVP par dix minutes et par adresse, 120 écritures par minute.

## Exemple

```bash
TOKEN=$(curl -s localhost:3000/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"shanya@example.com","password":"motdepasse1","name":"Shanya"}' | jq -r .token)

curl -s localhost:3000/projects -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"text":"mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA, chez moi le 18 octobre"}' | jq '.title, .modules.budget.lines'
```

## Tests

`npm test` couvre l'arithmétique du budget y compris quand le modèle propose des parts qui ne font pas 1, le recalcul des quantités, le décalage du déroulé, la conversion Zod vers JSON Schema, la conformité du fournisseur factice sur tous les schémas, le rejet des sorties invalides, le parcours HTTP complet compte → projet → RSVP public → assistant, le cloisonnement entre comptes, et le déclenchement de la limite de débit.

## Ce qui reste à faire

- Génération d'images pour les moodboards et le packaging, avec les scènes vectorielles du prototype en secours.
- Diffusion en flux des modules vers l'interface, pour que l'animation de génération suive les arrivées réelles.
- Export PDF et PNG côté serveur.
- Journalisation des appels dans la table `ai_calls` (le schéma existe, l'écriture est encore en mémoire).
- Jeu d'évaluations sur la qualité des générations, en complément des tests de structure actuels.
