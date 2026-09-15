# AI Studio for Girls

Contexte pour Claude Code. Lis ce fichier avant toute modification.

## Ce qu'est le produit

Un atelier en ligne où une utilisatrice arrive avec une idée floue et repart avec un projet monté. Trois studios : Event (événements), Brand (marques), Beauty (routines et looks). Public visé : femmes de 18 à 35 ans, contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

Ce n'est pas un chatbot. L'IA est intégrée dans chaque module sous forme d'actions, pas dans une barre de conversation. Si une évolution ramène une interface de chat au centre, elle va contre l'intention du produit.

## État réel du dépôt

| Partie | État |
| --- | --- |
| `frontend/index.html` | Prototype complet en un seul fichier, HTML et JavaScript sans dépendance. Génération simulée localement, aucun appel réseau. |
| `backend/` | API réelle en TypeScript. Compile, 19 tests passent. Couche IA branchée sur l'API Anthropic, avec un fournisseur factice quand la clé manque. |
| Liaison des deux | Pas faite. C'est le chantier suivant. |

## Commandes

```bash
cd backend && npm install
npm run dev        # http://localhost:3000
npm test           # 19 tests, aucune clé API requise
npm run typecheck

cd ../frontend && python3 -m http.server 5173   # puis ouvrir index.html
```

Sans `ANTHROPIC_API_KEY` le backend tourne en mode maquette, sans `DATABASE_URL` il stocke en mémoire. Les deux modes sont annoncés sur `GET /health`.

## Règle d'architecture qui ne se négocie pas

**Le modèle décide, le serveur calcule.**

Le modèle renvoie des parts de budget, des ratios par invitée, des décalages en minutes. Jamais un total, jamais une quantité, jamais un horaire absolu, jamais un pourcentage de progression. Toute l'arithmétique vit dans `backend/src/domain/` et est couverte par des tests.

Si tu ajoutes un module, respecte cette frontière : un schéma Zod pour la partie créative, une fonction déterministe pour la partie chiffrée.

## Conventions

- Toute l'interface et tous les textes générés sont en français.
- Pas de tiret cadratin. Virgule, deux-points ou point médian.
- TypeScript strict côté backend. Pas de `any` sauf sur les structures JSON dynamiques déjà typées loosely (`Project.modules`).
- Toute sortie de modèle passe par un schéma Zod avant d'exister. Aucune donnée non validée n'atteint l'interface.
- L'assistant renvoie des opérations d'une liste fermée (`PatchOpSchema`), jamais du texte appliqué directement.
- Les nouveaux visuels sont dessinés en SVG à partir de la palette du projet, jamais des images de banque figées.
- Identité visuelle : crème `#FCF8F6`, blush `#F1DED7`, bois de rose `#B9837A`, prune `#3A2A2D`. Polices Fraunces pour les titres, Instrument Sans pour le texte.

## Carte du code

```
frontend/index.html          prototype complet
  PALETTES, STUDIOS          données de référence
  generateProject/Brand/Beauty  génération simulée
  FX                         actions IA intégrées aux modules
  invSVG, scene, logoSVG, nailSVG   visuels générés
  Panel/PanelBrand/PanelBeauty     rendu des zones

backend/src/
  ai/schemas.ts              contrats Zod de toutes les sorties
  ai/client.ts               appel Anthropic, outil forcé, validation, réparation, coût
  ai/mock.ts                 fournisseur factice conforme aux schémas
  ai/orchestrator.ts         brief, modules en parallèle, derive(), assistant
  ai/prompts/                règles maison et un fichier par studio
  domain/                    argent, quantités, progression
  store/                     interface unique, mémoire ou Postgres
  http/                      routes, JWT, limites de débit, erreurs
```

## Chantier suivant, dans l'ordre

1. **Brancher le frontend sur l'API.** Remplacer les fonctions `generate*` locales par des appels à `POST /projects`, `POST /projects/:id/ops`, `PATCH /projects/:id`. Les actions du registre `FX` correspondent déjà une à une aux opérations validées par `PatchOpSchema`.
2. **Extraire le frontend en vrai projet.** Le fichier unique a rempli son rôle de maquette. Vers du React ou du Vite, en gardant les fonctions de génération SVG telles quelles.
3. **Diffusion en flux des modules**, pour que l'animation de génération suive les arrivées réelles.
4. **Génération d'images** pour les moodboards et le packaging, avec les scènes SVG en secours.
5. **Écrire les appels dans la table `ai_calls`** (le schéma SQL existe, l'écriture est encore en mémoire).
6. **Jeu d'évaluations** sur la qualité des générations : budget cohérent, quantités proportionnelles, ton respecté. Les tests actuels vérifient la structure, pas la pertinence.

## À ne pas faire

- Ne pas réintroduire une barre de conversation flottante.
- Ne pas faire calculer des totaux ou des quantités par le modèle.
- Ne pas afficher une sortie de modèle qui n'a pas passé la validation.
- Ne pas remplacer les visuels générés par des images de banque sans solution de secours.
- Ne pas présenter Beauty Studio comme un outil de diagnostic médical. Conseil et organisation uniquement.
