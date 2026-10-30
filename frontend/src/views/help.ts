import { authToken } from "../lib/api";
import { Side } from "./side";
import { state, esc } from "../state";
import { whatsappUrl } from "../lib/whatsapp";

export interface FaqItem {
  id: string;
  category: "demarrer" | "fetes" | "marque" | "paiement" | "compte";
  categoryLabel: string;
  question: string;
  answerHtml: string;
  keywords: string;
}

/** Seulement ce que l'écran ne peut pas dire : l'argent, la confiance, et quoi faire quand
    quelque chose ne marche pas. Pas de mode d'emploi (organiser une fête, faire un devis) : si
    un écran a besoin d'une explication, c'est l'écran qu'on corrige. Chaque réponse est
    vérifiée dans le code ; une fonction qui change doit changer sa réponse ici. */
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "bouton-ajuster",
    category: "demarrer",
    categoryLabel: "Démarrer",
    question: "À quoi sert le bouton « Ajuster » ?",
    answerHtml: `
      <p>Il change ton projet sans tout recommencer. Il sait modifier le budget, le nombre d'invitées, la palette de couleurs, les prix, le nom ou le logo, et refaire une partie.</p>
      <p>Exemples : « Je n'ai que 100 000 FCFA », « Ajoute 5 invitées », « Passe la palette en bordeaux ».</p>
    `,
    keywords: "ajuster modifier retouche changer budget invites palette prix",
  },
  {
    id: "photo-non-generee",
    category: "demarrer",
    categoryLabel: "Démarrer",
    question: "Pourquoi une case affiche « Photo non générée » ?",
    answerHtml: `
      <p>La photo n'a pas pu être créée cette fois. Appuie sur « Régénérer » dans la case pour réessayer. Si ça continue, écris-moi sur WhatsApp.</p>
    `,
    keywords: "photo image non generee regenerer vide erreur",
  },
  {
    id: "cv-honnete",
    category: "demarrer",
    categoryLabel: "Démarrer",
    question: "Carrière : Wura peut-il inventer des choses sur mon CV ?",
    answerHtml: `
      <p>Non. Le CV et la lettre ne reprennent que ce que tu as écrit. Ce qui manque est signalé à part, pour que tu l'ajoutes seulement si c'est vrai.</p>
      <p>Ton nom, ton téléphone et ton email se tapent au-dessus du CV et restent sur ton téléphone. Tu le télécharges en PDF ou pour Word.</p>
    `,
    keywords: "cv lettre carriere inventer experience pdf word coordonnees",
  },
  {
    id: "beaute-medical",
    category: "demarrer",
    categoryLabel: "Démarrer",
    question: "Beauty : les conseils remplacent-ils un médecin ?",
    answerHtml: `
      <p>Non. Beauty Studio donne des conseils d'organisation et de beauté, pas un diagnostic. En cas d'acné sévère, d'eczéma, d'allergie ou de lésion, consulte une dermatologue.</p>
    `,
    keywords: "beaute peau medical dermatologue diagnostic conseil",
  },
  {
    id: "argent",
    category: "paiement",
    categoryLabel: "Paiement",
    question: "Wura encaisse-t-il de l'argent pour moi ?",
    answerHtml: `
      <p>Non. Les cotisations, les commandes de ta boutique et les acomptes de tes devis passent directement entre toi et tes proches ou tes clientes. Wura t'aide seulement à suivre qui a payé quoi.</p>
    `,
    keywords: "argent encaisser cotisations momo paiement commande acompte arnaque",
  },
  {
    id: "tarifs",
    category: "paiement",
    categoryLabel: "Paiement",
    question: "Combien ça coûte ?",
    answerHtml: `
      <p>Pendant le lancement, jusqu'au 1er janvier 2027, tout est offert : il n'y a rien à payer.</p>
      <p>Ensuite, Beauty, Carrière et Money resteront gratuits, ainsi que ton premier événement. Les autres projets se débloqueront à l'unité (événement 1 500 FCFA, cérémonie ou marque 3 000 FCFA), ou tous avec l'offre Créatrice (4 900 FCFA par mois).</p>
    `,
    keywords: "prix tarif cout gratuit payer lancement creatrice abonnement fcfa momo",
  },
  {
    id: "donnees",
    category: "compte",
    categoryLabel: "Mon compte",
    question: "Que devient ce que j'écris ?",
    answerHtml: `
      <p>Tes projets sont à toi et ne sont visibles que par toi, sauf les pages que tu partages (invitation, vitrine). Nous ne vendons aucune donnée.</p>
      <p>Pour préparer ton projet, ce que tu écris est envoyé à Gemini, l'IA de Google.</p>
    `,
    keywords: "donnees confidentialite vendre prive ia google gemini securite",
  },
  {
    id: "compte",
    category: "compte",
    categoryLabel: "Mon compte",
    question: "Mot de passe oublié, ou changer mes informations ?",
    answerHtml: `
      <p>Sur l'écran de connexion, « Mot de passe oublié » t'envoie un lien par email. Dans Profil, tu changes ton prénom, ton numéro WhatsApp et ton mot de passe (8 caractères au moins), et tu peux supprimer ton compte.</p>
    `,
    keywords: "mot de passe oublie profil compte changer supprimer prenom whatsapp",
  },
];

export function Help(): string {
  const loggedIn = Boolean(authToken());
  const openId = state.openFaqId || null;

  const filteredItems = FAQ_ITEMS;

  const waSupport = whatsappUrl("Bonjour, j'ai une question sur l'utilisation de Wura.");

  const content = `
    <!-- BOUTON RETOUR -->
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>

    <div class="help-header">
      <h1 class="hi" style="font-size:clamp(26px,4vw,34px);margin:0 0 16px">Centre d'aide</h1>

      <!-- Démo de 20 secondes, sous-titrée dans l'image (beaucoup regardent sans le son).
           Fichier servi par le site, pas une vidéo YouTube : pas de traceur. -->
      <figure class="help-video">
        <video src="/videos/comment-ca-marche.mp4" poster="/videos/comment-ca-marche.jpg" controls playsinline preload="none" muted></video>
        <figcaption>Comment ça marche, en 20 secondes</figcaption>
      </figure>

    </div>

    <!-- LISTE DES QUESTIONS / FAQ EN ACCORDÉON -->
    <div class="help-faq-section">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h2 style="font-size:20px;margin:0;color:var(--encre)">
          Questions fréquentes
        </h2>
      </div>

      ${filteredItems.length === 0 ? `
        <div class="card" style="text-align:center;padding:40px 20px;background:var(--fond-carte-subtil)">
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--bois-fonce);margin-bottom:12px"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <h3 style="font-size:18px;margin:0 0 6px">Aucune réponse trouvée</h3>
          <p style="font-size:13.5px;color:var(--gris);margin:0 0 16px">Essaie un autre mot, ou écris-moi sur WhatsApp.</p>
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
          <h2 style="font-size:20px;margin:0 0 6px">Pas trouvé ta réponse ?</h2>
          <p style="font-size:13.5px;color:var(--gris);margin:0;max-width:54ch">Une personne te répond sur WhatsApp, depuis Cotonou.</p>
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
