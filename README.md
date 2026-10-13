# Wura · Maison de Création

L'atelier et application mobile où une idée devient un projet réalisable. Cinq studios : Event & Cérémonies, Brand, Beauty, Money, Carrière.

L'utilisatrice décrit ce qu'elle veut en une phrase. L'application produit un projet complet et modifiable : thème, moodboard, invitation partageable, budget en FCFA, liste de courses, menu, planning, messages, checklist. Pour une marque : positionnement, noms, logo, collection, packaging, plan de lancement. Pour la beauté : profil, routines, looks, ongles, liste de produits, plan de préparation.

## Démarrer

```bash
# API
cd backend
npm install
cp .env.example .env
npm run dev              # http://localhost:3000
npm test                 # 19 tests, aucune clé API requise

# Interface (prototype)
cd ../frontend
python3 -m http.server 5173
```

Sans clé API, le backend tourne en mode maquette. Sans base de données, il stocke en mémoire. `GET /health` annonce les deux modes.

## Contenu

- `frontend/index.html` : application web et mobile PWA complète. Landing, dashboard, cinq studios (Event & Cérémonies, Brand, Beauty, Money, Carrière), projets, créations, page publique d'invitation. Les visuels (moodboards, invitations, logos, packaging, nail art) sont des photos générées dans la palette du projet.
- `backend/` : API TypeScript. Authentification, projets, couche IA à sorties structurées, pages d'invitation publiques. Voir `backend/README.md`.
- `CLAUDE.md` : contexte du projet pour le travail assisté.

## Principe

Le modèle décide, le serveur calcule. Aucun total, aucune quantité, aucun horaire ne sort d'un modèle de langage : il propose des parts et des ratios, l'arithmétique est faite en TypeScript et testée.

L'IA n'est pas une conversation posée à côté de l'application. Elle est dans chaque module, sous forme d'actions qui modifient le projet et qui s'annulent.

## État

Prototype d'interface et API fonctionnels, mais pas encore reliés. Les prochaines étapes sont listées dans `CLAUDE.md`.
