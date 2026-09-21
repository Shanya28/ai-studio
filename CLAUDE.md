# AI Studio for Girls

Contexte pour Claude Code. Lis ce fichier avant toute modification.

## Ce qu'est le produit

Un atelier en ligne où une utilisatrice arrive avec une idée floue et repart avec un projet monté. Trois studios : Event (événements), Brand (marques), Beauty (routines et looks). Public visé : femmes de 18 à 35 ans, contexte Afrique de l'Ouest, Cotonou, monnaie FCFA.

Ce n'est pas un chatbot. L'IA est intégrée dans chaque module sous forme d'actions, pas dans une barre de conversation. Si une évolution ramène une interface de chat au centre, elle va contre l'intention du produit.

## État réel du dépôt

| Partie | État |
| --- | --- |
| `frontend/` | Vrai projet Vite + TypeScript vanilla (pas de framework). Branché sur l'API : auth JWT, création de projet en flux, actions IA de module, assistant, éditions manuelles, RSVP public. |
| `backend/` | API réelle en TypeScript. Compile, 75 tests passent. Couche IA branchée sur l'API Anthropic (texte) et Cloudflare Workers AI, FLUX.1 schnell (images), avec un fournisseur factice quand la clé manque. Chaque appel Anthropic est écrit dans `ai_calls` quand le stockage est Postgres. Un jeu d'évaluations (`npm run eval`) juge la pertinence des générations, pas seulement leur structure. |
| Liaison des deux | Faite, diffusion en flux comprise : l'écran de génération suit les modules au fur et à mesure qu'ils arrivent, plus une attente chronométrée. |

## Commandes

```bash
cd backend && npm install
npm run dev        # http://localhost:3000
npm test           # 75 tests, aucune clé API requise (le script vide lui-même les clés du .env :
                   #   sinon 27 projets Event/Brand de test consommeraient 27 images Cloudflare)
npm run eval        # jeu d'évaluations de pertinence, voir plus bas (texte seulement, images coupées)
npm run typecheck

cd ../frontend && npm install
npm run dev         # http://localhost:5173, nécessite le backend sur :3000
npm run build        # tsc -b && vite build
npm run typecheck
```

Sans `ANTHROPIC_API_KEY` le backend tourne en mode maquette, sans `DATABASE_URL` il stocke en mémoire, sans `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` les moodboards et packagings retombent sur la scène SVG. Les trois modes sont annoncés sur `GET /health`.

## Règle d'architecture qui ne se négocie pas

**Le modèle décide, le serveur calcule.**

Le modèle renvoie des parts de budget, des ratios par invitée, des décalages en minutes. Jamais un total, jamais une quantité, jamais un horaire absolu, jamais un pourcentage de progression. Toute l'arithmétique vit dans `backend/src/domain/` et est couverte par des tests.

Si tu ajoutes un module, respecte cette frontière : un schéma Zod pour la partie créative, une fonction déterministe pour la partie chiffrée.

## Conventions

- Toute l'interface et tous les textes générés sont en français.
- Pas de tiret cadratin. Virgule, deux-points ou point médian.
- Aucun emoji, ni dans l'interface (icônes en SVG ou texte plutôt qu'un pictogramme), ni dans les textes générés par le modèle (voir HOUSE_RULES, backend/src/ai/prompts/common.ts).
- TypeScript strict côté backend et côté frontend. Pas de `any` sauf sur les structures JSON dynamiques déjà typées loosely (`Project.modules`).
- Toute sortie de modèle passe par un schéma Zod avant d'exister. Aucune donnée non validée n'atteint l'interface.
- L'assistant renvoie des opérations d'une liste fermée (`PatchOpSchema`), jamais du texte appliqué directement.
- Les nouveaux visuels sont dessinés en SVG à partir de la palette du projet, jamais des images de banque figées.
- Identité visuelle : crème `#FCF8F6`, blush `#F1DED7`, bois de rose `#B9837A`, prune `#3A2A2D`. Polices Fraunces pour les titres, Instrument Sans pour le texte.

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
  lib/svg.ts                  scene, invSVG, logoSVG, nailSVG : dessin SVG, inchangé depuis le prototype
  lib/palettes.ts, lib/invitation.ts, lib/zones.ts   données de référence
  panels/event.ts, panels/brand.ts, panels/beauty.ts  rendu des zones par studio
  views/                       une vue par écran (landing, auth, dashboard, create, project, public, ...)

backend/src/
  ai/schemas.ts              contrats Zod de toutes les sorties
  ai/client.ts               appel Anthropic, outil forcé, validation, réparation, coût
  ai/mock.ts                 fournisseur factice conforme aux schémas
  ai/images.ts               generateImage() : appelle Cloudflare Workers AI (FLUX.1 schnell) si
                               les identifiants Cloudflare sont renseignés, null sinon (repli SVG)
  ai/orchestrator.ts         brief, modules en parallèle, derive(), assistant, createProjectStreaming()
  ai/prompts/                règles maison et un fichier par studio
  domain/                    argent, quantités, progression
  store/                     interface unique, mémoire ou Postgres, recordAiCall() (no-op en mémoire)
  http/                      routes, JWT, limites de débit, erreurs

evals/                       jeu d'évaluations de pertinence (npm run eval), distinct de tests/
  cases.ts                   demandes représentatives, une par studio et par ambiance
  guardrails.ts              vérifications déterministes sur une vraie génération de bout en bout
                               (budget cohérent, quantités qui montent avec le nombre d'invitées, ...)
  judge.ts                   jugement du modèle (cohérence, ton) : actif seulement en mode Anthropic
  run.ts                     lance les deux, imprime un rapport, code de sortie non nul si un
                               garde-fou déterministe échoue (les notes du juge restent indicatives)
```

`POST /projects` reste synchrone (utilisé tel quel par les tests et par tout appelant qui veut juste le résultat final). `POST /projects/stream` fait la même création mais répond en NDJSON, un événement `{type:"project"}` dès que le brief est lu, un `{type:"module", name}` à chaque module qui arrive, un `{type:"done"}` à la fin. `frontend/src/lib/api.ts` (`apiStream`) et `frontend/src/views/create.ts` (`submitCreate`) sont les seuls consommateurs ; `frontend/src/views/generating.ts` colore chaque carte selon l'état réel plutôt qu'un minutage fixe.

**Images.** `ai/images.ts` appelle Cloudflare Workers AI (modèle `@cf/black-forest-labs/flux-1-schnell`, 4 étapes, appel REST classique sans Worker à déployer) une fois par projet (moodboard en Event, packaging en Brand), avec `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_API_TOKEN`. Choisi à la place d'OpenAI (gpt-image-1, payant) pour son palier gratuit récurrent : 10 000 neurons par jour (remis à zéro à 00:00 UTC), une image 1024×1024 en 4 étapes en coûte 172,8 (4 tuiles × (4,8 + 4 étapes × 9,6) : le coût par étape s'applique à chaque tuile, constaté le 21 septembre 2026 avec un quota épuisé après 59 images), soit ~57 images par jour, et Cloudflare s'engage à ne pas entraîner ses modèles sur le contenu envoyé ni à le conserver (contrairement au palier gratuit de Gemini, qui n'offre d'ailleurs aucun modèle image). Sans identifiants, sur une erreur réseau ou une réponse inattendue, `generateImage()` renvoie `null` plutôt que de faire échouer la génération du projet : la photo est un bonus, jamais une dépendance dure. L'image (JPEG en base64) est stockée en URI `data:` dans `modules.moodboardImage.url` / `modules.packagingImage.url` (assez lourde dans le JSON du projet : acceptable pour ce projet, à surveiller si le volume de projets grandit). Le frontend (`lib/svg.ts`, fonction `photoOr`) affiche la vraie photo si elle existe, sinon la scène SVG habituelle.

**Journal des appels modèle.** `ai/client.ts` (`onUsage`) signale chaque appel (module, latence, jetons, coût, `userId`) ; `projects.routes.ts` branche ce signal sur `store.recordAiCall()` au démarrage. En Postgres, chaque appel est une ligne dans `ai_calls`. En mémoire, `recordAiCall()` ne fait rien : le suivi léger de `GET /projects/_usage/recent` reste servi par le cache en mémoire de `ai/client.ts` (`getUsage()`), qui existait déjà et n'a pas besoin de la base pour un process qui ne persiste rien de toute façon. Les appels images (Cloudflare) ne passent pas encore par ce journal, seuls les appels Anthropic sont couverts.

**Jeu d'évaluations (`npm run eval`).** Distinct de `npm test` : les tests vérifient qu'une sortie fabriquée à la main respecte un schéma ou un calcul, l'évaluation juge une vraie génération de bout en bout (mode maquette ou modèle réel selon l'environnement) sur trois axes : budget cohérent, quantités proportionnelles au nombre d'invitées, ton respecté. Les garde-fous déterministes (`evals/guardrails.ts`) tournent toujours et font échouer la commande s'ils cassent. Le jugement de pertinence (`evals/judge.ts`, cohérence et ton notés sur 5 par le modèle) ne tourne qu'avec `ANTHROPIC_API_KEY` : sans clé, il est annoncé comme ignoré plutôt que de renvoyer un score fabriqué et trompeur. En construisant ces garde-fous, deux défauts réels du fournisseur factice sont apparus et ont été corrigés : `fabricate()` (dans `ai/mock.ts`) donnait le même texte et le même nombre à chaque élément d'un tableau (les trois noms de marque proposés étaient identiques), et son repli pour la liste de courses beauté ignorait le budget annoncé.

## Chantier suivant

La feuille de route initiale (câbler le frontend, l'extraire en projet Vite, diffuser en flux, brancher les images, journaliser les appels, évaluer la pertinence) est terminée. Les priorités suivantes se décident à l'usage plutôt que d'en fabriquer d'avance ; voir « Limites connues côté frontend » ci-dessous pour les manques déjà identifiés.

## Authentification, paiement et emails

- **Mot de passe oublié.** `POST /auth/forgot-password` / `POST /auth/reset-password` (backend/src/http/auth.routes.ts), jeton à usage unique haché en base (`backend/src/domain/passwordReset.ts`, table `password_resets`), jamais stocké en clair. L'email part via `backend/src/email/index.ts` (API Resend, `RESEND_API_KEY`) ; sans clé, le lien est journalisé côté serveur au lieu d'être envoyé (mode maquette, même esprit que l'IA et les images).
- **Suppression de compte.** `DELETE /auth/me` (mot de passe requis en plus du jeton de session), `store.deleteUser()` : cascade Postgres (`on delete cascade`/`set null`, voir schema.sql) reproduite à la main dans `memory.ts`. Bouton dans Profil, sous « Zone dangereuse ».
- **Paiement.** Trois modes dérivés de la présence de variables d'environnement (`backend/src/env.ts`, `paymentMode`) : `kkiapay` (`KKIAPAY_SECRET`, non implémenté, lève volontairement), `momo_manual` (`MOMO_MANUAL_NUMBER`, la cliente paie à la main sur ce numéro puis confirme, `POST /billing/momo/mark-sent`), sinon `sandbox`. La confirmation manuelle des paiements `momo_manual` se fait depuis `#/admin-paiements` (`backend/src/http/admin.routes.ts`, réservé à `ADMIN_EMAILS`), qui appelle `settlePayment()` exactement comme un webhook réel le ferait.
- **Espace admin.** `requireAdmin` (backend/src/http/middleware.ts) : une liste d'emails (`ADMIN_EMAILS`), pas un rôle en base, cohérent avec un service à une seule opératrice pour l'instant.
- **Rappel programmé (Event Studio).** `Project.reminderScheduledAt`/`reminderSentAt`, réglable via `PATCH /projects/:id`. Un minuteur en mémoire de processus (`backend/src/email/reminders.ts`, `setInterval` dans `index.ts`, jamais dans `createApp()` : les tests l'appellent des dizaines de fois) vérifie chaque minute et envoie par email (Resend) le message « Rappel (J-2) » du module Messages à chaque invitée de `guestList` qui a un email renseigné (ajouté par l'organisatrice ou laissé par l'invitée elle-même via le lien public). Volontairement email et pas WhatsApp/Instagram/Snapchat : ces réseaux n'offrent pas d'API ouverte permettant d'envoyer à la place de l'organisatrice sans compte professionnel vérifié (WhatsApp) ou sans que l'invitée ait déjà écrit en premier (Instagram) ; Snapchat n'a pas d'API de ce type du tout.

## Limites connues côté frontend

- La confirmation des paiements MoMo manuels est humaine, pas automatique : pas de webhook, l'opératrice vérifie dans son appli MoMo avant de confirmer depuis `#/admin-paiements`.
- Le minuteur de rappels ne survit pas à une mise en veille du serveur (plan gratuit Render par exemple) : suffisant pour un service à faible volume, un déclencheur externe (cron HTTP) serait plus robuste si ça devient un problème réel.
- Un onglet déjà ouvert ne voit pas un changement survenu côté serveur (ex. un rappel envoyé par le minuteur) tant que la page n'est pas rechargée ou renavigée : aucun sondage ni websocket, cohérent avec le reste de l'appli.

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

## Divers

- Catch-all de `render.ts` : un hash bien formé mais inconnu affiche `NotFound()`
  (`frontend/src/views/not-found.ts`), pas le tableau de bord par défaut.
- Formulaires RSVP publics (`views/public.ts`, `views/invite.ts`) : honeypot (`.hp-field`,
  champ `website`) contre les robots basiques, vérifié côté serveur dans `public.routes.ts`
  (un champ rempli renvoie un faux succès sans rien écrire). Pas de CAPTCHA : le rate-limiting
  existant suffisait, éviter un tiers qui contredirait la politique « zéro tracker ».

## À ne pas faire

- Ne pas réintroduire une barre de conversation flottante.
- Ne pas faire calculer des totaux ou des quantités par le modèle.
- Ne pas afficher une sortie de modèle qui n'a pas passé la validation.
- Ne pas remplacer les visuels générés par des images de banque sans solution de secours.
- Ne pas présenter Beauty Studio comme un outil de diagnostic médical. Conseil et organisation uniquement.
