# Wura

Contexte pour Claude Code. Lis ce fichier avant toute modification.

## Ce qu'est le produit

Un atelier en ligne où une utilisatrice décrit ce qu'elle veut vendre et repart avec une marque : positionnement, noms et slogans, logo et couleurs, collection avec prix conseillés, packaging, contenu Instagram, plan de lancement et une boutique à partager sur WhatsApp. Public visé : femmes de 18 à 35 ans, contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

**Décision de l'opératrice, 29 décembre 2026 : Wura ne fait plus que les marques.** Les studios Event (et ses cérémonies), Beauty, Carrière et Money ont été supprimés du code, jugés sans vrai impact. Ne pas les reproposer. Leur code reste dans l'historique git (`ad3906a`, dernier commit avant suppression). `Project.studio` vaut toujours `"brand"` et `store/live.ts` (`LIVE_STUDIO`) filtre toutes les lectures : un ancien projet encore en base n'apparaît nulle part et son lien public répond 404. `backend/scripts/purge-old-studios.ts` les efface pour de bon (essai à blanc par défaut, `--effacer=<nombre exact>` pour agir) : **c'est l'opératrice qui le lance**, jamais Claude, après une sauvegarde Neon et la mise en ligne.

Ce n'est pas un chatbot. L'IA est intégrée dans chaque module sous forme d'actions, pas dans une barre de conversation. Si une évolution ramène une interface de chat au centre, elle va contre l'intention du produit.

## État réel du dépôt

| Partie | État |
| --- | --- |
| `frontend/` | Vrai projet Vite + TypeScript vanilla (pas de framework). Branché sur l'API : auth JWT, création de projet en flux, actions IA de module, assistant, éditions manuelles, boutique publique, liste des projets avec recherche. 16 tests unitaires. |
| `backend/` | API réelle en TypeScript. Compile, 83 tests passent. Couche IA entièrement sur l'API Gemini de Google, une seule clé : Gemini 3.8 Flash (texte) et Gemini 3.1 Flash Image (photos), avec un fournisseur factice quand la clé manque. Chaque appel, texte ou photo, est écrit avec son coût dans `ai_calls` quand le stockage est Postgres. Un jeu d'évaluations (`npm run eval`) juge la pertinence des générations, pas seulement leur structure. |
| Liaison des deux | Faite, diffusion en flux comprise : l'écran de génération suit les modules au fur et à mesure qu'ils arrivent, plus une attente chronométrée. |

## Commandes

```bash
cd backend && npm install
npm run dev        # http://localhost:3000
npm test           # 83 tests, aucune clé API requise (le script vide lui-même GEMINI_API_KEY :
                   #   sinon chaque exécution paierait des dizaines de projets et de photos réels)
npm run eval        # jeu d'évaluations de pertinence, voir plus bas (texte seulement, IMAGE_GENERATION=off)
npm run typecheck

cd ../frontend && npm install
npm run dev         # http://localhost:5173, nécessite le backend sur :3000
npm run build        # tsc -b && vite build
npm run typecheck
npm test            # 16 tests unitaires frontend
npm run apercu      # lance backend + frontend en mode sûr (maquette, mémoire, aucun email, quel que
                    #   soit backend/.env : rien de facturé, la prod jamais touchée) ; l'opératrice
                    #   ouvre localhost:5173/telephone dans le Simple Browser de VS Code, à côté du
                    #   code (cadre de téléphone, dev/phonePreview.ts, servi par vite dev seulement)
```

Sans `GEMINI_API_KEY` le backend tourne en mode maquette et aucune photo n'est générée (chaque case affiche « Photo non générée »), sans `DATABASE_URL` il stocke en mémoire, `IMAGE_GENERATION=off` coupe les seules photos. Les modes sont annoncés sur `GET /health`. La clé doit venir d'un projet Google Cloud **à facturation activée** : sur le palier gratuit, Google peut utiliser le contenu envoyé pour améliorer ses produits.

## Règle d'architecture qui ne se négocie pas

**Le modèle décide, le serveur calcule.**

Le modèle renvoie des propositions : textes, prix conseillés, étapes. Jamais un total, jamais une moyenne, jamais un pourcentage de progression. Toute l'arithmétique vit dans `backend/src/domain/` et est couverte par des tests.

Si tu ajoutes un module, respecte cette frontière : un schéma Zod pour la partie créative, une fonction déterministe pour la partie chiffrée.

## Conventions

- Des mots simples, qui disent ce que l'appli produit (« un nom et un slogan », « les prix de ta collection »), jamais de formules creuses (« logos d'orfèvre », « artisanat moderne ») ni de promesse que le code ne tient pas (pas de « logo vectoriel », pas de « cagnotte MoMo » : on suit les cotisations, on n'encaisse rien).
- Écran d'un projet (`views/project.ts`) : la photo en plein écran (`.tt`), nom et slogan en bas à gauche, à droite Partager, Ajuster, Boutique et « Plus » (`.p-more`) ; sur les autres étapes ou onglets, une barre fine avec les mêmes boutons (`.tt-bar`). « Ajuster » s'ouvre en bas (`.tt-sheet`). Mes projets : photos collées, trois par ligne (`.tt-grid`). Profil : trois chiffres vrais (marques, produits, photos), jamais d'abonnés inventés. Un seul indicateur d'avancement. La description et la grande photo (`Cover`) ne s'affichent que sur le premier onglet ; un titre de section (`H`) ne porte de sous-titre que s'il donne un chiffre ou une consigne utile (« surchargé, trop de textes »). **Rien d'affiché sans utilité pour elle** (29 décembre 2026, « des infos inutiles pour créer sa marque ») : positionnement, cible, promesse, différence, personnalité, valeurs, polices, codes couleur, ordre du déballage, panier moyen, calendrier Instagram et notes ne s'affichent plus. Toujours générés et gardés en base pour l'instant, à arrêter de générer si personne ne les réclame. Le gratuit est donc « les noms et les slogans » (Tarifs, CGU, écran verrouillé). Le slogan se choisit (`PATCH` clé `tagline`, le choisi passe en `taglines[0]` et survit à « Autres noms »). « Revenir en arrière » (`views/history.ts`, menu Plus) remplace le Récapitulatif. Quatre onglets (`lib/zones.ts`) : Marque, Produits, Boutique, Lancement ; l'essentiel visible, le reste replié par `fold()` (`lib/fold.ts`).
- **Parcours guidé** (`lib/guide.ts`, « quelqu'un qui veut créer sa marque n'y connaît rien, notre appli ne doit pas l'embrouiller ») : un projet s'ouvre sur une étape à la fois, sept en tout (`STEPS`), en trois parties affichées en pastilles (Ton identité, Vendre, Lancer). « Tout voir » rend les onglets, « Suivre les étapes » (menu Plus) relance. L'avancement est dans `prefs.guide` (par projet, -1 = onglets), jamais dans `p.checked`. Les étapes de mission (`lib/missions.ts`) citent les noms d'onglets.
- **Se repérer sans explication** (revue du 30 décembre 2026) : pendant les étapes la barre ne garde que « Plus » (Partager, Ajuster et Voir ma boutique y sont) ; « Suivant » reste à l'écran (`.guide-nav`, sticky : ne jamais remettre `overflow-x:hidden` sur `body`, `#root` ou `.shell`, ni `scroll-behavior:smooth` sur `html`, qui faisait arriver au milieu de l'étape suivante) ; un onglet s'ouvre sur son début ; les messages s'affichent en haut ; « Mon avis » défile avec la page sur téléphone au lieu de se poser sur les boutons ; un bouton qui refait des photos dit qu'il travaille (`waiting`, events.ts). Dans Boutique, le numéro WhatsApp vient avant le partage.
- « Des idées pour commencer » (`views/inspirations.ts`, ouvert depuis l'Accueil) : idées écrites par nous et présentées comme telles, jamais « la communauté » ni des résultats obtenus.
- Page Aide (`views/help.ts`) : une personne à joindre sur WhatsApp et une seule phrase, « Wura n'encaisse jamais d'argent pour toi ». Ni FAQ, ni vidéo : un écran qui a besoin d'explication se corrige.
- Un nom proposé n'est jamais dit « libre » ou « disponible » : Wura ne le vérifie pas (écrit dans les CGU).

- Toute l'interface et tous les textes générés sont en français.
- Pas de tiret cadratin. Virgule, deux-points ou point médian.
- Aucun emoji, ni dans l'interface (icônes en SVG ou texte plutôt qu'un pictogramme), ni dans les textes générés par le modèle (voir HOUSE_RULES, backend/src/ai/prompts/common.ts).
- TypeScript strict côté backend et côté frontend. Pas de `any` sauf sur les structures JSON dynamiques déjà typées loosely (`Project.modules`).
- Toute sortie de modèle passe par un schéma Zod avant d'exister. Aucune donnée non validée n'atteint l'interface.
- L'assistant renvoie des opérations d'une liste fermée (`PatchOpSchema`), jamais du texte appliqué directement.
- Tous les visuels d'un projet sont des photos générées (API Gemini, voir « Images ») dans les couleurs de la palette du projet : ambiance de marque, packaging, produit, visuel Instagram. Jamais une image de banque, jamais un dessin de remplacement : une photo absente s'affiche « Photo non générée » avec un bouton Régénérer (`frontend/src/lib/photo.ts`). Seules exceptions en SVG : les icônes d'interface et le conteneur typographique du logo (`frontend/src/lib/cards.ts`), qui pose du texte net sur la photo (héritage de FLUX, qui n'écrivait pas ; Gemini sait écrire, voir « Chantier suivant »).
- Identité visuelle, décision de l'opératrice du 29 décembre 2026 : toute l'appli à la manière de TikTok, noir et blanc avec le doré `#E3B04B` (`--or`) pour l'action importante. Jamais les couleurs ni le logo de TikTok (rose vif et bleu écartés : on croirait que Wura lui appartient). Noir par défaut, blanc au choix dans Profil (`lib/theme.ts`, clé `wura_look`), pas de troisième affichage. Texte noir sur le doré, jamais blanc. Titres en Instrument Sans gras (`--titre`) ; Fraunces reste pour les logos et les boutiques (`.bb-*`), qui gardent les couleurs de chaque marque.

## Carte du code

```
frontend/src/
  types.ts                    miroir du type Project du backend, états UI
  state.ts                    état global, subtitleOf, resetDraft, applyPrefs,
                               go()/render via un binding renderFn (évite le cycle avec render.ts)
  render.ts                   dispatch des vues selon state.view
  events.ts                   écouteurs délégués sur document, assistant (sendAI)
  fx.ts                       registre FX : chaque action appelle /ops ou /regenerate
  lib/api.ts                  appel fetch authentifié vers le backend
  lib/photo.ts                photoUrl/photo : la photo générée d'un projet par clé, ou la case « non générée »
  lib/cards.ts                logoCard : texte posé sur la photo de fond ; BRAND_PHOTO, photo fixe de l'appli
  lib/palettes.ts, lib/zones.ts   données de référence
  panels/brand.ts             rendu des quatre onglets
  views/                       une vue par écran (landing, auth, dashboard, create, project, public, ...)

backend/src/
  ai/schemas.ts              contrats Zod de toutes les sorties
  ai/client.ts               appel Gemini (generateContent, JSON contraint par schéma), validation, réparation, coût
  ai/mock.ts                 fournisseur factice conforme aux schémas
  ai/images.ts               generateImage() (API Gemini, Gemini 3.1 Flash Image), prompts,
                               imagePlan() : les photos d'un projet, attachImages() en parallèle
  ai/orchestrator.ts         brief, modules en parallèle, derive(), assistant, createProjectStreaming()
  ai/prompts/                règles maison (common.ts), brief, marque, assistant
  domain/                    argent, prix, accès, progression, photos produits
  store/                     interface unique, mémoire ou Postgres, recordAiCall() (no-op en mémoire)
  http/                      routes, JWT, limites de débit, erreurs
  scripts/generate-static-images.ts   photos fixes de l'interface (accueil, palettes) générées une fois et commitées dans frontend/public/images

evals/                       jeu d'évaluations de pertinence (npm run eval), distinct de tests/
  cases.ts                   demandes représentatives, deux marques, deux ambiances
  guardrails.ts              vérifications déterministes sur une vraie génération de bout en bout
                               (noms distincts, prix positifs et variés, ...)
  judge.ts                   jugement du modèle (cohérence, ton) : actif seulement avec une clé Gemini
  run.ts                     lance les deux, imprime un rapport, code de sortie non nul si un
                               garde-fou déterministe échoue (les notes du juge restent indicatives)
```

`POST /projects` reste synchrone (utilisé tel quel par les tests et par tout appelant qui veut juste le résultat final). `POST /projects/stream` fait la même création mais répond en NDJSON, un événement `{type:"project"}` dès que le brief est lu, un `{type:"module", name}` à chaque module qui arrive, un `{type:"done"}` à la fin. `frontend/src/lib/api.ts` (`apiStream`) et `frontend/src/views/create.ts` (`submitCreate`) sont les seuls consommateurs ; `frontend/src/views/generating.ts` fait avancer une seule barre et une ligne d'étape selon l'état réel plutôt qu'un minutage fixe (plus de grille de cartes par module depuis le 2 décembre 2026, jugée mélangée).

**Images.** `ai/images.ts` appelle l'API Gemini (`generateContent` sur `GEMINI_IMAGE_MODEL`, par défaut `gemini-3.1-flash-image`, « Nano Banana »), `responseModalities: ["IMAGE"]` et `imageConfig` (`aspectRatio`, `imageSize` "512" ou "1K"), avec la même `GEMINI_API_KEY` que les textes. Choisi le 28 septembre 2026 à la place de Cloudflare Workers AI (FLUX.2 klein) : le quota gratuit Cloudflare tombait souvent, et FLUX ne savait ni écrire ni retoucher une photo fournie. Facturé à l'image, sans palier gratuit : 0,045 $ en 512, 0,067 $ en 1K (tarifs relevés le 28 septembre 2026, table `IMAGE_PRICE`). Chaque photo porte le filigrane SynthID.

`imagePlan(p)` déduit les photos d'une marque des modules texte présents : `packaging` (1024), `product`, `social`, `brand` (ambiance, fond des trois concepts de logo). Environ 0,20 $ de photos par marque. Les prompts traduisent la clé de palette en couleurs (`paletteWords`) et restent formulés positivement (« surfaces unies, étiquettes vierges »), écrits pour FLUX qui ne comprenait pas les négations. `attachImages(p)` génère en parallèle celles qui manquent dans `modules.images` et pose `null` sur refus (quota, panne, filtre, clé absente) sans jamais retenter seul ni faire échouer le projet. En flux, elles arrivent comme un seul module `images` après les textes. Régénérer un module texte refait les photos qui en dépendent (`IMAGE_KEYS_BY_MODULE`), changer de palette (`setPalette`) les refait toutes, et `POST /projects/:id/regenerate` avec `module: "image:<clé>"` n'en refait qu'une (bouton Régénérer d'une case vide ou « Autre photo »). Stockées en URI `data:` dans `modules.images[clé].url` (JPEG ou PNG selon les octets renvoyés), mais **jamais envoyées ainsi** : `presentProject` passe chaque réponse par `withImageLinks` (`http/imageLinks.ts`), qui remplace chaque photo par une adresse relative `/img/<projet>/<clé>-<empreinte>?s=<signature HMAC>`, servie par `http/images.routes.ts` avec un cache d'un an (l'empreinte change avec la photo). Le frontend la préfixe de l'adresse du backend (`assetUrl`, `lib/api.ts`) et réintègre la photo en URI data pour les SVG téléchargés (`inlinePhoto`, `lib/photo.ts`). L'historique ne garde plus de photos. Avant ce changement, cocher une case retéléchargeait le projet avec toutes ses photos.

La facture est celle du compte Google Cloud, partagée par toutes les utilisatrices et par l'appli déployée si elle porte la même clé : `npm test` vide donc `GEMINI_API_KEY` et `npm run eval` coupe les photos (`IMAGE_GENERATION=off`). L'abonnement Google AI Pro de l'opératrice ne paie pas ces appels (usage personnel dans les interfaces Google) ; ses crédits Cloud mensuels, s'ils sont activés sur le projet de la clé, viennent seulement réduire la facture.

Les photos fixes de l'interface (`ui/brand.jpg` pour l'accueil, et la connexion, et un aperçu par palette) sont commitées dans `frontend/public/images` : produites avec le même modèle (`backend/scripts/generate-static-images.ts`), régénérables, pas des images de banque.

**Honnêteté des textes.** La boutique publique, le message WhatsApp et l'image de statut montrent le slogan, la bio, les pièces et les prix, jamais le positionnement ni la cible, qui sont une réflexion interne.

**Journal des appels modèle.** `ai/client.ts` (`onUsage`) signale chaque appel (module, latence, jetons, coût, `userId`) ; `projects.routes.ts` branche ce signal sur `store.recordAiCall()` au démarrage. En Postgres, chaque appel est une ligne dans `ai_calls`. En mémoire, `recordAiCall()` garde les 5 000 derniers appels (pour l'espace de gestion) ; le suivi léger de `GET /projects/_usage/recent` reste servi par le cache en mémoire de `ai/client.ts` (`getUsage()`), qui existait déjà et n'a pas besoin de la base pour un process qui ne persiste rien de toute façon. Les photos y passent aussi (`recordUsage()`, module `image:<clé>`, coût par taille, 0 si Gemini n'a pas renvoyé d'image) : le coût réel d'un projet est mesurable en entier. Un appel texte qui échoue après réparation est journalisé aussi, parce qu'il a été facturé.

**Jeu d'évaluations (`npm run eval`).** Distinct de `npm test` : les tests vérifient qu'une sortie fabriquée à la main respecte un schéma ou un calcul, l'évaluation juge une vraie génération de bout en bout (mode maquette ou modèle réel selon l'environnement) sur la cohérence et le ton. Les garde-fous déterministes (`evals/guardrails.ts`) tournent toujours et font échouer la commande s'ils cassent. Le jugement de pertinence (`evals/judge.ts`, cohérence et ton notés sur 5 par le modèle) ne tourne qu'avec `GEMINI_API_KEY` : sans clé, il est annoncé comme ignoré plutôt que de renvoyer un score fabriqué et trompeur.

## Chantier suivant

La feuille de route initiale (câbler le frontend, l'extraire en projet Vite, diffuser en flux, brancher les images, journaliser les appels, évaluer la pertinence) est terminée. Les priorités suivantes se décident à l'usage plutôt que d'en fabriquer d'avance ; voir « Limites connues côté frontend » ci-dessous pour les manques déjà identifiés.

Chantiers identifiés, non commencés :

- **Texte net directement dans les photos.** Gemini sait écrire : le logo, le packaging et le visuel Instagram pourraient porter leur texte dans la photo plutôt que par le conteneur SVG de `lib/cards.ts`. À tester avant de changer la règle des visuels.

## Authentification, paiement et emails

- **Sécurité, règles posées le 22 octobre 2026 après audit.**
  - `overrides` à la création ne passe que par `pickOverrides()` (orchestrator.ts), une liste fermée : ne jamais revenir à un `...overrides`, qui laissait poser `paidAt`, `userId`, `id`, `link` ou des `modules` non validés.
  - Aucune session avant la confirmation de l'email : `/register` ne renvoie pas de jeton, `/login` d'un compte non confirmé renvoie `requiresVerification` avec un nouveau code, seul `/verify-email` délivre le jeton. `auth()` relit le compte à chaque requête et refuse un compte supprimé, non confirmé, ou un jeton antérieur à `passwordChangedAt` (posé par `updatePassword`, `/me/password` renvoie un jeton neuf).
  - Le code à 6 chiffres exige son email et meurt après 5 essais faux (`MAX_VERIFICATION_ATTEMPTS`). Les 5 derniers codes envoyés restent valables ensemble (`MAX_PENDING_VERIFICATIONS`) : se connecter avant de confirmer renvoie un email, et le premier ne doit pas mourir (retour de test du 25 octobre 2026) ; le compteur d'essais faux est celui de l'adresse, un nouveau code ne le remet pas à zéro. `mockCode` n'est renvoyé qu'en mode maquette hors production.
  - En production (`configProblems`, env.ts), le serveur refuse de démarrer sans `JWT_SECRET` de 32 caractères ou avec KKiaPay sans ses trois clés. Sans `RESEND_API_KEY` ou sans moyen de paiement, il démarre avec un avertissement dans le journal : rien ne s'ouvre (le code n'est jamais affiché en production, le bac à sable ne règle rien en production), la fonction reste juste inactive. `TRUST_PROXY` (1 par défaut en production) donne la vraie IP aux limites de débit.
  - Limites par IP sur `/login`, `/register`, `/verify-email`. `/projects/_usage/recent` est réservé à l'admin.
  - Page publique : lecture limitée par IP, rien sur un projet verrouillé, suffixe du lien sur 10 caractères hexadécimaux.
  - Toute route qui fait appeler Gemini passe par `aiLimit`, `/ops` compris dès qu'une opération est `regenerate`, `setPalette` ou `setTitle` (`aiOpsLimit`). `applyOps` ne régénère qu'une fois par lot.
  - **Coupe-circuit IA** (`budgetExhausted`, ai/client.ts) : au-delà de `AI_DAILY_BUDGET_USD` (10 $ par défaut, 0 = sans plafond) dépensés dans la journée UTC, textes refusés et photos « non générées » jusqu'au lendemain. Rechargé depuis `ai_calls` au démarrage. Un garde-fou, pas la politique de quotas (toujours à décider).
  - Taille d'un projet bornée : 2 000 cases cochées au plus, l'historique ne copie pas les photos.

- **Connexion avec Google** (23 octobre 2026). Bouton officiel de Google (`frontend/src/lib/googleSignIn.ts`), script chargé sur l'écran de connexion seulement, CSP ouverte à `accounts.google.com/gsi/` seulement. Identifiant client public dans `GOOGLE_CLIENT_ID` (Render), lu par le frontend sur `GET /auth/config` ; le code secret du client n'est jamais utilisé. `POST /auth/google` vérifie le jeton lui-même (`http/googleAuth.ts` : clés publiques de Google, émetteur, destinataire, adresse vérifiée), sans bibliothèque Google. Même adresse qu'un compte : même compte. Un compte jamais confirmé à cette adresse voit son mot de passe remplacé avant d'être confirmé (sinon le mot de passe d'une intruse ouvrirait le compte de la vraie propriétaire). Nouveau compte : mot de passe aléatoire, « Mot de passe oublié » pour en choisir un. Pas de SMS : environ 0,2 $ par message vers le Bénin chez Twilio ou Plivo, nom d'expéditeur à enregistrer, numéro à déclarer ; à reconsidérer avec un opérateur local si les emails posent un vrai problème.
- **Mot de passe oublié.** `POST /auth/forgot-password` / `POST /auth/reset-password` (backend/src/http/auth.routes.ts), jeton à usage unique haché en base (`backend/src/domain/passwordReset.ts`, table `password_resets`), jamais stocké en clair. L'email part via `backend/src/email/index.ts` (API Resend, `RESEND_API_KEY`) ; sans clé, le lien est journalisé côté serveur au lieu d'être envoyé (mode maquette, même esprit que l'IA et les images).
- **Suppression de compte.** `DELETE /auth/me` (mot de passe requis en plus du jeton de session), `store.deleteUser()` : cascade Postgres (`on delete cascade`/`set null`, voir schema.sql) reproduite à la main dans `memory.ts`. Bouton dans Profil, sous « Zone dangereuse ».
- **Modèle de prix : on paie le projet, pas l'appli.** Table unique dans `backend/src/domain/pricing.ts`, règle d'accès pure et testée dans `backend/src/domain/billing.ts` (`projectAccess`) : le positionnement et les noms sont gratuits ; la marque complète se débloque à 3 000 FCFA l'unité, ou par l'offre Créatrice (4 900 FCFA par mois, 49 000 par an) qui ouvre tout. Tout est offert jusqu'à `LAUNCH_FREE_UNTIL` (1er mars 2027, repoussé le 29 décembre 2026 parce que KKiaPay n'est pas branché). Un projet est toujours **entièrement généré et sauvegardé** avant paiement : `billing/access.ts` (`presentProject`) retire les modules payants de chaque réponse HTTP (y compris les évènements du flux) tant qu'il est verrouillé, le texte complet n'atteint jamais le réseau ; au règlement (`settlement.ts`, seul endroit qui pose `Project.paidAt`), il revient tel quel, sans regénération. `requireUnlocked` garde régénération, opérations, assistant, édition et restauration (402 `PROJECT_LOCKED`) ; la page publique d'un projet verrouillé répond 404. Plus de « crédits » : la notion a été retirée (grand livre, packs, coût par action), la limite de débit `aiLimit` borne seule l'usage. `payments.kind` accepte encore `credit_pack` pour les lignes historiques.
- **Limites de consommation IA (crédits, quotas, recharges) : pas encore décidées.** Une étude de coûts par action (prix Gemini réels, mesurés dans `ai_calls`) précède tout choix ; ne rien coder avant la décision de l'opératrice, et rendre le coût de chaque action réglable dans une table.
- **Paiement.** Trois modes dérivés de la présence de variables d'environnement (`backend/src/env.ts`, `paymentMode`) : `kkiapay` (`KKIAPAY_SECRET`, avec `KKIAPAY_PUBLIC_KEY` et `KKIAPAY_PRIVATE_KEY`), `momo_manual` (`MOMO_MANUAL_NUMBER`, la cliente paie à la main sur ce numéro puis confirme, `POST /billing/momo/mark-sent`), sinon `sandbox`. **Un paiement KKiaPay n'est jamais cru sur parole** : `/billing/kkiapay/verify` et le webhook relisent la transaction chez KKiaPay avec la clé secrète (`billing/kkiapay-verify.ts`, bac à sable hors production), exigent `SUCCESS` et un montant au moins égal au prix, et `claimWebhookEvent` empêche qu'une transaction paie deux fois. Sans clé secrète, tout est refusé. `x-kkiapay-secret` n'est comparé que si `KKIAPAY_WEBHOOK_SECRET` est posé (la doc KKiaPay ne dit pas comment il se calcule). L'URL `POST /api/v1/transactions/status` est celle du SDK Node officiel : à vérifier par un vrai paiement en bac à sable avant la mise en ligne. La confirmation manuelle des paiements `momo_manual` se fait depuis `#/admin-paiements` (`backend/src/http/admin.routes.ts`, réservé à `ADMIN_EMAILS`), qui appelle `settlePayment()` exactement comme un webhook réel le ferait. `POST /billing/checkout` accepte `kind: "subscription"` (Créatrice) ou `kind: "project"` + `projectId` (le montant vient du serveur, jamais du client).
- **Parrainage** (`billing/referral.ts`, `GET /auth/referral`) : code aléatoire de 8 caractères par compte, posé à l'inscription par `?ref=` (frontend : `main.ts` le garde sous `wura_ref` le temps de l'inscription). Quand 5 filleules (`REFERRAL_TARGET`) ont confirmé leur email et créé un projet, la marraine reçoit un mois Créatrice une seule fois (`claimReferralReward`), ajouté après son abonnement en cours ou après le lancement gratuit (`referralRewardExpiry`, domain/billing.ts). Tout est compté par le serveur, jamais lu dans `prefs` (écrites par le client). La « co-organisation » annoncée sur l'ancienne page n'a jamais existé : retirée, à construire pour de vrai si elle revient (droits d'accès partagés entre comptes).
- **Photos produits de la vitrine** : la créatrice envoie la vraie photo de chaque pièce (onglet Produits, `PATCH` clé `productPhoto`), gratuite, jamais générée. `Project.productPhotos` par nom normalisé (`domain/productPhotos.ts`), servie en `/img/.../pp-<empreinte du nom>`, 1 000 px au plus, suit le produit quand il est renommé (même place dans la liste) et part avec lui quand il est retiré. Sans numéro WhatsApp, la vitrine publique n'affiche aucun bouton Commander (wa.me sans destinataire) et l'aperçu prévient la créatrice.
- Tout lien partagé passe par `appLink`/`publicLink` (state.ts), jamais `location.origin` à la main.
- **Boutique réglée par la créatrice** (30 décembre 2026, « trop basique ») : `Project.shop` (`domain/shop.ts`, `PATCH` clés `shop` et `shopCover`, gratuit, jamais généré, aucune migration : le projet est un JSON). Trois allures, `classique` (par défaut), `photo`, `catalogue` : même contenu, seule la mise en page change (`.bb-<allure>`). Couverture envoyée par elle, servie en `/img/.../cover-<empreinte>`. Message du moment, livraison, paiement, Instagram et TikTok facultatifs ; un compte est ramené au nom seul (`socialHandle`), jamais une adresse libre dans un lien public. Une pièce sans photo montre un aplat de la palette et son initiale. Panier (`lib/cart.ts`) : dans l'onglet de la cliente seulement, une commande WhatsApp avec quantités et total, rien d'encaissé. Prix exacts (`priceFcfa`), `fcfa` arrondissait 1 200 à 1 000. Dans l'onglet Boutique, l'aperçu est `inert`.
- **Aperçu WhatsApp d'une boutique** (30 décembre 2026) : l'adresse partagée est `/b/<slug>`, un vrai chemin, parce que ce qui suit un `#` n'atteint jamais le serveur et que l'aperçu montrait Wura au lieu de la marque. `frontend/vercel.json` envoie les robots d'aperçu (WhatsApp, Facebook, Telegram...) vers `GET /b/:slug` du backend (`previewRoutes`, public.routes.ts : nom, slogan ou message du moment, sa photo, 600 ko au plus) et tout le monde vers l'appli. `api.wurastudio.app` y est écrit en dur. Les anciens liens `#/i/<slug>` marchent toujours. Le lien suit le nom de la marque (`ensureLink`, rappelé par `derive`) ; la lecture se rabat sur le suffixe (`linkTail`, store/live.ts), donc un lien déjà envoyé reste bon.
- **Ses textes à elle** : nom et slogan libres (`own-name`, `own-tagline`), bio (`PATCH` clé `bio`, `bioOwn` empêche « Autres légendes » de l'écraser), description et « Épuisé » par pièce (`note`, `soldOut` dans `brandProducts`). Une pièce épuisée reste visible, sans bouton, et sort du panier.
- **Vitrine d'une marque** (`views/brandLinkBio.ts`, styles `.bb-*` dans styles.css) : entièrement tirée de la palette (`c[0]` fond, `c[1]` doux, `c[2]` accent, `c[4]` encre ; l'ancienne page prenait `c[3]` pour l'encre, presque blanche en Sauge et Lavande). Photo d'ambiance en en-tête, slogan (`names.taglines[0]`) et bio Instagram (`social.bio`), jamais la stratégie interne ; collection en grille avec commande WhatsApp par pièce ; galerie produit, packaging et Instagram. `storefrontOf(p)` sert l'aperçu, `public.routes.ts` les mêmes champs aux clientes. Les marques n'avaient pas de lien public (`ensureLink`, posé aussi à la première ouverture des anciens projets) : « Copier le lien » donnait `#/i/`.
- **Espace admin.** `requireAdmin` (backend/src/http/middleware.ts) : une liste d'emails (`ADMIN_EMAILS`), pas un rôle en base, cohérent avec un service à une seule opératrice pour l'instant.

## Limites connues côté frontend

- **Corrigé le 22 octobre 2026 :**
  - le serveur marque `pourUtilisatrice: true` sur les messages écrits pour elle, que `messageOf` (`lib/api.ts`) affiche tels quels ; tout le reste passe par la traduction `userFriendlyMessage`, voulue par l'opératrice pour que les clientes ne lisent jamais de message technique ;
  - CSP posée au build (`vite.config.ts`) : pas de JavaScript dans les attributs HTML (`onclick`), sinon il est bloqué ;
  - KKiaPay n'est chargé qu'au moment de payer ;
  - zoom autorisé ;
  - `forgetDeviceData()` efface session et cache hors ligne à la déconnexion ;
  - `render.ts` garde le défilement et le champ actif d'un rendu à l'autre sur la même vue ;
  - le projet ouvert est relu au retour sur l'onglet après 30 secondes ;
  - aide, pages légales et admin sont chargées à la demande (`lazyView`) ;
  - le service worker garde les projets (réseau d'abord) et les photos pour le hors ligne, avec des caches bornés ;
  - sans `VITE_API_BASE`, l'appli en ligne affiche « en maintenance » plutôt que d'échouer en silence.

- La confirmation des paiements MoMo manuels est humaine, pas automatique : pas de webhook, l'opératrice vérifie dans son appli MoMo avant de confirmer depuis `#/admin-paiements`.
- Un onglet resté ouvert et visible ne voit pas un changement survenu côté serveur : seul le retour sur l'onglet relit le projet ouvert. Pas de sondage ni de websocket, cohérent avec le reste de l'appli.
- La CSP autorise `https://*.kkiapay.me` pour le widget de paiement, jamais testé en vrai : à vérifier au premier paiement KKiaPay (console du navigateur, « Refused to... »).

## Routage par hash : piège récurrent

Toute route spéciale (regex sur `location.hash` en dehors du motif générique `#/[a-z-]+`, voir
`/b/:slug`, `#/i/:slug` et `#/reset-password?token=...` dans `state.ts`) doit être gérée **dans
`restoreFromHash()`**, jamais seulement dans le `init()` de `main.ts`. Changer `location.hash`
sur une page déjà chargée ne déclenche qu'un `popstate` (donc `restoreFromHash()`), jamais un
vrai rechargement : un lien géré uniquement au démarrage semble fonctionner en test manuel
(ouverture d'un nouvel onglet) mais échoue silencieusement si l'appli tournait déjà dans l'onglet
visé : deux régressions réelles de ce type ont été trouvées et corrigées ainsi cette session.
Si la route porte un identifiant dynamique (slug, jeton), `hashFor()` doit aussi savoir le
reconstruire, sinon `syncInitialHash()` l'efface silencieusement de l'URL au premier rendu.

## Retours de test (« Mon avis »)

Bouton « Mon avis » (`views/feedback.ts`) sur les écrans connectés, jamais sur les pages publiques : un formulaire par-dessus l'écran en cours (type parmi bloquée, bizarre, idée, j'aime ; message ; étape de la fiche de mission ; capture facultative, 1 200 px et 170 ko au plus, `SCREENSHOT_LIMITS`). L'appli joint la vue, le projet ouvert et l'appareil. `POST /feedback` (`http/feedback.routes.ts`, 30 par heure), table `feedback` supprimée avec le compte. Lecture et statut « Traité » dans `#/admin-retours` (`GET /admin/retours`). Missions de test : `frontend/src/lib/missions.ts` (6 codes : OP pour le parcours complet de l'opératrice, B1 à B3 pour les testeuses, TF et TB pour les testeurs techniques ; un ancien code enregistré est simplement ignoré) ; la testeuse tape son code dans « Mon avis », voit sa mission et coche ses étapes (`prefs.mission`, `prefs.missionDone`, enregistrées une requête après l'autre pour qu'une case cochée vite ne soit pas effacée) ; le code part avec chaque retour (`feedback.mission`) et `GET /admin/testeuses` donne l'avancement. Ce n'est pas un chat : rien ne répond dans l'appli. `FEEDBACK=off` sur Render retire le bouton à la fin des tests, les retours restent lisibles.

## Documents de l'opératrice

`docs/tests/` : plan de test (pour l'opératrice seule), aide-mémoire, messages aux testeurs, fiches de mission à envoyer (`missions/`), et leurs sources ReportLab (`sources/`, à lancer depuis ce dossier : `python3 memo.py ../aide-memoire.pdf`). Écrits pour le test de novembre 2026, quand Wura avait cinq studios : ils n'ont pas été refaits, à reprendre avec l'opératrice avant un nouveau test (les missions de l'appli, `frontend/src/lib/missions.ts`, sont déjà à jour). `docs/legal/` : démarches pour être en règle. Le dépôt est privé.

## Espace de gestion (compte admin)

Le compte admin (`ADMIN_EMAILS`, email confirmé) ne voit pas l'appli des clientes : `render.ts` renvoie tout écran client vers `#/admin`, et une autre qui ouvre une page de gestion voit `NotFound()`. Six pages dans `AdminShell` (`views/admin-shell.ts`, navigation propre, Paiements hors de la barre du bas) : Aperçu `#/admin` (`GET /admin/apercu`), Retours `#/admin-retours` (export CSV, `lib/feedbackCsv.ts`), Missions `#/admin-missions`, Comptes `#/admin-comptes` (`GET /admin/comptes`, renvoyer le code, suppression définitive avec l'email retapé, jamais un compte de gestion), Service `#/admin-service` (`views/admin-manage.ts` : santé des 24 h, coût réel, réglages), Paiements `#/admin-paiements`. Coût par projet : chaque requête ouvre un contexte (`withUsageContext`, index.ts), `tagUsage(p.id, p.studio)` y rattache les appels dès que le projet est connu (création dans orchestrator.ts, routes d'un projet existant), colonnes `project_id`, `studio`, `failed` de `ai_calls` ; la lecture de la demande reste sans projet. En mémoire, `recordAiCall` garde maintenant les 5 000 derniers appels. Réglages (`backend/src/settings.ts`, table `settings`) : « Mon avis » ouvert ou fermé, plafonds Gemini du jour et du mois pour tout le monde (`AI_MONTHLY_BUDGET_USD`, 0 par défaut : sans plafond) et une enveloppe par compte sur une période (`AI_USER_BUDGET_USD` depuis `AI_USER_BUDGET_SINCE`, 0 par défaut : celle qui l'a vidée est seule arrêtée, les autres continuent ; la case photo le dit au lieu de « Photo non générée », `photosPaused` posé par `presentProject`). Ce sont des protections de la période de test, pas des crédits de cliente : cette politique reste à décider, appliqués sur `env` au démarrage et à chaque changement, ils priment sur Render. « Est-ce que ça prend ? » (Aperçu, 3 décembre 2026, avant de décider de déclarer l'entreprise) : revenues, venues par parrainage, calculés par `countOverview()` sur ce qui est déjà enregistré (jours distincts de création de projet et d'appels modèle réussis, `referred_by` confirmé), sans aucune donnée collectée en plus. `isAdmin` vient de `/auth/me`, la garde reste `requireAdmin` côté serveur. L'opératrice essaie Wura avec un compte ordinaire.

## Mise en ligne

Domaine `wurastudio.app` (Hostinger, DNS chez Hostinger, posé le 23 octobre 2026) : `wurastudio.app` sert le frontend (Vercel, `www` redirige en 308), `api.wurastudio.app` le backend (Render, CNAME vers `ai-studio-8krd.onrender.com`, qui reste joignable). Base Postgres chez Neon (projet « wura », Francfort, connexion directe sans pooler), depuis le 23 octobre 2026 : l'ancienne base gratuite Render expirait et faisait tomber le site. Emails Resend depuis `bonjour@wurastudio.app` (DKIM, `send`, `rsend`, `_dmarc` dans les DNS). Variables : Vercel `VITE_API_BASE=https://api.wurastudio.app` (type Config, pas Secret : Vercel refuse un `VITE_` secret ; redéployer après tout changement, la valeur est figée au build), Render `FRONTEND_URL=https://wurastudio.app`, `PUBLIC_BASE_URL=https://api.wurastudio.app`. `index.html` (`og:url`, `og:image` absolus pour les aperçus WhatsApp), `sitemap.xml` et `robots.txt` portent le domaine en dur.

## Divers

- Catch-all de `render.ts` : un hash bien formé mais inconnu affiche `NotFound()`
  (`frontend/src/views/not-found.ts`), pas le tableau de bord par défaut.
- Navigation : 3 entrées seulement, Créer, Mes projets, Profil (`views/side.ts` ; en bas du téléphone, Créer est au milieu, comme sur Instagram ; ordinateur
  et barre du bas). Abonnement, Parrainage, mode sombre, Aide, installation et déconnexion vivent
  dans Profil. Page Créer (`views/dashboard.ts`, où l'on arrive
  aussi en se connectant) : pensée comme la caméra de TikTok (idée de l'opératrice, 29 décembre
  2026). Plein écran sans barre du bas, l'idée écrite en grand, les outils à droite (Voix, Couleurs,
  Style), une rangée à faire glisser, un gros bouton rond doré, Idées et Reprendre de chaque côté.
  Chaque bouton agit vraiment : `draft.pickPalette` et `draft.pickVibe` partent dans `overrides`
  (create.ts), absents Wura choisit. Jamais de bouton décoratif (pas de « son » tant qu'il n'y a
  pas de vidéo). Page d'accueil publique (`views/landing.ts`) : une
  photo, ce que l'appli produit vraiment, un bouton ; jamais publicitaire.
  « Créer » est le nom de l'onglet choisi par l'opératrice (29 décembre 2026) pour l'accueil connecté
  (vue `dashboard`) : une seule page, jamais un écran Créer à part, qui posait la même question ;
  `#/create` y mène (`realView`, state.ts).
- Contact WhatsApp (`frontend/src/lib/whatsapp.ts`) : lien wa.me vers l'opératrice dans la page
  Aide, le pied de page et l'écran de paiement (la peur de l'arnaque freine le paiement MoMo à
  distance). Numéro dans `VITE_WHATSAPP_NUMBER` (`frontend/.env.local`, jamais dans le code) ;
  vide, aucun lien. Un humain joignable, pas un chatbot.

## À ne pas faire

- Ne pas réintroduire une barre de conversation flottante.
- Ne pas faire calculer des totaux ou des quantités par le modèle.
- Ne pas afficher une sortie de modèle qui n'a pas passé la validation.
- Ne pas réintroduire de dessin SVG ni d'image de banque à la place d'une photo manquante : la case « Photo non générée » avec son bouton Régénérer est volontaire, pour qu'un projet ne reste jamais avec un visuel générique.
- Ne pas réintroduire un autre studio, ni un choix de studio à la création.
