# Wura · Maison de Création

L'atelier et application mobile où une idée devient un projet réalisable. Cinq studios : Event & Cérémonies, Brand, Beauty, Money, Carrière. Contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

L'utilisatrice décrit ce qu'elle veut en une phrase ou explore l'un des 5 studios. L'application produit un projet complet et modifiable : thème, moodboard photographique, invitation partageable avec RSVP en direct, budget calculé au franc près, devis PDF pro, liste de courses, menu, planning, messages, checklist. Pour une marque : positionnement, noms, logo, collection, packaging, plan de lancement et mini-site Link-in-Bio. Pour la beauté : diagnostic, routines peaux noires et métissées, soins afro 3C-4C, nail art personnalisé. Pour la carrière : CV et lettre de motivation en PDF, préparation et pitch d'entretien. Pour les finances : budget 50/30/20, rentabilité micro-business et challenge d'épargne.

## Démarrer

```bash
# 1. API Backend (Node.js / TypeScript)
cd backend
npm install
cp .env.example .env
npm run dev              # http://localhost:3000
npm test                 # 121 tests automatisés (aucune clé requise, mode maquette automatique)
npm run typecheck

# 2. Interface Frontend (Vite + TypeScript vanilla)
cd ../frontend
npm install
npm run dev              # http://localhost:5173
npm run build            # tsc -b && vite build
npm test                 # 14 tests unitaires frontend
npm run typecheck
```

Sans clé `GEMINI_API_KEY`, le backend tourne en mode maquette conforme aux schémas. Sans `DATABASE_URL`, il stocke en mémoire. `GET /health` annonce les modes actifs.

## Architecture & Organisation

- **Tableau de bord ciblé** : saisie spontanée d'idées (texte ou dictée vocale au micro) et mise en avant immédiate de la dernière création en cours (*« Reprendre ma création »*) pour continuer son travail sans distraction.
- **Onglet Studios dédié** : navigation claire vers les 5 univers d'atelier sans doublons sur la page d'accueil.
- **Carnet « Mes créations »** : galerie éditoriale haute couture avec recherche instantanée (titre, studio, ambiance, palette) et actions rapides.
- **Photographies réelles** : les visuels de projet (moodboards, packagings, produits, nail art, visuels réseaux sociaux) sont générés par l'API Google Gemini dans les teintes de la palette choisie.
- **Paiements locaux** : intégration KKiaPay (widget officiel) et Mobile Money manuel (MTN, Moov, Wave) avec espace d'administration de confirmation.

## Règle fondatrice

**Le modèle décide, le serveur calcule.**

Aucun total, aucune quantité, aucun pourcentage de progression, aucun horaire absolu ne sort d'un modèle de langage : il propose des parts, des ratios et des durées relatives ; l'arithmétique exacte est exécutée de façon déterministe dans le domaine TypeScript (`backend/src/domain/`) et couverte par des tests stricts.

L'IA n'est pas un chatbot bavard posé à côté : elle est intégrée dans chaque module sous forme d'actions concrètes, réversibles et auditables.
