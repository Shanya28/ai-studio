# Wura

Contexte pour Claude Code. Lis ce fichier avant toute modification.

## Ce qu'est le produit

Un atelier en ligne où une utilisatrice arrive avec une idée floue et repart avec un projet monté. **Brand Studio est le premier studio** (choix de l'opératrice, 22 octobre 2026) : premier partout (`STUDIOS`). Depuis le 2 décembre 2026 (« tellement publicitaire »), l'accueil ne met plus aucun studio en vedette : « Que veux-tu créer ? » et les cinq studios en liste (`views/landing.ts`), sans boutique d'exemple, grandes photos ni « Gratuit pendant le lancement ». Cinq studios : Event (événements et cérémonies), Brand (marques), Beauty (routines et looks), Carrière (CV et lettre de motivation, préparer un entretien, présenter un projet, pour tous les métiers ; clé interne `tech`) et Money (budget 50/30/20, rentabilité micro-business, challenge d'épargne). Public visé : femmes de 18 à 35 ans, contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

Ce n'est pas un chatbot. L'IA est intégrée dans chaque module sous forme d'actions, pas dans une barre de conversation. Si une évolution ramène une interface de chat au centre, elle va contre l'intention du produit.

## État réel du dépôt

| Partie | État |
| --- | --- |
| `frontend/` | Vrai projet Vite + TypeScript vanilla (pas de framework). Branché sur l'API : auth JWT, création de projet en flux, actions IA de module, assistant, éditions manuelles, RSVP public, carnet éditorial avec recherche instantanée. 17 tests unitaires. |
| `backend/` | API réelle en TypeScript. Compile, 143 tests passent. Couche IA entièrement sur l'API Gemini de Google, une seule clé : Gemini 3.8 Flash (texte) et Gemini 3.1 Flash Image (photos), avec un fournisseur factice quand la clé manque. Chaque appel, texte ou photo, est écrit avec son coût dans `ai_calls` quand le stockage est Postgres. Un jeu d'évaluations (`npm run eval`) juge la pertinence des générations, pas seulement leur structure. |
| Liaison des deux | Faite, diffusion en flux comprise : l'écran de génération suit les modules au fur et à mesure qu'ils arrivent, plus une attente chronométrée. |

## Commandes

```bash
cd backend && npm install
npm run dev        # http://localhost:3000
npm test           # 143 tests, aucune clé API requise (le script vide lui-même GEMINI_API_KEY :
                   #   sinon chaque exécution paierait des dizaines de projets et de photos réels)
npm run eval        # jeu d'évaluations de pertinence, voir plus bas (texte seulement, IMAGE_GENERATION=off)
npm run typecheck

cd ../frontend && npm install
npm run dev         # http://localhost:5173, nécessite le backend sur :3000
npm run build        # tsc -b && vite build
npm run typecheck
npm test            # 17 tests unitaires frontend
npm run apercu      # lance backend + frontend en mode sûr (maquette, mémoire, aucun email, quel que
                    #   soit backend/.env : rien de facturé, la prod jamais touchée) ; l'opératrice
                    #   ouvre localhost:5173/telephone dans le Simple Browser de VS Code, à côté du
                    #   code (cadre de téléphone, dev/phonePreview.ts, servi par vite dev seulement)
```

Sans `GEMINI_API_KEY` le backend tourne en mode maquette et aucune photo n'est générée (chaque case affiche « Photo non générée »), sans `DATABASE_URL` il stocke en mémoire, `IMAGE_GENERATION=off` coupe les seules photos. Les modes sont annoncés sur `GET /health`. La clé doit venir d'un projet Google Cloud **à facturation activée** : sur le palier gratuit, Google peut utiliser le contenu envoyé pour améliorer ses produits.

## Règle d'architecture qui ne se négocie pas

**Le modèle décide, le serveur calcule.**

Le modèle renvoie des parts de budget, des ratios par invitée, des décalages en minutes. Jamais un total, jamais une quantité, jamais un horaire absolu, jamais un pourcentage de progression. Toute l'arithmétique vit dans `backend/src/domain/` et est couverte par des tests.

Si tu ajoutes un module, respecte cette frontière : un schéma Zod pour la partie créative, une fonction déterministe pour la partie chiffrée.

## Conventions

- Des mots simples, qui disent ce que l'appli produit (« un nom et un slogan », « les prix de ta collection »), jamais de formules creuses (« logos d'orfèvre », « artisanat moderne ») ni de promesse que le code ne tient pas (pas de « logo vectoriel », pas de « cagnotte MoMo » : on suit les cotisations, on n'encaisse rien).
- Écran d'un projet : une action principale (« Partager »), « Ajuster », et le reste dans le menu « Plus » (`.p-more`). Un seul indicateur d'avancement (parties prêtes), pas de codes couleur hors de la charte de marque. La description et les vignettes (`Cover`) ne s'affichent que sur le premier onglet ; un titre de section (`H`) ne porte de sous-titre que s'il donne un chiffre ou une consigne utile (retour de test du 30 octobre 2026 : « surchargé, trop de textes »). Depuis le 2 décembre 2026 (« logo par ci, palette par là, c'est mélangé ») : en haut, une seule grande photo (`Cover`, première photo générée) au lieu d'une mosaïque ; des onglets courts sans « Récap » (ouvert depuis le menu Plus, `data-tab="board"`) ; studios nommés Marque, Événement, Beauté, Carrière, Finances (`STUDIOS`) ; dans un onglet, l'essentiel visible et le reste replié par `fold()` (`lib/fold.ts`, qui retient l'état ouvert d'un rendu à l'autre). Marque : Identité et Visuel réunis (onglet « Marque », clé `identite`), Vitrine devenue « Boutique ». Les étapes de mission (`lib/missions.ts`) citent ces noms d'onglets. L'onglet Inspirations montre des idées de départ écrites par nous et présentées comme telles (`INSPIRATIONS`, `views/inspirations.ts`) : jamais « la communauté » ni des résultats obtenus tant qu'aucune vraie utilisatrice n'a partagé son projet. Page Aide (`views/help.ts`, ancien Centre d'aide) : une personne à joindre sur WhatsApp et une seule phrase, « Wura n'encaisse jamais d'argent pour toi » (la peur de l'arnaque freine le paiement à distance). Ni FAQ, ni vidéo, ni mode d'emploi : ce que l'appli dit déjà ailleurs (Profil, Abonnement, Confidentialité, avertissement Beauty) n'y est pas répété, et un écran qui a besoin d'explication se corrige.

- Toute l'interface et tous les textes générés sont en français.
- Pas de tiret cadratin. Virgule, deux-points ou point médian.
- Aucun emoji, ni dans l'interface (icônes en SVG ou texte plutôt qu'un pictogramme), ni dans les textes générés par le modèle (voir HOUSE_RULES, backend/src/ai/prompts/common.ts).
- TypeScript strict côté backend et côté frontend. Pas de `any` sauf sur les structures JSON dynamiques déjà typées loosely (`Project.modules`).
- Toute sortie de modèle passe par un schéma Zod avant d'exister. Aucune donnée non validée n'atteint l'interface.
- L'assistant renvoie des opérations d'une liste fermée (`PatchOpSchema`), jamais du texte appliqué directement.
- Tous les visuels d'un projet sont des photos générées (API Gemini, voir « Images ») dans les couleurs de la palette du projet : moodboard, fond d'invitation, ambiance de marque, packaging, produit, visuel Instagram, nail art, look. Jamais une image de banque, jamais un dessin de remplacement : une photo absente s'affiche « Photo non générée » avec un bouton Régénérer (`frontend/src/lib/photo.ts`). Seules exceptions en SVG : les icônes d'interface (`studioIcon`) et le conteneur typographique des cartes d'invitation et de logo (`frontend/src/lib/cards.ts`), qui pose du texte net sur la photo (héritage de FLUX, qui n'écrivait pas ; Gemini sait écrire, voir « Chantier suivant »).
- Identité visuelle : crème `#FCF8F6`, blush `#F1DED7`, bois de rose `#B9837A`, prune `#3A2A2D`. Polices Fraunces pour les titres, Instrument Sans pour le texte. Deux affichages seulement, clair et sombre (`lib/theme.ts`), basculés d'un toucher : Sauge, Café et Minuit ont été retirés le 25 octobre 2026 à la demande d'une testeuse (« choisis une identité fixe »).

## Carte du code

```
frontend/src/
  types.ts                    miroir du type Project du backend, états UI
  state.ts                    état global, sélecteurs (studioOf, zonesOf, subtitleOf),
                               go()/render via un binding renderFn (évite le cycle avec render.ts)
  render.ts                   dispatch des vues selon state.view
  events.ts                   écouteurs délégués sur document, assistant (sendAI)
  fx.ts                       registre FX : chaque action appelle /ops ou /regenerate
  lib/api.ts                  appel fetch authentifié vers le backend
  lib/photo.ts                photoUrl/photo : la photo générée d'un projet par clé, ou la case « non générée »
  lib/cards.ts                invitationCard, logoCard : texte posé sur la photo de fond ; photos fixes de l'UI
  lib/palettes.ts, lib/invitation.ts, lib/zones.ts   données de référence
  panels/event.ts, panels/brand.ts, panels/beauty.ts, panels/tech.ts  rendu des zones par studio
  views/                       une vue par écran (landing, auth, dashboard, create, project, public, ...)

backend/src/
  ai/schemas.ts              contrats Zod de toutes les sorties
  ai/client.ts               appel Gemini (generateContent, JSON contraint par schéma), validation, réparation, coût
  ai/mock.ts                 fournisseur factice conforme aux schémas
  ai/images.ts               generateImage() (API Gemini, Gemini 3.1 Flash Image), prompts,
                               imagePlan() : les photos d'un projet, attachImages() en parallèle
  ai/orchestrator.ts         brief, modules en parallèle, derive(), assistant, createProjectStreaming()
  ai/prompts/                règles maison et un fichier par studio
  domain/                    argent, quantités, progression, ongles (beautyNails.ts),
                               cérémonies : temps, pagne, cotisations, rôles (ceremony.ts),
                               Tech : planning de révision, minutage du pitch, chiffres autorisés (techPrep.ts)
  store/                     interface unique, mémoire ou Postgres, recordAiCall() (no-op en mémoire)
  http/                      routes, JWT, limites de débit, erreurs
  scripts/generate-static-images.ts   photos fixes de l'interface (accueil, palettes, catégories
                               produit) générées une fois et commitées dans frontend/public/images

evals/                       jeu d'évaluations de pertinence (npm run eval), distinct de tests/
  cases.ts                   demandes représentatives, une par studio et par ambiance
  guardrails.ts              vérifications déterministes sur une vraie génération de bout en bout
                               (budget cohérent, quantités qui montent avec le nombre d'invitées, ...)
  judge.ts                   jugement du modèle (cohérence, ton) : actif seulement avec une clé Gemini
  run.ts                     lance les deux, imprime un rapport, code de sortie non nul si un
                               garde-fou déterministe échoue (les notes du juge restent indicatives)
```

`POST /projects` reste synchrone (utilisé tel quel par les tests et par tout appelant qui veut juste le résultat final). `POST /projects/stream` fait la même création mais répond en NDJSON, un événement `{type:"project"}` dès que le brief est lu, un `{type:"module", name}` à chaque module qui arrive, un `{type:"done"}` à la fin. `frontend/src/lib/api.ts` (`apiStream`) et `frontend/src/views/create.ts` (`submitCreate`) sont les seuls consommateurs ; `frontend/src/views/generating.ts` fait avancer une seule barre et une ligne d'étape selon l'état réel plutôt qu'un minutage fixe (plus de grille de cartes par module depuis le 2 décembre 2026, jugée mélangée).

**Images.** `ai/images.ts` appelle l'API Gemini (`generateContent` sur `GEMINI_IMAGE_MODEL`, par défaut `gemini-3.1-flash-image`, « Nano Banana »), `responseModalities: ["IMAGE"]` et `imageConfig` (`aspectRatio`, `imageSize` "512" ou "1K"), avec la même `GEMINI_API_KEY` que les textes. Choisi le 28 septembre 2026 à la place de Cloudflare Workers AI (FLUX.2 klein) : le quota gratuit Cloudflare tombait souvent, et FLUX ne savait ni écrire ni retoucher une photo fournie. Facturé à l'image, sans palier gratuit : 0,045 $ en 512, 0,067 $ en 1K (tarifs relevés le 28 septembre 2026, table `IMAGE_PRICE`). Chaque photo porte le filigrane SynthID.

`imagePlan(p)` déduit les photos d'un projet des modules texte présents : Event, 4 vignettes de moodboard (`mood0` en 1024, `mood1..3` en 512, une par vignette du module `mood`) et le fond d'invitation (`invitation`, 512×768) ; Brand, `packaging` (1024), `product`, `social`, `brand` (ambiance, fond des trois concepts de logo) ; Beauty, `nail0`, `nail1`, `look` (seulement avec le focus « ongles », qui génère le module `looks`) ; la photo de nail art part de la description écrite par le modèle et de la forme des ongles de l'utilisatrice, voir « Nail art ». Environ 0,25 $ de photos par projet Event, 0,20 $ Brand, 0,14 $ Beauty avec ongles. Les prompts traduisent la clé de palette en couleurs (`paletteWords`) et restent formulés positivement (« surfaces unies, étiquettes vierges »), écrits pour FLUX qui ne comprenait pas les négations. `attachImages(p)` génère en parallèle celles qui manquent dans `modules.images` et pose `null` sur refus (quota, panne, filtre, clé absente) sans jamais retenter seul ni faire échouer le projet. En flux, elles arrivent comme un seul module `images` après les textes. Régénérer un module texte refait les photos qui en dépendent (`IMAGE_KEYS_BY_MODULE`), changer de palette (`setPalette`) les refait toutes, et `POST /projects/:id/regenerate` avec `module: "image:<clé>"` n'en refait qu'une (bouton Régénérer d'une case vide ou « Autre photo »). Stockées en URI `data:` dans `modules.images[clé].url` (JPEG ou PNG selon les octets renvoyés), mais **jamais envoyées ainsi** : `presentProject` passe chaque réponse par `withImageLinks` (`http/imageLinks.ts`), qui remplace chaque photo (et `onglesPhoto`, `techCapture`) par une adresse relative `/img/<projet>/<clé>-<empreinte>?s=<signature HMAC>`, servie par `http/images.routes.ts` avec un cache d'un an (l'empreinte change avec la photo). Le frontend la préfixe de l'adresse du backend (`assetUrl`, `lib/api.ts`) et réintègre la photo en URI data pour les SVG téléchargés (`inlinePhoto`, `lib/photo.ts`). L'historique ne garde plus de photos. Avant ce changement, cocher une case retéléchargeait le projet avec toutes ses photos. Les anciens projets à `moodboardImage`/`packagingImage` restent lus par `photoUrl()`.

La facture est celle du compte Google Cloud, partagée par toutes les utilisatrices et par l'appli déployée si elle porte la même clé : `npm test` vide donc `GEMINI_API_KEY` et `npm run eval` coupe les photos (`IMAGE_GENERATION=off`). L'abonnement Google AI Pro de l'opératrice ne paie pas ces appels (usage personnel dans les interfaces Google) ; ses crédits Cloud mensuels, s'ils sont activés sur le projet de la clé, viennent seulement réduire la facture.

Les photos fixes de l'interface (accueil, connexion, aperçus de palette, une par catégorie du catalogue beauté) sont générées une fois par `backend/scripts/generate-static-images.ts` (environ 1 $ en tout) et commitées dans `frontend/public/images` : produites par nous avec le même modèle, régénérables, pas des images de banque.

**Nail art.** Le module `looks` ne choisit plus un motif dans une liste fermée (`french`/`dots`/`fleur`/`diag`, héritage des dessins SVG) : chaque concept a un nom et une **description libre** (forme, base, motif, finition), assez précise pour être donnée telle quelle à une nail tech, et c'est cette description qui devient le prompt photo. Deux champs du wizard la nourrissent, posés à l'étape « Ongles » (affichée avec le focus « ongles » seulement) : `Project.onglesForme` (liste fermée, `backend/src/domain/beautyNails.ts`, normalisée par `parseNailShape` **après** le `...overrides` de `createProject` parce qu'elle part dans un prompt) et `Project.onglesEnvie`, texte libre facultatif dans ses mots (« un style soleil, doré et lumineux »). Quand l'envie existe, le **premier** concept la réalise exactement et les suivants en sont des variantes ; sinon le modèle propose, du plus discret au plus affirmé. Les deux valeurs passent au modèle par `beautyCtx()`, chacune sur sa propre ligne (`ai/mock.ts` les relit par expression régulière, même motif que la ligne « Catégories choisies »). Régénérer `looks` garde l'envie. Un garde-fou d'évaluation (`evals/guardrails.ts`, cas `beauty-ongles-envie`) vérifie que le premier concept reprend bien ses mots : sans lui, Beauty Studio n'est que Pinterest dans les couleurs du projet. Les anciens projets gardent leur champ `style`, encore traduit en mots par `nailPrompt`.

**Photo de sa main.** `Project.onglesPhoto` (facultatif, étape « Ongles » du wizard ou panneau Ongles d'un projet existant, sélecteur partagé `photoPick()` dans `frontend/src/lib/photo.ts`) : une photo de la main de l'utilisatrice, donnée à Gemini en image d'entrée (partie `inlineData` de la requête) pour les seules clés `nail*`, avec un prompt de retouche (garder la main, repeindre les ongles) au lieu d'une scène à composer. Bornes héritées de Cloudflare (entrées de moins de 512×512) et gardées pour la légèreté du JSON : le navigateur réduit avant l'envoi (`frontend/src/lib/photoInput.ts`), le serveur revérifie dans les octets (`backend/src/domain/imageInput.ts` : JPEG ou PNG, 480 px et 150 ko au plus). Invalide à la création, elle est ignorée en silence (`parsePhoto`, après `...overrides`) ; via `PATCH /projects/:id`, refusée en 400 avec la raison. Changer ou retirer la photo supprime les photos `nail*` existantes sans en relancer la génération : c'est l'utilisatrice qui décide de dépenser du quota, via Régénérer. Jamais exposée sur la page publique.

**Carrière Studio (clé interne `tech`).** Né Tech Studio pour les filles de la tech de l'entourage de l'opératrice, élargi le 29 septembre 2026 à tous les métiers (commerce, santé, administration...) : la clé `tech` est gardée partout (base, API, types) pour que les projets existants restent valables, seuls les libellés disent « Carrière ». Gratuit comme Beauty (`PROJECT_PRICES.tech = null`) le temps de le tester. Trois entrées, portées par `Project.type` (`parseTechType`, `backend/src/domain/techPrep.ts`) : **candidature** (modules `cv`, `lettre`, photo `desk`), **entretien** (modules `skills`, `questions`, `exercises`, `askBack`, `jourj`, photo `desk`) et **étude de cas** (modules `story`, `pitch`, `linkedin`, photo `mockup`), une seule par projet. Les prompts (`METIERS` dans `ai/prompts/tech.ts`) adaptent vocabulaire et exercices au métier visé ; la maquette (`ai/mock.ts`) a des compétences par famille de métier et des mises en situation hors tech. Contexte modèle propre (`techContext`, `ai/prompts/tech.ts`), pas `briefContext()`. Champs du wizard (écran Create générique, `techFields()` dans `views/create.ts`) : `techPoste`, `techEntreprise`, `techTemps` (liste fermée, temps de révision par jour), `techCapture` (capture d'écran, mêmes bornes et même traitement que `onglesPhoto`, donnée à Gemini pour poser la capture sur un écran), et `p.date` pour la date de l'entretien. Règle du serveur qui calcule : le modèle pèse les compétences et les parties du pitch, `buildRevisionPlan` en tire les minutes jour par jour jusqu'à la veille (14 jours au plus, 7 sans date, simulation d'entretien la veille, départ au `createdAt` pour que les cases cochées ne glissent pas), `buildPitchTiming` les secondes (2 min exactement). **Honnêteté** : le studio n'invente jamais une expérience ni un résultat. C'est demandé dans le prompt et **vérifié par le schéma** (`honest()` dans `ai/schemas.ts`) sur `questions`, `story`, `pitch`, `linkedin`, `cv`, `lettre` : un nombre de 10 ou plus absent de son texte (brief, titre, poste, entreprise) fait échouer la validation, et la réparation renvoie au modèle la liste exacte à retirer. Sous 10 et collés à des lettres (HTML5, Python 3) ne comptent pas, trop de faux positifs ; un chiffre écrit en toutes lettres échappe à la vérification et ne tient qu'au prompt. Ce qui manque va dans `story.aCompleter` (« ajoute un chiffre réel si tu l'as »), jamais dans le récit. `toJsonSchema` et `fabricate` passent à travers `ZodEffects` pour ça. Garde-fous d'évaluation : `techGuardrails` (cas `tech-etude-de-cas-sans-chiffres` et `carriere-candidature-sans-dates`, les plus tentants pour un modèle). **CV et lettre** : le CV ne reprend que ce qu'elle a écrit, une période non donnée reste vide (une année inventée est refusée par `honest()`), jamais de coordonnées écrites par le modèle. Nom, téléphone, email et ville se tapent au-dessus du CV (`contactCard`, `panels/tech.ts`), gardés dans le `localStorage` (clé `cv-contact`, déclarée dans `views/legal-cookies.ts`), jamais envoyés au serveur. « Télécharger en PDF » (`printDoc`, `events.ts`) copie le document dans `#print-root` et appelle `window.print()` : la feuille d'impression masque le reste de l'appli ; refusé tant qu'une coordonnée est vide (`.is-ph`), pour qu'aucun « Ton téléphone » ne parte chez un recruteur. Photo fixe `ui/tech.jpg` (bureau prêt pour un entretien) : tuile large de l'aperçu d'accueil et tuile de la mosaïque de la connexion (`authVisual`, `views/auth.ts`).

**Cérémonies (Event Studio : mariage, dot, baptême).** Ajoutées le 29 septembre 2026, 3 000 FCFA le projet (`CEREMONY_PRICE`, `domain/pricing.ts`), jamais offertes et hors du compte de l'Event gratuit (`rankOf` les ignore) ; Créatrice les ouvre. Une cérémonie se lit dans `p.type` (wizard ou brief) par `parseCeremony` (`domain/ceremony.ts`), jamais dans un objet envoyé par le client : un anniversaire de mariage, un EVJF ou un bridal shower restent des fêtes. `Project.ceremony` porte ce qui vient d'elle, hors de `modules` pour survivre aux régénérations : le type, les temps choisis (`veillee`, `dot`, `mairie`, `eglise`, `mosquee`, `reception`, avec date et heure propres, sinon celles du projet et `TEMPS_START`), le nombre de porteuses et le prix de pièce négocié du pagne, les cotisations, les attributions de rôles ; tout s'édite par `PATCH /projects/:id` clé `ceremony`. Modules générés (`specsFor`) : `theme`, `mood`, `temps`, `pagne`, `cotisations`, `roles`, `shopping`, `food`, `playlist`, `messages`, `invitation` (les temps remplacent `budgetSplit` et `schedule`, les rôles remplacent `checklist`). Le modèle donne des parts, des yards par personne, un prix de pièce estimé et des jours avant la cérémonie ; `deriveCeremony` (orchestrator.ts) calcule enveloppes et postes par temps (aussi posés à plat dans `m.budget`, « Réception · Traiteur », pour les dépenses réelles), horaires, pièces de 6 yards, coût, prix par personne arrondi au 500 supérieur, date limite de commande, totaux des cotisations (promis, donné, reste, écart au budget) et checklist datée regroupée par personne. `buildTempsSchema` impose exactement les temps choisis ; l'appel à cotisation n'a jamais de montant (garde-fou d'évaluation, cas `ceremonie-mariage`). Photo `pagne`. Les cotisations ne sortent jamais sur la page publique. Frontend : `CEREMONY_TYPES` sous les types Event du wizard, onglets `ZONES_CEREMONY`, `panels/ceremony.ts`.

**Journal des appels modèle.** `ai/client.ts` (`onUsage`) signale chaque appel (module, latence, jetons, coût, `userId`) ; `projects.routes.ts` branche ce signal sur `store.recordAiCall()` au démarrage. En Postgres, chaque appel est une ligne dans `ai_calls`. En mémoire, `recordAiCall()` garde les 5 000 derniers appels (pour l'espace de gestion) ; le suivi léger de `GET /projects/_usage/recent` reste servi par le cache en mémoire de `ai/client.ts` (`getUsage()`), qui existait déjà et n'a pas besoin de la base pour un process qui ne persiste rien de toute façon. Les photos y passent aussi (`recordUsage()`, module `image:<clé>`, coût par taille, 0 si Gemini n'a pas renvoyé d'image) : le coût réel d'un projet est mesurable en entier. Un appel texte qui échoue après réparation est journalisé aussi, parce qu'il a été facturé.

**Jeu d'évaluations (`npm run eval`).** Distinct de `npm test` : les tests vérifient qu'une sortie fabriquée à la main respecte un schéma ou un calcul, l'évaluation juge une vraie génération de bout en bout (mode maquette ou modèle réel selon l'environnement) sur trois axes : budget cohérent, quantités proportionnelles au nombre d'invitées, ton respecté. Les garde-fous déterministes (`evals/guardrails.ts`) tournent toujours et font échouer la commande s'ils cassent. Le jugement de pertinence (`evals/judge.ts`, cohérence et ton notés sur 5 par le modèle) ne tourne qu'avec `GEMINI_API_KEY` : sans clé, il est annoncé comme ignoré plutôt que de renvoyer un score fabriqué et trompeur. En construisant ces garde-fous, deux défauts réels du fournisseur factice sont apparus et ont été corrigés : `fabricate()` (dans `ai/mock.ts`) donnait le même texte et le même nombre à chaque élément d'un tableau (les trois noms de marque proposés étaient identiques), et son repli pour la liste de courses beauté ignorait le budget annoncé.

## Chantier suivant

La feuille de route initiale (câbler le frontend, l'extraire en projet Vite, diffuser en flux, brancher les images, journaliser les appels, évaluer la pertinence) est terminée. Les priorités suivantes se décident à l'usage plutôt que d'en fabriquer d'avance ; voir « Limites connues côté frontend » ci-dessous pour les manques déjà identifiés.

Chantiers identifiés, non commencés :

- **Photos fixes de l'interface.** Produites à la main par l'opératrice dans l'interface Gemini (abonnement AI Pro, sans coût pour l'appli) avec les prompts de `backend/scripts/generate-static-images.ts`, puis réduites, métadonnées retirées : `ui/` en 1024 px (invitation 768 px de large), `palettes/` et `produits/` en 512 px (produits recadrés au centre, Gemini les avait rendus en paysage). Toutes présentes.
- **Texte net directement dans les photos.** Gemini sait écrire : l'invitation, le logo, le packaging et le visuel Instagram pourraient porter leur texte dans la photo plutôt que par le conteneur SVG de `lib/cards.ts`. À tester avant de changer la règle des visuels.

## Authentification, paiement et emails

- **Sécurité, règles posées le 22 octobre 2026 après audit.**
  - `overrides` à la création ne passe que par `pickOverrides()` (orchestrator.ts), une liste fermée : ne jamais revenir à un `...overrides`, qui laissait poser `paidAt`, `userId`, `id`, `link` ou des `modules` non validés.
  - Aucune session avant la confirmation de l'email : `/register` ne renvoie pas de jeton, `/login` d'un compte non confirmé renvoie `requiresVerification` avec un nouveau code, seul `/verify-email` délivre le jeton. `auth()` relit le compte à chaque requête et refuse un compte supprimé, non confirmé, ou un jeton antérieur à `passwordChangedAt` (posé par `updatePassword`, `/me/password` renvoie un jeton neuf).
  - Le code à 6 chiffres exige son email et meurt après 5 essais faux (`MAX_VERIFICATION_ATTEMPTS`). Les 5 derniers codes envoyés restent valables ensemble (`MAX_PENDING_VERIFICATIONS`) : se connecter avant de confirmer renvoie un email, et le premier ne doit pas mourir (retour de test du 25 octobre 2026) ; le compteur d'essais faux est celui de l'adresse, un nouveau code ne le remet pas à zéro. `mockCode` n'est renvoyé qu'en mode maquette hors production.
  - En production (`configProblems`, env.ts), le serveur refuse de démarrer sans `JWT_SECRET` de 32 caractères ou avec KKiaPay sans ses trois clés. Sans `RESEND_API_KEY` ou sans moyen de paiement, il démarre avec un avertissement dans le journal : rien ne s'ouvre (le code n'est jamais affiché en production, le bac à sable ne règle rien en production), la fonction reste juste inactive. `TRUST_PROXY` (1 par défaut en production) donne la vraie IP aux limites de débit.
  - Limites par IP sur `/login`, `/register`, `/verify-email`. `/projects/_usage/recent` est réservé à l'admin.
  - RSVP public : une réponse qui porte un email ne change qu'avec ce même email, un email posé n'est jamais remplacé, 1 000 réponses au plus, rien sur un projet verrouillé. Lecture de la page limitée par IP, suffixe du lien sur 10 caractères hexadécimaux.
  - Toute route qui fait appeler Gemini passe par `aiLimit`, `/ops` compris dès qu'une opération est `regenerate`, `setPalette` ou `setTitle` (`aiOpsLimit`). `applyOps` ne régénère qu'une fois par lot.
  - **Coupe-circuit IA** (`budgetExhausted`, ai/client.ts) : au-delà de `AI_DAILY_BUDGET_USD` (10 $ par défaut, 0 = sans plafond) dépensés dans la journée UTC, textes refusés et photos « non générées » jusqu'au lendemain. Rechargé depuis `ai_calls` au démarrage. Un garde-fou, pas la politique de quotas (toujours à décider).
  - L'Event gratuit est retenu sur le compte (`users.free_event_project_id`, `eventRank` dans billing/access.ts) : le supprimer ne rend pas le suivant gratuit.
  - Rappels : 150 destinataires par rappel, 300 par compte et par jour, un envoi toutes les 600 ms, adresses servies retenues (`reminderDelivered`), 3 passages au plus, un seul passage à la fois.
  - Taille d'un projet bornée : `invitation` n'accepte que `line1`/`line5`, 2 000 cases cochées au plus, l'historique ne copie pas les photos.

- **Connexion avec Google** (23 octobre 2026). Bouton officiel de Google (`frontend/src/lib/googleSignIn.ts`), script chargé sur l'écran de connexion seulement, CSP ouverte à `accounts.google.com/gsi/` seulement. Identifiant client public dans `GOOGLE_CLIENT_ID` (Render), lu par le frontend sur `GET /auth/config` ; le code secret du client n'est jamais utilisé. `POST /auth/google` vérifie le jeton lui-même (`http/googleAuth.ts` : clés publiques de Google, émetteur, destinataire, adresse vérifiée), sans bibliothèque Google. Même adresse qu'un compte : même compte. Un compte jamais confirmé à cette adresse voit son mot de passe remplacé avant d'être confirmé (sinon le mot de passe d'une intruse ouvrirait le compte de la vraie propriétaire). Nouveau compte : mot de passe aléatoire, « Mot de passe oublié » pour en choisir un. Pas de SMS : environ 0,2 $ par message vers le Bénin chez Twilio ou Plivo, nom d'expéditeur à enregistrer, numéro à déclarer ; à reconsidérer avec un opérateur local si les emails posent un vrai problème.
- **Mot de passe oublié.** `POST /auth/forgot-password` / `POST /auth/reset-password` (backend/src/http/auth.routes.ts), jeton à usage unique haché en base (`backend/src/domain/passwordReset.ts`, table `password_resets`), jamais stocké en clair. L'email part via `backend/src/email/index.ts` (API Resend, `RESEND_API_KEY`) ; sans clé, le lien est journalisé côté serveur au lieu d'être envoyé (mode maquette, même esprit que l'IA et les images).
- **Suppression de compte.** `DELETE /auth/me` (mot de passe requis en plus du jeton de session), `store.deleteUser()` : cascade Postgres (`on delete cascade`/`set null`, voir schema.sql) reproduite à la main dans `memory.ts`. Bouton dans Profil, sous « Zone dangereuse ».
- **Modèle de prix : on paie le projet, pas l'appli.** Table unique dans `backend/src/domain/pricing.ts`, règle d'accès pure et testée dans `backend/src/domain/billing.ts` (`projectAccess`) : Beauty toujours gratuit et complet ; le premier projet Event (par ordre de création) gratuit et complet, avec la mention « Créé avec Wura » sur sa page d'invitation ; à partir du deuxième Event (1 500 FCFA) et pour tout Brand (3 000 FCFA, seul l'aperçu positionnement + noms est gratuit), le projet se débloque à l'unité, ou par l'offre Créatrice (4 900 FCFA par mois, 49 000 par an) qui ouvre tout, sans mention. Un projet est toujours **entièrement généré et sauvegardé** avant paiement : `billing/access.ts` (`presentProject`) retire les modules payants de chaque réponse HTTP (y compris les évènements du flux) tant qu'il est verrouillé, le texte complet n'atteint jamais le réseau ; au règlement (`settlement.ts`, seul endroit qui pose `Project.paidAt`), il revient tel quel, sans regénération. `requireUnlocked` garde régénération, opérations, assistant, édition et restauration (402 `PROJECT_LOCKED`) ; la page publique d'un projet verrouillé répond 404. Plus de « crédits » : la notion a été retirée (grand livre, packs, coût par action), la limite de débit `aiLimit` borne seule l'usage. `payments.kind` accepte encore `credit_pack` pour les lignes historiques.
- **Limites de consommation IA (crédits, quotas, recharges) : pas encore décidées.** Une étude de coûts par action (prix Gemini réels, mesurés dans `ai_calls`) précède tout choix ; ne rien coder avant la décision de l'opératrice, et rendre le coût de chaque action réglable dans une table.
- **Paiement.** Trois modes dérivés de la présence de variables d'environnement (`backend/src/env.ts`, `paymentMode`) : `kkiapay` (`KKIAPAY_SECRET`, avec `KKIAPAY_PUBLIC_KEY` et `KKIAPAY_PRIVATE_KEY`), `momo_manual` (`MOMO_MANUAL_NUMBER`, la cliente paie à la main sur ce numéro puis confirme, `POST /billing/momo/mark-sent`), sinon `sandbox`. **Un paiement KKiaPay n'est jamais cru sur parole** : `/billing/kkiapay/verify` et le webhook relisent la transaction chez KKiaPay avec la clé secrète (`billing/kkiapay-verify.ts`, bac à sable hors production), exigent `SUCCESS` et un montant au moins égal au prix, et `claimWebhookEvent` empêche qu'une transaction paie deux fois. Sans clé secrète, tout est refusé. `x-kkiapay-secret` n'est comparé que si `KKIAPAY_WEBHOOK_SECRET` est posé (la doc KKiaPay ne dit pas comment il se calcule). L'URL `POST /api/v1/transactions/status` est celle du SDK Node officiel : à vérifier par un vrai paiement en bac à sable avant la mise en ligne. La confirmation manuelle des paiements `momo_manual` se fait depuis `#/admin-paiements` (`backend/src/http/admin.routes.ts`, réservé à `ADMIN_EMAILS`), qui appelle `settlePayment()` exactement comme un webhook réel le ferait. `POST /billing/checkout` accepte `kind: "subscription"` (Créatrice) ou `kind: "project"` + `projectId` (le montant vient du studio du projet, jamais du client).
- **Parrainage** (`billing/referral.ts`, `GET /auth/referral`) : code aléatoire de 8 caractères par compte, posé à l'inscription par `?ref=` (frontend : `main.ts` le garde sous `wura_ref` le temps de l'inscription). Quand 5 filleules (`REFERRAL_TARGET`) ont confirmé leur email et créé un projet, la marraine reçoit un mois Créatrice une seule fois (`claimReferralReward`), ajouté après son abonnement en cours ou après le lancement gratuit (`referralRewardExpiry`, domain/billing.ts). Tout est compté par le serveur, jamais lu dans `prefs` (écrites par le client). La « co-organisation » annoncée sur l'ancienne page n'a jamais existé : retirée, à construire pour de vrai si elle revient (droits d'accès partagés entre comptes).
- **Page d'invitation et nouvelles clientes** : après sa réponse, une invitée voit « Toi aussi, tu as une fête à organiser ? » avec le lien de parrainage de l'organisatrice, tant que celle-ci n'a rien payé (`promo`, public.routes.ts). C'est indépendant de `branding`, éteint pendant le lancement. Bouton « Image pour mon statut » (`exportStoryImage`) à côté du téléchargement de l'invitation.
- **Relances de cotisations** (`panels/ceremony.ts`) : numéro WhatsApp facultatif par personne (`Cotisation.phone`, `parsePhone`), bouton « Relancer » qui ouvre WhatsApp avec un message poli à la personne seule, avec SA promesse et son reste (`waTo`, `lib/whatsapp.ts`, indicatif 229 ajouté aux numéros locaux). L'appel collectif au groupe reste sans montant.
- **Photos produits de la vitrine** : la créatrice envoie la vraie photo de chaque pièce (onglet Produits, `PATCH` clé `productPhoto`), gratuite, jamais générée. `Project.productPhotos` par nom normalisé (`domain/productPhotos.ts`), servie en `/img/.../pp-<empreinte du nom>`, suit le produit quand il est renommé (même place dans la liste) et part avec lui quand il est retiré. Sans numéro WhatsApp, la vitrine publique n'affiche aucun bouton Commander (wa.me sans destinataire) et l'aperçu prévient la créatrice ; la boutique d'exemple de l'accueil garde des boutons de démonstration sans lien.
- **Réponses aux invitations** : `count` (1 à 10, elle comprise) par réponse, `headsComing()` (state.ts) compte les personnes et non les réponses ; lien « Voir le lieu sur la carte » (Google Maps, ouvert seulement au clic).
- **Vitrine d'une marque** (`views/brandLinkBio.ts`, styles `.bb-*` dans styles.css) : entièrement tirée de la palette (`c[0]` fond, `c[1]` doux, `c[2]` accent, `c[4]` encre ; l'ancienne page prenait `c[3]` pour l'encre, presque blanche en Sauge et Lavande). Photo d'ambiance en en-tête, slogan (`names.taglines[0]`) et bio Instagram (`social.bio`), jamais la stratégie interne ; collection en grille avec commande WhatsApp par pièce ; galerie produit, packaging et Instagram. `storefrontOf(p)` sert l'aperçu, `public.routes.ts` les mêmes champs aux clientes. Les marques n'avaient pas de lien public (`ensureLink`, posé aussi à la première ouverture des anciens projets) : « Copier le lien » donnait `#/i/`.
- **Espace admin.** `requireAdmin` (backend/src/http/middleware.ts) : une liste d'emails (`ADMIN_EMAILS`), pas un rôle en base, cohérent avec un service à une seule opératrice pour l'instant.
- **Rappel programmé (Event Studio).** `Project.reminderScheduledAt`/`reminderSentAt`, réglable via `PATCH /projects/:id`. Un minuteur en mémoire de processus (`backend/src/email/reminders.ts`, `setInterval` dans `index.ts`, jamais dans `createApp()` : les tests l'appellent des dizaines de fois) vérifie chaque minute et envoie par email (Resend) le message « Rappel (J-2) » du module Messages à chaque invitée de `guestList` qui a un email renseigné (ajouté par l'organisatrice ou laissé par l'invitée elle-même via le lien public). Volontairement email et pas WhatsApp/Instagram/Snapchat : ces réseaux n'offrent pas d'API ouverte permettant d'envoyer à la place de l'organisatrice sans compte professionnel vérifié (WhatsApp) ou sans que l'invitée ait déjà écrit en premier (Instagram) ; Snapchat n'a pas d'API de ce type du tout.

## Limites connues côté frontend

- **Corrigé le 22 octobre 2026 :**
  - le serveur marque `pourUtilisatrice: true` sur les messages écrits pour elle, que `messageOf` (`lib/api.ts`) affiche tels quels ; tout le reste passe par la traduction `userFriendlyMessage`, voulue par l'opératrice pour que les clientes ne lisent jamais de message technique ;
  - CSP posée au build (`vite.config.ts`) : pas de JavaScript dans les attributs HTML (`onclick`), sinon il est bloqué ;
  - KKiaPay n'est chargé qu'au moment de payer ;
  - zoom autorisé ;
  - `forgetDeviceData()` efface session, coordonnées du CV et cache hors ligne à la déconnexion ;
  - `render.ts` garde le défilement et le champ actif d'un rendu à l'autre sur la même vue ;
  - le projet ouvert est relu au retour sur l'onglet après 30 secondes ;
  - aide, pages légales et admin sont chargées à la demande (`lazyView`) ;
  - le service worker garde les projets (réseau d'abord) et les photos pour le hors ligne, avec des caches bornés ;
  - sans `VITE_API_BASE`, l'appli en ligne affiche « en maintenance » plutôt que d'échouer en silence.

- La confirmation des paiements MoMo manuels est humaine, pas automatique : pas de webhook, l'opératrice vérifie dans son appli MoMo avant de confirmer depuis `#/admin-paiements`.
- Le minuteur de rappels ne survit pas à une mise en veille du serveur (plan gratuit Render par exemple) : suffisant pour un service à faible volume, un déclencheur externe (cron HTTP) serait plus robuste si ça devient un problème réel.
- Un onglet resté ouvert et visible ne voit pas un changement survenu côté serveur : seul le retour sur l'onglet relit le projet ouvert. Pas de sondage ni de websocket, cohérent avec le reste de l'appli.
- La CSP autorise `https://*.kkiapay.me` pour le widget de paiement, jamais testé en vrai : à vérifier au premier paiement KKiaPay (console du navigateur, « Refused to... »).

## Routage par hash : piège récurrent

Toute route spéciale (regex sur `location.hash` en dehors du motif générique `#/[a-z-]+`, voir
`#/i/:slug` et `#/reset-password?token=...` dans `state.ts`) doit être gérée **dans
`restoreFromHash()`**, jamais seulement dans le `init()` de `main.ts`. Changer `location.hash`
sur une page déjà chargée ne déclenche qu'un `popstate` (donc `restoreFromHash()`), jamais un
vrai rechargement : un lien géré uniquement au démarrage semble fonctionner en test manuel
(ouverture d'un nouvel onglet) mais échoue silencieusement si l'appli tournait déjà dans l'onglet
visé : deux régressions réelles de ce type ont été trouvées et corrigées ainsi cette session.
Si la route porte un identifiant dynamique (slug, jeton), `hashFor()` doit aussi savoir le
reconstruire, sinon `syncInitialHash()` l'efface silencieusement de l'URL au premier rendu.

## Retours de test (« Mon avis »)

Bouton « Mon avis » (`views/feedback.ts`) sur les écrans connectés, jamais sur les pages publiques : un formulaire par-dessus l'écran en cours (type parmi bloquée, bizarre, idée, j'aime ; message ; étape de la fiche de mission ; capture facultative, 1 200 px et 170 ko au plus, `SCREENSHOT_LIMITS`). L'appli joint la vue, le projet ouvert et l'appareil ; le studio est relu côté serveur sur le projet, seulement s'il est à elle. `POST /feedback` (`http/feedback.routes.ts`, 30 par heure), table `feedback` supprimée avec le compte. Lecture et statut « Traité » dans `#/admin-retours` (`GET /admin/retours`). Missions de test : `frontend/src/lib/missions.ts` (13 codes : OP pour le parcours complet de l'opératrice, puis B1 à TB) ; la testeuse tape son code dans « Mon avis », voit sa mission et coche ses étapes (`prefs.mission`, `prefs.missionDone`, enregistrées une requête après l'autre pour qu'une case cochée vite ne soit pas effacée) ; le code part avec chaque retour (`feedback.mission`) et `GET /admin/testeuses` donne l'avancement. Ce n'est pas un chat : rien ne répond dans l'appli. `FEEDBACK=off` sur Render retire le bouton à la fin des tests, les retours restent lisibles.

## Documents de l'opératrice

`docs/tests/` : plan de test (pour l'opératrice seule), aide-mémoire, messages aux testeurs, fiches de mission à envoyer (`missions/`), et leurs sources ReportLab (`sources/`, à lancer depuis ce dossier : `python3 memo.py ../aide-memoire.pdf`). Les missions de l'appli (`frontend/src/lib/missions.ts`) et les fiches doivent dire la même chose. `docs/legal/` : démarches pour être en règle. Le dépôt est privé.

## Espace de gestion (compte admin)

Le compte admin (`ADMIN_EMAILS`, email confirmé) ne voit pas l'appli des clientes : `render.ts` renvoie tout écran client vers `#/admin`, et une autre qui ouvre une page de gestion voit `NotFound()`. Six pages dans `AdminShell` (`views/admin-shell.ts`, navigation propre, Paiements hors de la barre du bas) : Aperçu `#/admin` (`GET /admin/apercu`), Retours `#/admin-retours` (export CSV, `lib/feedbackCsv.ts`), Missions `#/admin-missions`, Comptes `#/admin-comptes` (`GET /admin/comptes`, renvoyer le code, suppression définitive avec l'email retapé, jamais un compte de gestion), Service `#/admin-service` (`views/admin-manage.ts` : santé des 24 h, coût réel par studio, réglages), Paiements `#/admin-paiements`. Coût par projet : chaque requête ouvre un contexte (`withUsageContext`, index.ts), `tagUsage(p.id, p.studio)` y rattache les appels dès que le projet est connu (création dans orchestrator.ts, routes d'un projet existant), colonnes `project_id`, `studio`, `failed` de `ai_calls` ; la lecture de la demande reste sans projet. En mémoire, `recordAiCall` garde maintenant les 5 000 derniers appels. Réglages (`backend/src/settings.ts`, table `settings`) : « Mon avis » ouvert ou fermé, plafonds Gemini du jour et du mois pour tout le monde (`AI_MONTHLY_BUDGET_USD`, 0 par défaut : sans plafond) et une enveloppe par compte sur une période (`AI_USER_BUDGET_USD` depuis `AI_USER_BUDGET_SINCE`, 0 par défaut : celle qui l'a vidée est seule arrêtée, les autres continuent ; la case photo le dit au lieu de « Photo non générée », `photosPaused` posé par `presentProject`). Ce sont des protections de la période de test, pas des crédits de cliente : cette politique reste à décider, appliqués sur `env` au démarrage et à chaque changement, ils priment sur Render. `isAdmin` vient de `/auth/me`, la garde reste `requireAdmin` côté serveur. L'opératrice essaie Wura avec un compte ordinaire.

## Mise en ligne

Domaine `wurastudio.app` (Hostinger, DNS chez Hostinger, posé le 23 octobre 2026) : `wurastudio.app` sert le frontend (Vercel, `www` redirige en 308), `api.wurastudio.app` le backend (Render, CNAME vers `ai-studio-8krd.onrender.com`, qui reste joignable). Base Postgres chez Neon (projet « wura », Francfort, connexion directe sans pooler), depuis le 23 octobre 2026 : l'ancienne base gratuite Render expirait et faisait tomber le site. Emails Resend depuis `bonjour@wurastudio.app` (DKIM, `send`, `rsend`, `_dmarc` dans les DNS). Variables : Vercel `VITE_API_BASE=https://api.wurastudio.app` (type Config, pas Secret : Vercel refuse un `VITE_` secret ; redéployer après tout changement, la valeur est figée au build), Render `FRONTEND_URL=https://wurastudio.app`, `PUBLIC_BASE_URL=https://api.wurastudio.app`. `index.html` (`og:url`, `og:image` absolus pour les aperçus WhatsApp), `sitemap.xml` et `robots.txt` portent le domaine en dur.

## Divers

- Catch-all de `render.ts` : un hash bien formé mais inconnu affiche `NotFound()`
  (`frontend/src/views/not-found.ts`), pas le tableau de bord par défaut.
- Formulaires RSVP publics (`views/public.ts`, `views/invite.ts`) : honeypot (`.hp-field`,
  champ `website`) contre les robots basiques, vérifié côté serveur dans `public.routes.ts`
  (un champ rempli renvoie un faux succès sans rien écrire). Pas de CAPTCHA : le rate-limiting
  existant suffisait, éviter un tiers qui contredirait la politique « zéro tracker ».

- Navigation (2 décembre 2026, « trop chargé, publicitaire ») : 4 entrées seulement, Accueil,
  Studios, Mes projets, Profil (`views/side.ts`, ordinateur et barre du bas). Abonnement,
  Parrainage, mode sombre, Aide, installation et déconnexion vivent dans Profil ; Inspirations
  s'ouvre depuis la page Studios. Accueil connecté (`views/dashboard.ts`) : le champ « Que veux-tu
  créer ? » puis les 4 derniers projets (photo, titre, studio), rien d'autre. Plus de « Maison de
  Création » sous le logo dans l'appli (gardé dans les textes partagés et les PDF).
- Contact WhatsApp (`frontend/src/lib/whatsapp.ts`) : lien wa.me vers l'opératrice dans la page
  Aide, le pied de page et l'écran de paiement (la peur de l'arnaque freine le paiement MoMo à
  distance). Numéro dans `VITE_WHATSAPP_NUMBER` (`frontend/.env.local`, jamais dans le code) ;
  vide, aucun lien. Un humain joignable, pas un chatbot.

## À ne pas faire

- Ne pas réintroduire une barre de conversation flottante.
- Ne pas faire calculer des totaux ou des quantités par le modèle.
- Ne pas afficher une sortie de modèle qui n'a pas passé la validation.
- Ne pas réintroduire de dessin SVG ni d'image de banque à la place d'une photo manquante : la case « Photo non générée » avec son bouton Régénérer est volontaire, pour qu'un projet ne reste jamais avec un visuel générique.
- Ne pas présenter Beauty Studio comme un outil de diagnostic médical. Conseil et organisation uniquement.
