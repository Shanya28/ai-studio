import { authToken } from "../lib/api";
import { Side } from "./side";
import { state, esc } from "../state";
import { whatsappUrl } from "../lib/whatsapp";

export interface FaqItem {
  id: string;
  category: "studios" | "boutique" | "ceremonie" | "paiements" | "ajustements" | "beaute" | "securite";
  categoryLabel: string;
  question: string;
  answerHtml: string;
  keywords: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  // Histoire & Origine
  {
    id: "histoire-nom-wura",
    category: "studios",
    categoryLabel: "Histoire & Identité",
    question: "Pourquoi l'Atelier s'appelle-t-il Wura ?",
    answerHtml: `
      <p><strong>Wùrà</strong> signifie <strong>« Or »</strong> en langue Yoruba.</p>
      <p>Dans la culture Yoruba, Wùrà désigne la matière la plus précieuse et inaltérable. L'or ne rouille jamais, conserve son éclat et se polit avec soin et fierté.</p>
      <p>Nous avons choisi ce nom car chaque projet façonné ici a une valeur inestimable :</p>
      <ul>
        <li><strong>Money Studio :</strong> Gérer ses finances, faire fructifier son argent et bâtir son indépendance. C'est l'or entre tes mains.</li>
        <li><strong>Carrière Studio :</strong> Structurer son CV, réussir ses simulations d'entretiens et propulser son ambition professionnelle.</li>
        <li><strong>Brand Studio :</strong> Bâtir son univers de marque, son identité visuelle et son catalogue commercial.</li>
        <li><strong>Event & Cérémonies :</strong> Honorer les moments précieux de la vie (mariages, dots, fêtes) gravés pour toujours.</li>
        <li><strong>Beauty Studio :</strong> Célébrer son corps, révéler son éclat naturel et se chérir comme un joyau rare.</li>
      </ul>
      <p>Wura t'aide à monter tes projets : tu décris ton idée en une phrase, et l'appli prépare le reste (textes, calculs, photos), que tu ajustes ensuite à ta façon.</p>
    `,
    keywords: "wura histoire nom yoruba signification or origine marque valeur atelier",
  },

  // Studios & Démarrage
  {
    id: "studios-comment-ca-marche",
    category: "studios",
    categoryLabel: "Studios & Démarrage",
    question: "Comment fonctionne chaque studio dans l'Atelier ?",
    answerHtml: `
      <p>L'Atelier réunit 5 studios spécialisés selon tes besoins :</p>
      <ul>
        <li><strong>Event Studio :</strong> Anniversaires, dîners intimes, soirées privées. Il élabore le budget, le rétroplanning minute par minute, la liste d'achats et une page d'invitation avec RSVP en direct.</li>
        <li><strong>Cérémonies & Fêtes :</strong> Mariages coutumiers, dots traditionnelles, baptêmes. Gestion du pagne officiel (famille et invité(e)s), rituels solennels et trésorerie MoMo dédiée.</li>
        <li><strong>Brand Studio :</strong> Nom de marque, charte graphique, packaging, persona client, plan éditorial réseaux sociaux et mini-site Link-in-Bio pour créatrices.</li>
        <li><strong>Beauty Studio :</strong> Diagnostics personnalisés, routines peaux noires et métissées, soins capillaires afro (types 3C à 4C, locks, tresses) et nail art.</li>
        <li><strong>Money Studio :</strong> Répartition de budget 50/30/20, calcul de marge unitaire pour commerçantes et seuil de rentabilité.</li>
        <li><strong>Carrière Studio :</strong> CV soigné, lettre de motivation percutante et simulation d'entretiens professionnels.</li>
      </ul>
    `,
    keywords: "studio event brand beauty money tech carriere fonctionnement atelier demarrage",
  },
  {
    id: "studios-pas-d-idee",
    category: "studios",
    categoryLabel: "Studios & Démarrage",
    question: "Que faire si je n'ai qu'une idée vague ou si je manque d'inspiration ?",
    answerHtml: `
      <p>Tu n'as pas besoin d'un brief parfait. Écris simplement ce qui te passe par la tête en quelques mots (par exemple : <em>« Soirée d'anniversaire chic pour 15 copines à Cotonou »</em> ou <em>« Petite marque de gloss hydratant »</em>).</p>
      <p>Tu peux aussi cliquer sur la section <strong>Inspirations</strong> depuis le menu pour explorer des projets complets déjà construits et les adapter à ton propre univers en un clic.</p>
    `,
    keywords: "inspiration idee vague modele template debut commencer",
  },
  {
    id: "studios-saisie-vocale",
    category: "studios",
    categoryLabel: "Studios & Démarrage",
    question: "Comment utiliser la saisie vocale pour dicter mes projets au micro ?",
    answerHtml: `
      <p>À côté de la zone de saisie sur la page d'accueil et dans les formulaires de création, clique sur l'icône de microphone. Autorise l'accès au micro de ton navigateur puis parle naturellement.</p>
      <p>Tes paroles sont retranscrites directement dans le texte. Tu peux ainsi concevoir ton projet les mains libres depuis ton smartphone ou ton ordinateur.</p>
    `,
    keywords: "micro microphone vocal dicter voix parole smartphone",
  },
  {
    id: "studios-reprendre-creation",
    category: "studios",
    categoryLabel: "Studios & Démarrage",
    question: "Comment reprendre une création en cours ou explorer un atelier spécifique ?",
    answerHtml: `
      <p>Dès ton arrivée sur le <strong>Tableau de bord</strong> :</p>
      <ul>
        <li>Le bloc <strong>« Reprendre ma création »</strong> met directement en lumière ton projet le plus récent, avec sa vignette d'atelier, ses couleurs et son niveau d'avancement. Clique sur <em>« Continuer cette création → »</em> pour rouvrir immédiatement ton espace de travail.</li>
        <li>Tu peux également formuler une nouvelle idée dans le champ de saisie rapide (au clavier ou au micro) pour lancer instantanément une création assistée.</li>
        <li>Pour choisir librement un univers parmi nos 5 ateliers complets (Événement & Cérémonies, Marque, Beauté, Carrière, Finances), ouvre l'onglet <strong>Studios</strong> dans le menu latéral.</li>
      </ul>
    `,
    keywords: "reprendre creation accueil tableau de bord continuer projet studios atelier demarrage",
  },
  {
    id: "studios-rechercher-projets",
    category: "studios",
    categoryLabel: "Studios & Démarrage",
    question: "Comment retrouver et filtrer rapidement mes projets créés ?",
    answerHtml: `
      <p>Dans l'onglet <strong>Projets</strong> (<em>Mes créations</em>) :</p>
      <ul>
        <li>Une barre de recherche instantanée est disponible en tête de galerie dès que tu possèdes des projets.</li>
        <li>Tu peux rechercher en direct par <strong>nom de création</strong>, par <strong>nom de studio</strong> (Event, Brand, Beauté, Carrière, Money), par <strong>ambiance</strong> (ex: <em>Élégant, Minimaliste, Royal</em>) ou par <strong>palette de couleurs</strong>.</li>
        <li>Pour effacer la recherche et réafficher l'ensemble de tes créations, clique sur la croix <strong>✕</strong> à droite du champ ou appuie simplement sur la touche <strong>Échap</strong>.</li>
      </ul>
    `,
    keywords: "rechercher chercher filtrer projets mes creations carnet trouver filtre mot cle",
  },

  // Boutique, Link-in-Bio & Devis
  {
    id: "boutique-link-in-bio",
    category: "boutique",
    categoryLabel: "Boutique & Devis",
    question: "Qu'est-ce que le mini-site Link-in-Bio pour créatrices et comment l'utiliser ?",
    answerHtml: `
      <p>Le mini-site <strong>Link-in-Bio</strong> est une page vitrine ultra-légère conçue pour remplacer Linktree avec une élégance sur-mesure. Elle regroupe :</p>
      <ul>
        <li>Le nom de ta marque, ton slogan et ta bio.</li>
        <li>Tes offres, services ou produits phares avec tarifs détaillés.</li>
        <li>Un bouton de commande directe vers ton WhatsApp avec un message pré-rédigé.</li>
        <li>Les photos de ta marque, générées dans tes couleurs : ambiance, collection, packaging.</li>
      </ul>
      <p>Pour l'activer, ouvre un projet dans <strong>Brand Studio</strong>, puis sélectionne l'onglet <em>Vitrine & Bio</em>.</p>
    `,
    keywords: "linkinbio link in bio linktree vitrine boutique instagram tiktok whatsapp vente",
  },
  {
    id: "boutique-devis-pdf",
    category: "boutique",
    categoryLabel: "Boutique & Devis",
    question: "Comment générer un devis ou une facture professionnelle en PDF ?",
    answerHtml: `
      <p>Dans n'importe quel projet de marque ou d'événement, clique sur le bouton <strong>Devis & Reçu Pro</strong> :</p>
      <ol>
        <li>Indique le nom de ta cliente et ses coordonnées.</li>
        <li>Ajoute les prestations ou articles vendus (quantité, prix unitaire en FCFA ou autre devise).</li>
        <li>Renseigne tes modalités d'acompte (ex: 50% à la réservation) et tes numéros de paiement.</li>
        <li>Clique sur <strong>Télécharger le PDF haute définition</strong> pour obtenir un document officiel prêt à imprimer ou à envoyer.</li>
      </ol>
    `,
    keywords: "devis facture recu pdf telecharger impression tarif prestation",
  },
  {
    id: "boutique-partage-whatsapp",
    category: "boutique",
    categoryLabel: "Boutique & Devis",
    question: "Comment envoyer un devis directement sur WhatsApp avec le récapitulatif ?",
    answerHtml: `
      <p>Dans la fenêtre du générateur de devis, clique sur <strong>Copier pour WhatsApp</strong> ou <strong>Ouvrir dans WhatsApp</strong>.</p>
      <p>Un message propre et structuré est généré avec la désignation de chaque prestation, le total, les conditions de paiement et tes coordonnées Mobile Money. Tu n'as plus qu'à l'envoyer en un clic à ta cliente.</p>
    `,
    keywords: "whatsapp devis message envoi direct partage mobile",
  },

  // Cérémonies, Mariages & Fêtes
  {
    id: "ceremonie-dot-coutumiere",
    category: "ceremonie",
    categoryLabel: "Cérémonies & Dot",
    question: "Comment organiser une dot traditionnelle ou un mariage coutumier ?",
    answerHtml: `
      <p>Lors de la création de ton événement, coche l'option <strong>Cérémonie traditionnelle</strong> ou choisis le type <em>Mariage / Dot</em>. L'Atelier configure un espace dédié aux coutumes :</p>
      <ul>
        <li>Le calendrier des temps solennels (accueil de la belle-famille, libations, présentation des présents, bénédiction parentale).</li>
        <li>La gestion des rôles d'honneur (porte-parole, maîtresse de cérémonie, témoins).</li>
        <li>L'organisation du pagne officiel pour créer une harmonie visuelle entre les familles.</li>
      </ul>
    `,
    keywords: "dot mariage coutumier ceremonie tradition famille rituel etapes",
  },
  {
    id: "ceremonie-pagne-officiel",
    category: "ceremonie",
    categoryLabel: "Cérémonies & Dot",
    question: "Comment gérer le pagne officiel de la famille et des invité(e)s ?",
    answerHtml: `
      <p>Dans l'onglet <strong>Cérémonie & Pagne</strong> de ton projet, tu peux consigner les références du pagne officiel (tissu wax, bazin, kente ou dentelle), les contacts des fournisseurs, les tarifs au coupon et les dates limites de confection pour les couturiers.</p>
      <p>Ces indications peuvent être incluses sur la page d'invitation privée transmise aux proches.</p>
    `,
    keywords: "pagne tissu wax bazin kente dentelle uniforme famille invites",
  },
  {
    id: "ceremonie-tresorier-momo",
    category: "ceremonie",
    categoryLabel: "Cérémonies & Dot",
    question: "Comment désigner un trésorier ou une trésorière pour les cotisations MoMo ?",
    answerHtml: `
      <p>Pour éviter toute confusion lors d'un grand événement familial, l'Atelier te permet de renseigner le nom et le numéro Mobile Money de la personne responsable de la trésorerie.</p>
      <p>Ce contact apparaît sur les récapitulatifs pour que les participations et cotisations soient directement adressées à la bonne personne de confiance.</p>
    `,
    keywords: "tresorier tresoriere cotisations momo mtn moov wave collecte",
  },
  {
    id: "ceremonie-rsvp-invitations",
    category: "ceremonie",
    categoryLabel: "Cérémonies & Dot",
    question: "Comment fonctionnent les invitations numériques avec confirmation RSVP en direct ?",
    answerHtml: `
      <p>Chaque événement dispose d'une page d'invitation avec un lien unique (ex: <code>#/i/ton-evenement</code>). En envoyant ce lien sur WhatsApp ou par message :</p>
      <ul>
        <li>Tes invités découvrent la date, l'heure, le lieu avec plan, le dress code et le déroulé.</li>
        <li>Ils indiquent s'ils viennent ou ne peuvent pas venir en un clic, sans avoir besoin de créer de compte.</li>
        <li>Tu visualises la liste des réponses à jour en temps réel dans ton onglet <strong>Invités & RSVP</strong>.</li>
      </ul>
    `,
    keywords: "rsvp invitation confirmation presence reponse lien invite public",
  },

  // Paiements & Tarification
  {
    id: "paiements-tarifs-lancement",
    category: "paiements",
    categoryLabel: "Paiements & MoMo",
    question: "Quels sont les tarifs de Wura ?",
    answerHtml: `
      <p>Pendant la <strong>phase de lancement</strong>, l'accès à l'ensemble des studios est entièrement offert et illimité. Tu peux créer autant de projets, d'invitations, de devis et de routines que tu le souhaites sans aucun frais.</p>
      <p>Lorsque la facturation sera active, une offre Découverte gratuite permettra toujours de tester l'application, tandis qu'un abonnement Créatrice sans engagement débloquera des exports avancés et la personnalisation intégrale sans mention.</p>
    `,
    keywords: "prix tarif abonnement gratuit offre lancement paiement fcfa",
  },
  {
    id: "paiements-moyens-acceptes",
    category: "paiements",
    categoryLabel: "Paiements & MoMo",
    question: "Quels moyens de paiement sont supportés sur la plateforme ?",
    answerHtml: `
      <p>L'Atelier est conçu pour les créatrices africaines et intègre les solutions de paiement locales les plus fiables :</p>
      <ul>
        <li><strong>MTN Mobile Money</strong></li>
        <li><strong>Moov Money</strong></li>
        <li><strong>Wave</strong></li>
        <li><strong>Cartes bancaires (Visa, Mastercard)</strong></li>
      </ul>
      <p>Tu peux également configurer tes propres numéros MoMo dans ton <strong>Profil</strong> pour recevoir directement les paiements et acomptes de tes clientes.</p>
    `,
    keywords: "momo mtn moov wave carte bancaire visa mastercard paiement",
  },
  {
    id: "paiements-securite",
    category: "paiements",
    categoryLabel: "Paiements & MoMo",
    question: "Mes transactions et mes informations financières sont-elles sécurisées ?",
    answerHtml: `
      <p>Oui. Toutes les communications transitent par des protocoles sécurisés et chiffrés (HTTPS/TLS). Les paiements sont traités par des prestataires financiers certifiés. Wura ne stocke jamais de coordonnées bancaires confidentielles ou de codes secrets de portefeuille mobile.</p>
    `,
    keywords: "securite donnees bancaires protection chiffrement fiabilite",
  },

  // Retouches & Ajustements
  {
    id: "ajustements-bouton-ajuster",
    category: "ajustements",
    categoryLabel: "Retouches & Ajustements",
    question: "Comment fonctionne le bouton « Ajuster » en haut d'un projet ?",
    answerHtml: `
      <p>Le bouton <strong>Ajuster</strong> te permet de demander n'importe quelle retouche en une simple phrase sans avoir à tout recommencer.</p>
      <p>Par exemple :</p>
      <ul>
        <li><em>« Remplace le poulet yassa par un mérou braisé et aloco dans le menu »</em></li>
        <li><em>« Recalcule le budget total pour 25 personnes au lieu de 15 »</em></li>
        <li><em>« Adopte un ton plus prestigieux et solennel pour l'invitation »</em></li>
        <li><em>« Propose une gamme de couleurs plus chaude avec du doré et du terracotta »</em></li>
      </ul>
      <p>L'Atelier applique la modification instantanément et met à jour les modules liés.</p>
    `,
    keywords: "ajuster retouche modifier phrase prompt menu budget couleur",
  },
  {
    id: "ajustements-export-formats",
    category: "ajustements",
    categoryLabel: "Retouches & Ajustements",
    question: "Dans quels formats puis-je exporter mes documents et projets ?",
    answerHtml: `
      <p>Selon le studio et le type de document, plusieurs options d'export sont disponibles :</p>
      <ul>
        <li><strong>PDF haute résolution :</strong> Devis, reçus, factures professionnelles, CV et lettres de motivation.</li>
        <li><strong>Document Word (.docx) :</strong> Export complet de la synthèse de ton projet pour archivage ou relecture sur ordinateur.</li>
        <li><strong>Format Story (Image) :</strong> Visuels d'invitation et aperçus de produits optimisés pour les réseaux sociaux.</li>
        <li><strong>Copie texte WhatsApp :</strong> Formats condensés avec séparateurs propres pour messagerie instantanée.</li>
      </ul>
    `,
    keywords: "export pdf word docx story image telechargement format",
  },

  // Beauté & Soins Spécifiques
  {
    id: "beaute-peaux-cheveux-4c",
    category: "beaute",
    categoryLabel: "Beauté & Soins",
    question: "Les routines sont-elles formulées pour les peaux noires, métissées et cheveux crépus 4C ?",
    answerHtml: `
      <p>Oui. Beauty Studio a été pensé pour célébrer la diversité des beautés afro et métissées. Il prend en compte :</p>
      <ul>
        <li>Les particularités des peaux pigmentées : prévention des taches d'hyperpigmentation, maintien de la barrière lipidique, protection solaire sans film blanc.</li>
        <li>Les textures capillaires exigeantes : cheveux crépus (4A, 4B, 4C), cheveux frisés, bouclés, locksés ou nattés, avec des méthodes de rétention de longueur et d'hydratation (LOC / LCO).</li>
        <li>Les trésors botaniques africains : beurre de karité brut, huiles de baobab, de ricin et de moringa.</li>
      </ul>
    `,
    keywords: "beaute peau noire metisse cheveux crepus 4c routine karite soins",
  },
  {
    id: "beaute-avis-medical",
    category: "beaute",
    categoryLabel: "Beauté & Soins",
    question: "Les conseils beauté remplacent-ils un avis dermatologique ou médical ?",
    answerHtml: `
      <p><strong>Non.</strong> Le Beauty Studio fournit des conseils d'organisation, d'inspiration cosmétique et de bien-être quotidien. Il ne constitue en aucun cas un diagnostic médical ou dermatologique.</p>
      <p>En cas d'acné sévère, d'eczéma, de pelade, d'allergies ou de lésions cutanées, consulte toujours une dermatologue ou un professionnel de santé agréé.</p>
    `,
    keywords: "medical medecin sante dermatologue peau allergie avertissement",
  },

  // Compte & Sécurité
  {
    id: "securite-mot-de-passe",
    category: "securite",
    categoryLabel: "Compte & Sécurité",
    question: "Comment changer mon mot de passe ou mettre à jour mes informations personnelles ?",
    answerHtml: `
      <p>Ouvre la page <strong>Profil</strong> depuis le menu :</p>
      <ul>
        <li>Dans la section <strong>Mes Coordonnées</strong> : mets à jour ton prénom, ton nom de marque, ta ville et ton numéro WhatsApp de contact.</li>
        <li>Dans la section <strong>Préférences de l'Application</strong> : personnalise ton thème visuel, les sons de l'Atelier, ta devise par défaut (FCFA, EUR, USD, GHS) et ton numéro Mobile Money.</li>
        <li>Dans la section <strong>Sécurité du Compte</strong> : saisis ton mot de passe actuel puis ton nouveau mot de passe (au moins 8 caractères) pour le valider immédiatement.</li>
      </ul>
    `,
    keywords: "mot de passe securite profil modifier email compte identite preferences",
  },
  {
    id: "securite-export-projets",
    category: "securite",
    categoryLabel: "Compte & Sécurité",
    question: "Comment exporter ou sauvegarder mes projets créés ?",
    answerHtml: `
      <p>Tu restes l'unique propriétaire de ton travail. Tous tes projets sont automatiquement sauvegardés sur ton compte et accessibles dès ta connexion.</p>
      <p>Pour exporter et partager tes créations, chaque projet propose des options de téléchargement adaptées :</p>
      <ul>
        <li><strong>Fiche projet officielle en PDF :</strong> Dossier complet et soigné prêt à imprimer ou à transmettre.</li>
        <li><strong>Devis & Reçu Pro en PDF :</strong> Document officiel avec décompte des prestations et coordonnées MoMo.</li>
        <li><strong>Synthèse Word (.docx) :</strong> Pour archiver et relire tes contenus sur ordinateur.</li>
        <li><strong>Visuel Story (format 9:16) :</strong> Image élégante adaptée aux statuts WhatsApp et réseaux sociaux.</li>
        <li><strong>Récapitulatifs pour WhatsApp :</strong> Copie en un clic d'un texte clair et formaté.</li>
      </ul>
    `,
    keywords: "export sauvegarder documents pdf word docx story telecharger formats conserver",
  },
  {
    id: "securite-confidentialite-ia",
    category: "securite",
    categoryLabel: "Compte & Sécurité",
    question: "Mes idées et mes données personnelles sont-elles vendues ou rendues publiques ?",
    answerHtml: `
      <p><strong>Absolument pas.</strong> Tes idées, tes textes et tes listes de contacts restent ta propriété exclusive. Nous ne vendons aucune donnée personnelle à des fins publicitaires ou à des tiers.</p>
      <p>Les requêtes techniques transmises aux modèles d'intelligence artificielle via nos canaux sécurisés d'entreprise ne sont pas utilisées pour entraîner des modèles publics tiers.</p>
    `,
    keywords: "confidentialite donnees privees secret vie privee propriete",
  },
];

export function Help(): string {
  const loggedIn = Boolean(authToken());
  const search = (state.helpSearch || "").trim().toLowerCase();
  const activeCat = state.helpCategory || "all";
  const openId = state.openFaqId || null;

  const categories: { id: string; label: string }[] = [
    { id: "all", label: "Toutes les questions" },
    { id: "studios", label: "Studios & Démarrage" },
    { id: "boutique", label: "Link-in-Bio & Devis" },
    { id: "ceremonie", label: "Cérémonies & Dot" },
    { id: "paiements", label: "Paiements & MoMo" },
    { id: "ajustements", label: "Retouches & Ajuster" },
    { id: "beaute", label: "Beauté & Soins" },
    { id: "securite", label: "Compte & Données" },
  ];

  const filteredItems = FAQ_ITEMS.filter(item => {
    const matchesCat = activeCat === "all" || item.category === activeCat;
    if (!matchesCat) return false;
    if (!search) return true;
    const haystack = `${item.question} ${item.keywords} ${item.answerHtml}`.toLowerCase();
    return haystack.includes(search);
  });

  const waSupport = whatsappUrl("Bonjour, j'ai une question sur l'utilisation de Wura.");

  const content = `
    <!-- BOUTON RETOUR -->
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>

    <!-- EN-TÊTE DU CENTRE D'AIDE -->
    <div class="help-header">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
        <span class="pill" style="font-size:12px;background:var(--fond-carte-subtil);color:var(--bois-fonce);border:1px solid var(--trait)">
          Guides & Questions Fréquentes
        </span>
      </div>
      <h1 class="hi" style="font-size:clamp(26px,4vw,34px);margin:0 0 10px">Centre d'aide & Documentation</h1>
      <p class="sub" style="max-width:62ch;margin:0 0 24px">
        Tout ce dont tu as besoin pour maîtriser l'Atelier, lancer ton mini-site créatrice, générer tes devis professionnels et organiser tes cérémonies.
      </p>

      <!-- BARRE DE RECHERCHE DYNAMIQUE -->
      <div class="help-search-container">
        <div class="help-search-bar">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--gris);flex-shrink:0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input type="text" id="help-search" placeholder="Rechercher une réponse (devis, dot, MoMo, bouton Ajuster, cheveux 4C...)" value="${esc(state.helpSearch || "")}" autocomplete="off" />
          ${state.helpSearch ? `<button class="btn ghost sm" id="help-clear-search" style="padding:4px 8px;font-size:12px">Effacer</button>` : ""}
        </div>
        <div id="help-results-count" style="font-size:12px;color:var(--gris);margin-top:6px;min-height:16px">
          ${search ? `${filteredItems.length} réponse(s) trouvée(s)` : ""}
        </div>
      </div>
    </div>

    <!-- GUIDES D'ACTION PRATIQUE RAPIDES -->
    <div style="margin:30px 0 34px">
      <h2 style="font-size:19px;margin:0 0 14px;color:var(--bois-fonce)">Guides pratiques essentiels</h2>
      <div class="help-guides-grid">
        <div class="help-guide-card" data-help-cat="boutique" data-search-content="devis recu pro facture pdf client mobile money">
          <div class="help-guide-icon" style="background:#FFF0ED;color:#B9837A">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <div>
            <h3 style="font-size:16px;margin:0 0 4px">Générateur de Devis & Reçu Pro</h3>
            <p style="font-size:13px;color:var(--gris);margin:0 0 10px">Édite un devis aux couleurs de ta marque en 1 clic, téléchargeable en PDF haute définition et partageable sur WhatsApp.</p>
            <button class="btn ghost sm" data-go="projects" style="font-size:12px">Voir mes projets →</button>
          </div>
        </div>

        <div class="help-guide-card" data-help-cat="boutique" data-search-content="link in bio mini site vitrine mobile whatsapp catalogue">
          <div class="help-guide-icon" style="background:#F5EFF5;color:#8E4A8E">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
          </div>
          <div>
            <h3 style="font-size:16px;margin:0 0 4px">Mini-Site Link-in-Bio Créatrice</h3>
            <p style="font-size:13px;color:var(--gris);margin:0 0 10px">Une vitrine raffinée pour tes clientes avec liens WhatsApp directs et numéros MoMo pour tes réseaux sociaux.</p>
            <button class="btn ghost sm" data-go="create" style="font-size:12px">Créer ma vitrine →</button>
          </div>
        </div>

        <div class="help-guide-card" data-help-cat="ceremonie" data-search-content="dot ceremonie mariage coutumier pagne tresorier">
          <div class="help-guide-icon" style="background:#FBE9E7;color:#D84315">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </div>
          <div>
            <h3 style="font-size:16px;margin:0 0 4px">Organiser une Cérémonie & Dot</h3>
            <p style="font-size:13px;color:var(--gris);margin:0 0 10px">Gère le pagne officiel de la famille, le calendrier des étapes solennelles et centralise les cotisations MoMo.</p>
            <button class="btn ghost sm" data-go="create" style="font-size:12px">Planifier une cérémonie →</button>
          </div>
        </div>

        <div class="help-guide-card" data-help-cat="ajustements" data-search-content="ajuster retouche bouton prompt modification phrase">
          <div class="help-guide-icon" style="background:#F1F8E9;color:#2E7D32">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
          </div>
          <div>
            <h3 style="font-size:16px;margin:0 0 4px">Retouches avec le bouton « Ajuster »</h3>
            <p style="font-size:13px;color:var(--gris);margin:0 0 10px">Un plat à remplacer dans le menu ou un budget à réévaluer ? Décris ta modification en une phrase dans ton projet.</p>
            <button class="btn ghost sm" data-go="projects" style="font-size:12px">Ouvrir un projet →</button>
          </div>
        </div>
      </div>
    </div>

    <!-- FILTRES DE CATÉGORIES -->
    <div class="help-cat-bar" role="tablist" aria-label="Catégories d'aide">
      ${categories.map(c => `
        <button class="help-cat-chip ${activeCat === c.id ? "on" : ""}" data-help-cat="${c.id}" role="tab" aria-selected="${activeCat === c.id}">
          ${c.label}
        </button>
      `).join("")}
    </div>

    <!-- LISTE DES QUESTIONS / FAQ EN ACCORDÉON -->
    <div class="help-faq-section">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h2 style="font-size:20px;margin:0;color:var(--encre)">
          ${activeCat === "all" ? "Toutes les questions fréquentes" : categories.find(c => c.id === activeCat)?.label || "Questions"}
        </h2>
        <span style="font-size:12.5px;color:var(--gris)">${filteredItems.length} article(s)</span>
      </div>

      ${filteredItems.length === 0 ? `
        <div class="card" style="text-align:center;padding:40px 20px;background:var(--fond-carte-subtil)">
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--bois-fonce);margin-bottom:12px"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <h3 style="font-size:18px;margin:0 0 6px">Aucune réponse trouvée</h3>
          <p style="font-size:13.5px;color:var(--gris);margin:0 0 16px">Essaie avec un autre mot-clé ou contacte directement notre équipe pour une assistance personnalisée.</p>
          <button class="btn ghost sm" id="help-reset-all">Voir toutes les questions</button>
        </div>
      ` : `
        <div class="help-faq-list">
          ${filteredItems.map(item => {
            const isOpen = openId === item.id;
            return `
              <div class="faq-item ${isOpen ? "open" : ""}" id="faq-${item.id}" data-search-content="${esc(`${item.question} ${item.keywords}`)}">
                <button class="faq-question-btn" data-faq-toggle="${item.id}" aria-expanded="${isOpen}">
                  <span class="faq-question-text">${item.question}</span>
                  <span class="faq-badge">${item.categoryLabel}</span>
                  <svg class="faq-chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="faq-answer-panel" ${isOpen ? "" : "hidden"}>
                  <div class="faq-answer-body">
                    ${item.answerHtml}
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `}
    </div>

    <!-- BLOC SUPPORT & CONTACT DIRECT -->
    <div class="card help-support-box" style="margin-top:40px;border-color:var(--trait)">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:20px;flex-wrap:wrap">
        <div>
          <span class="pill" style="font-size:11px;background:var(--fond-carte-subtil);color:var(--bois-fonce);margin-bottom:6px">Assistance Personnalisée</span>
          <h2 style="font-size:20px;margin:0 0 6px">Tu n'as pas trouvé la réponse à ta question ?</h2>
          <p style="font-size:13.5px;color:var(--gris);margin:0;max-width:54ch">
            Notre équipe est disponible pour t'accompagner dans la création de tes projets, la configuration de tes devis et l'utilisation de l'Atelier.
          </p>
          <div style="font-size:12px;color:var(--gris);margin-top:10px;display:flex;gap:14px;flex-wrap:wrap">
            <span>Horaires : Lundi au Samedi, 8h00 - 20h00 GMT+1</span>
            <span>Localisation : Cotonou, Bénin</span>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;min-width:220px">
          ${waSupport ? `
            <a href="${waSupport}" target="_blank" rel="noopener" class="btn" style="text-decoration:none;justify-content:center;font-size:13.5px">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>
              Contacter sur WhatsApp
            </a>
          ` : ""}
          <a href="mailto:shanyaoniloude@gmail.com?subject=Demande d'assistance Wura" class="btn ghost sm" style="text-decoration:none;justify-content:center">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
            Envoyer un courriel
          </a>
        </div>
      </div>
    </div>

    <!-- LIENS VERS LES POLITIQUES LÉGALES -->
    <div style="margin-top:30px;padding:16px 0;border-top:1px solid var(--trait);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--gris)">
      <span>Wura - Tous droits réservés.</span>
      <div style="display:flex;gap:14px;flex-wrap:wrap">
        <a href="#/cgu" data-go="cgu">Conditions d'utilisation</a>
        <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a>
        <a href="#/cookies" data-go="cookies">Cookies</a>
        <a href="#/remboursement" data-go="remboursement">Remboursement</a>
      </div>
    </div>
  `;

  if (loggedIn) {
    return `<div class="shell">${Side("aide")}<main class="main help-main-container">${content}</main></div>`;
  }

  return `
    <header class="app-landing-header">
      <div class="logo" data-go="landing"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="30" height="30"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
      <div style="display:flex;gap:10px;align-items:center">
        <button class="btn ghost sm" data-go="landing">Accueil</button>
        <button class="btn ghost sm" data-go="auth">Connexion</button>
      </div>
    </header>
    <main class="app-landing-main" style="max-width:960px;margin:0 auto;padding:24px 16px">
      ${content}
    </main>
  `;
}
