# Audit Complet et Limites du Projet : Wura

> Document d'époque : il décrit Wura quand l'appli avait cinq studios. Depuis le 29 décembre 2026 il ne reste que la marque ; tout ce qui concerne Event, Beauty, Carrière et Money ne s'applique plus.

Ce document dresse l'état des lieux sans complaisance des limites, dettes techniques, verrous opérationnels, et axes d'amélioration de l'application **Wura**, couvrant à la fois l'architecture globale, le modèle économique, l'expérience utilisateur, l'identité visuelle et l'organisation logique de chacun des studios.

---

## Sommaire
1. [Limites Systémiques & Structurelles](#1-limites-systémiques--structurelles)
   - Technique & Architecture
   - Infrastructure & Scalabilité
   - Modèle IA & Dépendance Fournisseur
   - Business & Monétisation
   - Sécurité, Données Personnelles & Légal
2. [Audit de l'Application en Elle-Même](#2-audit-de-lapplication-en-elle-même)
   - Design System, Ergonomie & Visuel
   - Navigation Globale & Cycle de Vie des Projets
   - Découverte & Création (« Make it Real » & Wizard)
3. [Organisation Logique Studio par Studio](#3-organisation-logique-studio-par-studio)
   - Studio Event (Classique vs Cérémonie)
   - Studio Brand (Identité, Produits & Lancement)
   - Studio Beauty (Routines, Catalogues & Looks)
   - Studio Carrière / Tech (Candidature, Entretien, Étude de cas)
   - Studio Money (Budget 50/30/20, Rentabilité Business & Épargne)
4. [Incohérences & Bogues Identifiés dans le Code](#4-incohérences--bogues-identifiés-dans-le-code)
5. [Plan d'Action Recommandé pour la Correction](#5-plan-daction-recommandé-pour-la-correction)

---

## 1. Limites Systémiques & Structurelles

### A. Technique & Architecture
* **Stockage des images en `data:` URIs (Base64) dans la base de données :**
  * *Problème :* Chaque image générée par Gemini est injectée en Base64 dans `modules.images[clé].url`. Un projet complet peut embarquer de 1 à 2 Mo de chaînes encodées dans les colonnes JSONB de PostgreSQL.
  * *Impacts :* Gonflement artificiel de la base, requêtes HTTP `GET /projects/:id` très lourdes, saturation de la bande passante mobile des utilisatrices, dégradations des performances de rendu.
  * *Remède :* Téléverser les flux binaires vers un stockage objet (Cloudflare R2 ou AWS S3) et ne stocker qu'une URL courte en base.
* **Frontend Vanilla TypeScript & Routage par Hash :**
  * *Problème :* L'absence de framework déclaratif confère une grande légèreté, mais impose une gestion manuelle du DOM et du routage par hash (`location.hash`). Les expressions régulières sur les URL avec paramètres (`#/i/:slug`, `#/reset-password?token=...`) sont fragiles lors des navigations complexes ou des retours en arrière (`popstate`).
* **Absence de verrous optimistes / Concurrence :**
  * *Problème :* Si un projet est ouvert dans deux onglets ou simultanément sur smartphone et ordinateur portable, la dernière sauvegarde écrase silencieusement la précédente sans vérification de version (`updatedAt`).

### B. Infrastructure & Scalabilité
* **Minuteur de rappels en mémoire de processus (`setInterval`) :**
  * *Problème :* Les rappels d'événements à J-2 sont surveillés par une boucle `setInterval` dans le processus Node.js (`backend/src/email/reminders.ts`).
  * *Risques :* 
    1. Si le serveur s'éteint ou s'endort (ex. plan Render gratuit), les rappels ne partent pas.
    2. Si le backend est mis à l'échelle sur 2 instances ou conteneurs, les rappels partent en doublon.
  * *Remède :* Déporter l'exécution vers un cron HTTP externe ou une table de jobs (ex. `pg-boss` / Redis + BullMQ).
* **Absence de file de travail asynchrone (Background Jobs) :**
  * *Problème :* La génération complète des modules et des images s'exécute pendant la connexion HTTP (même si elle est découpée en flux NDJSON). Si un reverse-proxy coupe la connexion après 30 ou 60 secondes, le projet reste orphelin ou partiellement généré.
* **Absence de synchronisation en temps réel (WebSockets) :**
  * *Problème :* Aucune mise à jour push. Quand un invité répond au RSVP ou que l'administrateur valide un paiement, l'organisatrice doit obligatoirement rafraîchir manuellement la page.

### C. Modèle IA & Dépendance Fournisseur
* **Monoculture Google Cloud (Gemini) :**
  * *Problème :* Tout le produit repose sur une unique clé Gemini (`gemini-3.8-flash` pour le texte structuré, `gemini-3.1-flash-image` pour les photos).
  * *Risques :* Aucune redondance si l'API subit des pannes, des hausses tarifaires ou des limitations de quota (RPM).
* **Faux positifs des filtres de sécurité (Safety Filters) :**
  * *Problème :* Sur des termes liés au corps, aux soins intimes, au maquillage ou aux tenues de cérémonies traditionnelles ouest-africaines, les filtres de modération Google peuvent bloquer la génération sans que le prompt ne soit inapproprié.
* **Coût unitaire des images :**
  * *Problème :* Une création complète Event consomme environ 0,25 $ (~150 FCFA) de photos, et 0,20 $ pour Brand. Sur un projet à 1 500 FCFA, quelques régénérations d'images successives effacent la marge bénéficiaire.

### D. Business & Monétisation
* **Le goulet d'étranglement du Mobile Money (MoMo) manuel :**
  * *Problème :* La cliente transfère l'argent sur le numéro de l'opératrice, qui doit valider manuellement la transaction sur `#/admin-paiements`.
  * *Impacts :* Déblocage différé la nuit ou les week-ends, friction d'achat, risque de litige ou d'erreur humaine.
  * *Remède :* Intégration d'un agrégateur automatisé par webhook (Kkiapay ou FedaPay).
* **Rétention faible sur les événements :**
  * *Problème :* Un événement festif (mariage, baptême, anniversaire) est un événement ponctuel. L'utilisatrice consomme son projet et ne revient pas naturellement chaque mois, rendant l'abonnement "Créatrice" peu attractif pour le grand public.

### E. Sécurité, Données Personnelles & Légal
* **Stockage de données sensibles dans le `localStorage` :**
  * *Problème :* Les coordonnées du CV (nom, email, téléphone, ville) sont écrites en clair dans le `localStorage` du navigateur.
  * *Risque :* Sur un ordinateur partagé (cybercafé, université, poste de travail partagé), la personne suivante peut consulter ces données personnelles.
* **RGPD et Code du Numérique (Bénin / APDP) :**
  * *Problème :* Le système collecte les noms et emails d'invités tiers via le formulaire public de RSVP sans case de consentement explicite à la conservation des données.

---

## 2. Audit de l'Application en Elle-Même

### A. Design System, Ergonomie & Visuel
* **Déséquilibre visuel de la couverture (`Cover`) selon le studio :**
  * En *Event* et *Brand*, la mosaïque d'en-tête est riche (photo moodboard, invitation/logo stylisé, palette).
  * En *Beauty* (sans focus ongles) ou en *Tech/Carrière*, la couverture se réduit à de simples blocs de texte gris sur fond clair (`ced-mood txt`), donnant une impression d'inachèvement ou de page vide.
* **Absence d'états de chargement locaux (Skeletons / Spinners) :**
  * Lors d'une régénération de module (ex. clic sur "Régénérer" ou sur une puce d'action), il n'y a aucun indicateur de chargement immédiat sur la carte ciblée. L'utilisatrice peut croire que son clic n'a pas été pris en compte.
* **Gestion brutale de la barre d'assistance IA (`✦`) :**
  * L'encart de prompt IA (`.ask`) s'insère directement entre la couverture et les onglets, provoquant un saut visuel brusque (layout shift) de tout le contenu de la page lorsqu'on l'ouvre ou la referme.
* **Erreurs silencieuses et cartes indisponibles :**
  * Quand un module ne parvient pas à se générer, la carte affiche un texte terne : `<p class="note">Indisponible pour le moment.</p>`. Aucun bouton explicite « Réessayer la génération » n'est proposé au sein de la carte.
* **Lisibilité et zones tactiles sur mobile :**
  * Les pastilles de couleurs des palettes (`.style-dot`, `.pv-sw`) ont un diamètre parfois trop étroit pour un usage tactile sur smartphone, augmentant le risque d'erreur de sélection.

### B. Navigation Globale & Cycle de Vie des Projets
* **Pas de corbeille ni d'archivage :**
  * Les projets s'accumulent indéfiniment sur le tableau de bord sans possibilité de les classer, de les archiver comme "Terminés", ou de les filtrer par studio.
* **Absence de duplication de projet :**
  * Impossible de cloner un projet existant pour réutiliser une structure ou décliner une variante.
* **Déconnexion brutale :**
  * Le bouton "Déconnexion" dans la barre latérale déclenche une déconnexion immédiate sans boîte de dialogue de confirmation, risquant de surprendre l'utilisatrice en pleine session.

### C. Découverte & Création (« Make it Real » & Wizard)
* **Tunnel aveugle depuis le Dashboard ("Make it real") :**
  * Sur la page d'accueil, le champ libre invite à taper une idée sans choisir de studio. L'IA déduit alors le studio en arrière-plan. Si elle se trompe (ex. confondre la création d'une marque de maquillage avec une routine beauté personnelle), l'utilisatrice est envoyée dans le mauvais studio sans confirmation préalable.
* **Perte du brouillon en cas d'erreur réseau :**
  * Si la connexion coupe pendant la saisie du brief ou le streaming, les champs tapés dans le wizard peuvent être réinitialisés.

---

## 3. Organisation Logique Studio par Studio

### A. Studio Event
* **Confusion entre Événement Classique et Cérémonie :**
  * Les types "Mariage", "Dot", "Baptême" sont regroupés sous Event dans le wizard, mais constituent en réalité un sous-produit totalement différent :
    1. Les onglets changent du tout au tout (`temps`, `pagne`, `cotisations`, `roles`).
    2. Le prix change (3 000 FCFA d'office, même pour le premier projet qui est censé être gratuit dans l'esprit de l'utilisatrice).
  * *Recommandation :* Rendre la distinction explicite dès l'entrée du studio, ou scinder "Événements festifs" et "Cérémonies familiales".
* **Absence du canal roi en Afrique : WhatsApp :**
  * L'invitation offre un bouton "Copier le lien" et "Télécharger". Il manque un bouton direct **« Partager sur WhatsApp »** ouvrant l'application avec le texte d'invitation pré-rempli et le lien d'accès.
* **Suivi des dépenses réelles difficile :**
  * Le budget propose des estimations (`est`), mais la saisie des dépenses effectives (`spent`) n'est pas ergonomique au quotidien.

### B. Studio Brand
* **Désynchronisation lors du changement de nom de marque :**
  * Le bouton "Choisir ce nom" met à jour le titre du projet. Cependant, les photos de packaging et de produits générées avec le premier prompt conservent l'ancien nom ou l'ancienne ambiance, créant une incohérence visuelle tant qu'une régénération manuelle coûteuse n'est pas relancée.
* **Impossibilité de modifier la collection manuellement :**
  * Les 4 produits générés et leurs prix en FCFA sont en lecture seule. L'utilisatrice ne peut pas ajouter un article à la main, ajuster un prix ou corriger une description sans passer par un prompt IA.
* **Manque d'export du Brand Kit :**
  * L'utilisatrice ne peut exporter ni son logo en PNG/SVG détouré, ni une planche récapitulative (charte graphique) pour son imprimeur.

### C. Studio Beauty
* **Prolifération des onglets (jusqu'à 10 onglets) :**
  * Selon le focus sélectionné, la barre d'onglets peut aligner : *Profil, Mon planning, Routines, Soin cheveux, Lèvres, Dents, Corps, Looks, Shopping, Board*. Sur mobile, cela force un défilement horizontal excessif.
  * *Recommandation :* Regrouper par piliers (ex. *Mon Profil & Planning*, *Mes Routines de Soins*, *Looks & Nail Art*, *Shopping*).
* **Déconnexion entre Routines et Shopping List :**
  * Les produits recommandés dans l'onglet Shopping (marques locales ou internationales) ne sont pas reliés aux étapes concrètes de la routine du matin ou du soir. L'utilisatrice ne sait pas quel produit acheté correspond à quelle étape de sa routine.
* **Lenteur perçue sur le Nail Art :**
  * L'intégration de la photo de la main est excellente, mais la régénération des vignettes d'ongles n'offre aucun aperçu rapide avant génération définitive.

### D. Studio Carrière (clé interne `tech`)
* **Inadéquation du vocabulaire pour les métiers non-tech :**
  * Le studio s'est ouvert aux métiers du commerce, de la santé, de l'artisanat. Cependant, l'entrée "Étude de cas" propose des notions comme "Post LinkedIn" ou "Mockup d'écran", qui n'ont aucun sens pour une infirmière, une couturière ou une gérante de magasin.
* **Fragilité de l'impression PDF (`window.print()`) :**
  * Le téléchargement du CV et de la lettre repose sur l'impression native du navigateur. Sur smartphone, l'impression génère souvent des sauts de page désastreux, coupe des sections ou fait apparaître les en-têtes d'URL.
* **Absence de synchronisation cloud des coordonnées :**
  * Si l'utilisatrice prépare sa candidature sur son téléphone et souhaite imprimer depuis un cybercafé, ses coordonnées saisies disparaissent car elles sont isolées dans le `localStorage` local.

### E. Studio Money (clé interne `money`)
* **Parcours et granularité financière :**
  * Trois volets distincts : **Budget mensuel 50/30/20** (postes et enveloppes MoMo / Cash), **Rentabilité Business** (marge unitaire, seuil de rentabilité / point mort), et **Objectif Épargne** (challenge par paliers et coussin de sécurité).
  * *Point fort :* Approche pragmatique adaptée aux réalités ouest-africaines (gestion en FCFA, enveloppes MTN MoMo et liquidités réelles).
  * *Améliorations requises :* Adapter la saisie aux petits commerces informels et garantir la cohérence des indicateurs affichés sur le tableau de bord (Board).

---

## 4. Incohérences & Bogues Identifiés dans le Code

1. **Bogue sur la carte Positionnement du Board (`frontend/src/views/board.ts` L.19) :**
   * *Constat :* Le code lit `m.strategy.positioning || m.strategy.pitch`.
   * *Réalité du schéma :* Le schéma Zod backend (`backend/src/ai/schemas.ts`) utilise la clé française `positionnement`.
   * *Conséquence :* La tuile "Positionnement" sur le tableau Board d'une marque est **systématiquement vide**.
2. **Types `any` dans `frontend/src/types.ts` sur `modules` :**
   * `Project.modules` est typé en `Record<string, any>`, ce qui empêche le compilateur TypeScript d'attraper les erreurs de clés entre backend et frontend.
3. **Absence de bouton de régénération sur les photos d'ongles secondaires :**
   * Si la photo de la main est modifiée, les photos `nail0` et `nail1` sont effacées mais l'interface ne met pas toujours en évidence le moyen de les relancer unitairement.

---

## 5. Plan d'Action Recommandé pour la Correction

| Priorité | Chantier | Impact |
| :--- | :--- | :--- |
| **P0 - Immédiat** | Corriger le bogue de positionnement dans `board.ts` et typer proprement les modules | Répare l'affichage du Board |
| **P0 - Immédiat** | Ajouter un bouton "Partager sur WhatsApp" avec message pré-formaté sur l'invitation Event | Décuple la viralité réelle |
| **P1 - Ergonomie** | Regrouper les 10 onglets de Beauty Studio en 4 sections thématiques | Rend le studio utilisable sur mobile |
| **P1 - Ergonomie** | Ajouter des états de chargement (skeletons/spinners) sur chaque régénération | Supprime le doute utilisateur |
| **P1 - Produit** | Permettre l'édition manuelle simple des listes (produits Brand, budget Event) | Évite la dépendance totale à l'IA pour corriger une faute |
| **P2 - Infra** | Remplacer le `setInterval` des rappels par un déclencheur fiable | Garantit la délivrabilité des emails J-2 |
| **P2 - Stockage** | Migrer les photos Base64 vers un stockage objet (Cloudflare R2) | Divise par 10 le poids de la base et du réseau |
| **P2 - Export** | Mettre en place une génération propre de PDF vectoriel côté serveur pour les CV | Assure un rendu professionnel parfait |
