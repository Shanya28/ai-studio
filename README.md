# Wura · Maison de Création

L'application où une idée devient une marque. Contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

L'utilisatrice décrit ce qu'elle veut vendre en une phrase. Wura prépare une marque complète et modifiable : positionnement, noms et slogans, logo et couleurs, collection avec prix conseillés, packaging, contenu Instagram, plan de lancement, devis PDF, et une boutique à partager sur WhatsApp.

## Démarrer

```bash
# 1. API Backend (Node.js / TypeScript)
cd backend
npm install
cp .env.example .env
npm run dev              # http://localhost:3000
npm test                 # 79 tests automatisés (aucune clé requise, mode maquette automatique)
npm run typecheck

# 2. Interface Frontend (Vite + TypeScript vanilla)
cd ../frontend
npm install
npm run dev              # http://localhost:5173
npm run build            # tsc -b && vite build
npm test                 # 15 tests unitaires frontend
npm run typecheck
```

Sans clé `GEMINI_API_KEY`, le backend tourne en mode maquette conforme aux schémas. Sans `DATABASE_URL`, il stocke en mémoire. `GET /health` annonce les modes actifs.

## Architecture & Organisation

- **Trois écrans** : Accueil (où l'on crée), Mes projets, Profil.
- **Parcours guidé** : une marque s'ouvre une étape à la fois (identité, vendre, lancer), « Tout voir » rend les onglets.
- **Photographies générées** : ambiance, packaging, produit et visuel Instagram par l'API Google Gemini, dans les couleurs de la marque.
- **Paiements locaux** : intégration KKiaPay (widget officiel) et Mobile Money manuel (MTN, Moov, Wave) avec espace d'administration de confirmation.

## Règle fondatrice

**Le modèle décide, le serveur calcule.**

Aucun total, aucune quantité, aucun pourcentage de progression ne sort d'un modèle de langage : il propose ; l'arithmétique exacte est exécutée de façon déterministe dans le domaine TypeScript (`backend/src/domain/`) et couverte par des tests stricts.

L'IA n'est pas un chatbot bavard posé à côté : elle est intégrée dans chaque module sous forme d'actions concrètes, réversibles et auditables.
