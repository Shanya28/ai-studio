import { PALETTES, DNA_STYLES, fcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto } from "../lib/cards";
import { whatsappUrl } from "../lib/whatsapp";
import { THEMES, getTheme } from "../lib/theme";
import { state, esc } from "../state";
import { Side } from "./side";
import type { ProfileTab, StudioId } from "../types";

export interface AvatarOption {
  id: string;
  label: string;
  renderSvg: (color: string) => string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: "initials",
    label: "Monogramme",
    renderSvg: (col) => `<span style="font-weight:700;font-size:19px;letter-spacing:1px;color:${col}">${esc(((state.user?.name || state.draft.host || "SH").slice(0, 2)).toUpperCase())}</span>`,
  },
  {
    id: "etoile",
    label: "Étoile",
    renderSvg: (col) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  },
  {
    id: "couronne",
    label: "Couronne",
    renderSvg: (col) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>`,
  },
  {
    id: "diamant",
    label: "Diamant",
    renderSvg: (col) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9l4-6z"/><path d="M11 3 8 9l4 12 4-12-3-6"/><path d="M2 9h20"/></svg>`,
  },
  {
    id: "fleur",
    label: "Rosace",
    renderSvg: (col) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2a4 4 0 0 0-4 4v1a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4z"/><path d="M12 22a4 4 0 0 0 4-4v-1a4 4 0 0 0-8 0v1a4 4 0 0 0 4 4z"/><path d="M2 12a4 4 0 0 0 4 4h1a4 4 0 0 0 0-8H6a4 4 0 0 0-4 4z"/><path d="M22 12a4 4 0 0 0-4-4h-1a4 4 0 0 0 0 8h1a4 4 0 0 0 4-4z"/></svg>`,
  },
  {
    id: "soleil",
    label: "Rayonnement",
    renderSvg: (col) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  },
];

export const AI_TONES = [
  { id: "chaleureux", name: "Chaleureux & Bienveillant", desc: "Comme une grande sœur attentive, encourageante et complice.", badge: "Par défaut" },
  { id: "luxe", name: "Luxe & Haute Couture", desc: "Vocabulaire prestigieux, chic et raffiné pour une clientèle haut de gamme.", badge: "Prestige" },
  { id: "business", name: "Direct & Commercial", desc: "Orienté conversion, offres percutantes, prix nets et clarté des propositions.", badge: "Business" },
  { id: "festif", name: "Festif & Célébration", desc: "Plein d'énergie, rassembleur, esprit de fête et traditions africaines.", badge: "Tradition" },
];

export const BEAUTY_SKIN_OPTIONS = ["Normale", "Sèche", "Mixte", "Grasse", "Sensible"];
export const BEAUTY_HAIR_OPTIONS = ["Crépus 4C", "Frisés/Bouclés 3C-4A", "Défrisés/Lissés", "Locks & Tresses", "Ondulés"];

export const STUDIO_OPTIONS: { id: StudioId; name: string }[] = [
  { id: "event", name: "Événements & Cérémonies" },
  { id: "beauty", name: "Beauté & Soins" },
  { id: "brand", name: "Brand Studio & Vente" },
  { id: "money", name: "Money & Business" },
  { id: "tech", name: "Tech & Carrière" },
];

export const MOMO_PROVIDERS = [
  { id: "mtn", name: "MTN Mobile Money", color: "#FFCC00" },
  { id: "moov", name: "Moov Money", color: "#005DAA" },
  { id: "orange", name: "Orange Money", color: "#FF7900" },
  { id: "wave", name: "Wave", color: "#1BA8F0" },
];

export const CURRENCIES = [
  { id: "FCFA", label: "FCFA (XOF/XAF)" },
  { id: "EUR", label: "EUR (€)" },
  { id: "USD", label: "USD ($)" },
  { id: "GHS", label: "Cedi ghanéen (GH₵)" },
];

const VIBES = ["Élégant", "Festif", "Cosy et intime", "Bohème"];

export function Profile(): string {
  const d = state.draft;
  const c = PALETTES[d.palette]?.c || ["#B76E79", "#D4AF37", "#2D1B2D"];
  const activeTab: ProfileTab = state.profileTab || "identite";

  const curAvatarId = d.avatarIcon || "initials";
  const curAvatar = AVATAR_OPTIONS.find(a => a.id === curAvatarId) || AVATAR_OPTIONS[0]!;

  const curToneId = d.aiTone || "chaleureux";
  const curMomoId = d.momoProvider || "mtn";
  const curSkin = d.beautySkin || "Normale";
  const curHair = d.beautyHair || "Crépus 4C";
  const curCurrency = d.currency || "FCFA";
  const curFavStudio = d.favoriteStudio || null;

  const isCreatorPlan = state.billing?.plan === "creator";
  const pwdState = state.changePasswordState;

  return `<div class="shell">${Side("profile")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour à l'accueil
    </button>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap">
      <div>
        <h1 class="hi">Profil & Préférences</h1>
        <p class="sub">Ton espace personnel et professionnel : personnalise ta signature de créatrice, ton univers et tes paramètres.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span class="pill" style="background:${isCreatorPlan ? "rgba(46,125,50,0.1)" : "var(--fond-carte-subtil)"};color:${isCreatorPlan ? "#2E7D32" : "var(--gris)"};border:1px solid ${isCreatorPlan ? "#A5D6A7" : "var(--trait)"};padding:6px 14px;font-size:12px;font-weight:600">
          ${isCreatorPlan ? "Plan Créatrice Actif" : "Plan Découverte"}
        </span>
      </div>
    </div>

    <!-- En-tête Profil -->
    <div class="pf-header">
      <div class="pf-avatar-box">
        <div class="pf-avatar-circle" style="background:linear-gradient(135deg, ${c[0]}22, ${c[1]}33);border-color:${c[0]}">
          ${curAvatar.renderSvg(c[0])}
        </div>
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h2 style="font-size:20px;margin:0;color:var(--encre)">${esc(state.user?.name || d.host || "Créatrice")}</h2>
            ${d.brandName ? `<span class="pill" style="font-size:11px;background:var(--fond-carte-subtil)">${esc(d.brandName)}</span>` : ""}
          </div>
          <p style="margin:4px 0 0;font-size:13px;color:var(--gris)">${esc(state.user?.email || "compte@aistudio.app")}</p>
          <div style="display:flex;gap:14px;margin-top:6px;font-size:12px;color:var(--gris);flex-wrap:wrap">
            <span>Ville : ${esc(d.city || "Cotonou")}</span>
            ${d.contactPhone ? `<span>WhatsApp : ${esc(d.contactPhone)}</span>` : ""}
            <span>Palette : ${esc(PALETTES[d.palette]?.name || "Rose poudré")}</span>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div style="text-align:center;padding:8px 16px;background:var(--fond-carte-subtil);border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:16px;color:var(--encre);display:block">${state.projects.length}</b>
          <span style="font-size:11px;color:var(--gris)">Projet(s)</span>
        </div>
        <div style="text-align:center;padding:8px 16px;background:var(--fond-carte-subtil);border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:16px;color:var(--encre);display:block">${esc(curCurrency)}</b>
          <span style="font-size:11px;color:var(--gris)">Devise</span>
        </div>
      </div>
    </div>

    <!-- Barre d'Onglets -->
    <div class="pf-tabs">
      <button class="pf-tab ${activeTab === "identite" ? "on" : ""}" data-profile-tab="identite">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
        Mon Identité & Contact
      </button>
      <button class="pf-tab ${activeTab === "dna" ? "on" : ""}" data-profile-tab="dna">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/></svg>
        Signature Créative
      </button>
      <button class="pf-tab ${activeTab === "preferences" ? "on" : ""}" data-profile-tab="preferences">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
        Affichage & Finances
      </button>
      <button class="pf-tab ${activeTab === "securite" ? "on" : ""}" data-profile-tab="securite">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        Compte & Sécurité
      </button>
    </div>

    <!-- CONTENU ONGLET 1 : IDENTITÉ & CONTACT -->
    ${activeTab === "identite" ? `
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:18px">
      <div class="card">
        <h3>Symbole de profil</h3>
        <p class="note">Choisis le symbole ou monogramme qui apparaît sur ton profil et tes documents.</p>
        <div class="pf-avatars-grid">
          ${AVATAR_OPTIONS.map(a => `
            <button class="pf-avatar-pick ${curAvatarId === a.id ? "on" : ""}" data-set-avatar="${a.id}">
              <div style="height:32px;display:grid;place-items:center">${a.renderSvg("var(--encre)")}</div>
              <span>${esc(a.label)}</span>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <h3>Coordonnées professionnelles & personnelles</h3>
        <p class="note">Ces informations préremplissent automatiquement tes devis officiels, tes invitations et ta boutique Link-in-Bio.</p>

        <div class="grid2">
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Prénom ou nom d'usage</label>
            <input class="inp" id="pf-name" value="${esc(state.user?.name || d.host)}" placeholder="ex: Shanya">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Nom utilisé dans tes messages et invitations.</small>
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Nom de ta marque / Studio</label>
            <input class="inp" id="pf-brand" value="${esc(d.brandName || "")}" placeholder="ex: Maison Awa, Kenza Traiteur...">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Nom de marque affiché en entête de tes devis et boutique.</small>
          </div>
        </div>

        <div class="grid2" style="margin-top:14px">
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Numéro WhatsApp professionnel</label>
            <input class="inp" id="pf-phone" value="${esc(d.contactPhone || "")}" placeholder="ex: +229 97 00 00 00">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Pour recevoir directement les commandes de tes clientes.</small>
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Ville & Pays de résidence</label>
            <input class="inp" id="pf-city" value="${esc(d.city || "")}" placeholder="ex: Cotonou, Bénin ou Abidjan, CI">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Permet d'adapter les propositions à ton écosystème local.</small>
          </div>
        </div>

        <div style="margin-top:20px;display:flex;justify-content:flex-end">
          <button class="btn" id="pf-save-identite">Enregistrer mon identité</button>
        </div>
      </div>
    </div>
    ` : ""}

    <!-- CONTENU ONGLET 2 : SIGNATURE CRÉATIVE -->
    ${activeTab === "dna" ? `
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:18px">
      <!-- Ligne Éditoriale & Ton -->
      <div class="card">
        <h3>Ligne Éditoriale & Ton (Voice & Tone)</h3>
        <p class="note">Choisis le style d'écriture qui porte tes présentations, conseils et propositions.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(260px, 1fr));gap:12px;margin-top:12px">
          ${AI_TONES.map(t => {
            const isSel = curToneId === t.id;
            return `
            <button class="pf-tone-card ${isSel ? "on" : ""}" data-set-ai-tone="${t.id}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b style="font-size:14px;color:var(--encre)">${esc(t.name)}</b>
                <span class="pill" style="font-size:10px;padding:2px 8px;background:${isSel ? "var(--bois)" : "var(--fond-carte-subtil)"};color:${isSel ? "#fff" : "var(--gris)"}">${esc(t.badge)}</span>
              </div>
              <p style="font-size:12.5px;color:var(--gris);margin:4px 0 0;line-height:1.4">${esc(t.desc)}</p>
            </button>`;
          }).join("")}
        </div>
      </div>

      <!-- Studio de prédilection -->
      <div class="card">
        <h3>Mon Studio de prédilection</h3>
        <p class="note">Quel studio utilises-tu le plus souvent ?</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          ${STUDIO_OPTIONS.map(s => `
            <button class="chip ${curFavStudio === s.id ? "on" : ""}" data-set-fav-studio="${s.id}">
              ${esc(s.name)}
            </button>
          `).join("")}
        </div>
      </div>

      <!-- Beauty DNA par défaut -->
      <div class="card">
        <h3>Mon Beauty DNA par défaut</h3>
        <p class="note">Calibre le Studio Beauté pour des routines et cosmétiques immédiatement adaptés à ta nature.</p>
        <div class="grid2">
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:6px">Type de peau principal</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${BEAUTY_SKIN_OPTIONS.map(sk => `
                <button class="chip ${curSkin === sk ? "on" : ""}" data-set-beauty-skin="${esc(sk)}">${esc(sk)}</button>
              `).join("")}
            </div>
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:6px">Type de texture de cheveux</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${BEAUTY_HAIR_OPTIONS.map(hr => `
                <button class="chip ${curHair === hr ? "on" : ""}" data-set-beauty-hair="${esc(hr)}">${esc(hr)}</button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>

      <!-- Univers Visuel & Palette -->
      <div class="grid2">
        <div class="card">
          <h3>Palette & Couleurs</h3>
          <p class="note">Palette appliquée par défaut à chaque nouveau projet.</p>
          <div class="pf-swatches">${Object.entries(PALETTES).map(([key, p]) => `
            <button class="pf-sw ${d.palette === key ? "on" : ""}" data-draft-palette="${key}" title="${esc(p.name)}">${p.c.slice(0, 3).map(x => `<i style="background:${x}"></i>`).join("")}</button>`).join("")}</div>
          <label style="font-size:12.5px;color:var(--gris);margin-top:16px;display:block">Ambiance</label>
          <div class="chips">${VIBES.map(v => `<button class="chip ${d.vibe === v ? "on" : ""}" data-draft-vibe="${esc(v)}">${esc(v)}</button>`).join("")}</div>
          <label style="font-size:12.5px;color:var(--gris);margin-top:16px;display:block">Style esthétique</label>
          <div class="chips">${DNA_STYLES.map(s => `<button class="chip ${d.styleDNA === s ? "on" : ""}" data-draft-dna="${esc(s)}">${esc(s)}</button>`).join("")}</div>
        </div>

        <div class="card visual-dna">
          <h3>Aperçu de ton univers</h3>
          <div class="dna-preview on" style="margin-top:10px">
            <div class="dna-preview-visual">${uiPhoto(paletteUiPhoto(d.palette), `Aperçu de la palette ${PALETTES[d.palette].name}`)}</div>
            <div class="dna-preview-meta">
              <b>${esc(PALETTES[d.palette].name)}</b>
              <div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
              <span>${esc(d.vibe)}${d.styleDNA ? ` · ${esc(d.styleDNA)}` : ""}</span>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end">
        <button class="btn" id="pf-save-dna">Enregistrer ma signature créative</button>
      </div>
    </div>
    ` : ""}

    <!-- CONTENU ONGLET 3 : AFFICHAGE & FINANCES -->
    ${activeTab === "preferences" ? `
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:18px">
      <!-- Thème visuel -->
      <div class="card">
        <h3>Thème d'affichage de l'Atelier</h3>
        <p class="note">Choisis l'ambiance visuelle qui t'accompagne au quotidien dans l'Atelier.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(210px, 1fr));gap:10px;margin-top:14px">
          ${THEMES.map(t => {
            const isSel = t.id === getTheme();
            return `
            <button class="theme-choice-card ${isSel ? "on" : ""}" data-act="select-theme" data-theme-id="${t.id}" style="
              display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;
              border-radius:14px;border:1.5px solid ${isSel ? "var(--bois)" : "var(--trait)"};
              background:${isSel ? "var(--fond-carte-subtil)" : "var(--fond-carte)"};
              cursor:pointer;text-align:left;width:100%;transition:border-color .15s,background .15s
            ">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <div style="display:flex;gap:3px;padding:4px;border-radius:8px;background:rgba(0,0,0,.04);border:1px solid var(--trait);flex-shrink:0">
                  ${t.colors.map(col => `<span style="width:10px;height:20px;border-radius:3px;background:${col};display:inline-block"></span>`).join("")}
                </div>
                <div style="min-width:0">
                  <b style="font-size:13px;color:var(--encre);display:block">${esc(t.name)}</b>
                  <span class="pill" style="font-size:9.5px;padding:1px 6px;margin-top:2px">${esc(t.badge)}</span>
                </div>
              </div>
              <div style="color:${isSel ? "var(--bois)" : "var(--trait)"};flex-shrink:0">
                ${isSel ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>` : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/></svg>`}
              </div>
            </button>`;
          }).join("")}
        </div>
      </div>

      <!-- Paramètres Financiers & MoMo -->
      <div class="card">
        <h3>Finances & Mobile Money par défaut</h3>
        <p class="note">Préremplit la section règlement de tes devis, factures et estimations budgétaires.</p>

        <div class="grid2">
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Devise de travail</label>
            <select class="inp" id="pf-currency">
              ${CURRENCIES.map(curr => `<option value="${curr.id}" ${curCurrency === curr.id ? "selected" : ""}>${esc(curr.label)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Numéro Mobile Money (Réception)</label>
            <input class="inp" id="pf-momo-number" value="${esc(d.momoNumber || "")}" placeholder="ex: +229 97 00 00 00">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Affiché sur tes devis et factures imprimables.</small>
          </div>
        </div>

        <div style="margin-top:14px">
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:6px">Opérateur Mobile Money favori</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${MOMO_PROVIDERS.map(m => `
              <button class="chip ${curMomoId === m.id ? "on" : ""}" data-set-momo-provider="${m.id}" style="display:inline-flex;align-items:center;gap:8px">
                <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${m.color}"></span>
                ${esc(m.name)}
              </button>
            `).join("")}
          </div>
        </div>

        <div class="grid2" style="margin-top:18px">
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Budget moyen par projet (estimation)</label>
            <input class="inp" id="pf-budget" type="number" value="${d.budget || 150000}" step="5000">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Actuel : ${fcfa(d.budget)}</small>
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Taille d'événement moyenne</label>
            <input class="inp" id="pf-guests" type="number" value="${d.guests || 15}" min="2">
            <small style="font-size:11.5px;color:var(--gris);display:block;margin-top:4px">Actuel : ${d.guests} personnes</small>
          </div>
        </div>

        <div style="margin-top:20px;display:flex;justify-content:flex-end">
          <button class="btn" id="pf-save-prefs">Enregistrer mes préférences financières</button>
        </div>
      </div>
    </div>
    ` : ""}

    <!-- CONTENU ONGLET 4 : COMPTE & SÉCURITÉ -->
    ${activeTab === "securite" ? `
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:18px">
      <!-- Offre & Abonnement -->
      <div class="card">
        <h3>Mon Offre & Statut</h3>
        <p class="note">Gère ton niveau d'accès et débloque l'intégralité des modules créatifs sans filigrane.</p>
        <div class="kv">
          <span>Formule actuelle</span>
          <b>${isCreatorPlan ? "Créatrice (Actif)" : "Plan Découverte (Gratuit)"}</b>
        </div>
        <div class="kv">
          <span>Gestion de l'abonnement</span>
          <button class="btn ghost sm" data-go="subscription">${isCreatorPlan ? "Gérer mon abonnement" : "Passer à Créatrice"}</button>
        </div>
        <div class="kv">
          <span>Validation des paiements MoMo</span>
          <button class="btn ghost sm" data-go="admin-paiements">Espace Admin</button>
        </div>
      </div>

      <!-- Changement de mot de passe connecté -->
      <div class="card">
        <h3>Sécurité du compte</h3>
        <p class="note">Mets à jour ton mot de passe de connexion directement ici.</p>
        <div style="max-width:380px;display:flex;flex-direction:column;gap:10px">
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Mot de passe actuel</label>
            <input class="inp" id="pf-old-pwd" type="password" placeholder="••••••••">
          </div>
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Nouveau mot de passe (min. 8 caractères)</label>
            <input class="inp" id="pf-new-pwd" type="password" placeholder="••••••••">
          </div>
          <div>
            <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Confirmer le nouveau mot de passe</label>
            <input class="inp" id="pf-confirm-pwd" type="password" placeholder="••••••••">
          </div>

          ${pwdState?.error ? `<div style="color:#C0392B;font-size:13px;padding:8px 12px;background:rgba(192,57,43,0.08);border-radius:8px;border:1px solid rgba(192,57,43,0.2)">${esc(pwdState.error)}</div>` : ""}
          ${pwdState?.success ? `<div style="color:#27AE60;font-size:13px;padding:8px 12px;background:rgba(39,174,96,0.08);border-radius:8px;border:1px solid rgba(39,174,96,0.2)">${esc(pwdState.success)}</div>` : ""}

          <div style="margin-top:6px">
            <button class="btn sm" id="pf-change-pwd-btn" ${pwdState?.busy ? "disabled" : ""}>
              ${pwdState?.busy ? "Mise à jour en cours…" : "Changer mon mot de passe"}
            </button>
          </div>
        </div>
      </div>

      <!-- Export de données & Sauvegarde -->
      <div class="card">
        <h3>Sauvegarde & Portabilité de mes données</h3>
        <p class="note">Télécharge l'intégralité de tes projets, inspirations et préférences créatives dans un fichier JSON structuré.</p>
        <button class="btn ghost sm" id="pf-export-data" style="display:inline-flex;align-items:center;gap:6px">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Télécharger une sauvegarde complète (JSON)
        </button>
      </div>

      <!-- Histoire & Manifeste Wura -->
      <div class="card" style="background:var(--fond-carte-subtil);border-color:var(--trait)">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <img src="/icons/logo-mark.png" alt="Wura" width="28" height="28" style="border-radius:8px">
          <h3 style="margin:0;font-family:Fraunces,serif">Wura - L'Histoire de notre Maison</h3>
        </div>
        <p style="font-size:13.5px;color:var(--texte);line-height:1.6;margin:0 0 12px">
          <strong>Wùrà</strong> signifie <strong>« Or »</strong> en langue Yoruba. Dans notre vision, ce que tu conçois ici dans nos 5 studios (tes finances, ta carrière, ta marque, tes célébrations ou tes rituels de beauté) est d'une valeur inestimable, comme l'or pur façonné avec patience et excellence.
        </p>
        <button class="btn ghost sm" data-go="aide" style="font-size:12px">Découvrir le manifeste complet dans l'Aide</button>
      </div>

      <!-- Support & Légal -->
      <div class="card">
        <h3>Assistance & Confidentialité</h3>
        <div class="kv"><span>Centre d'aide & FAQ</span><button class="btn ghost sm" data-go="aide">Consulter les guides</button></div>
        ${whatsappUrl() ? `<div class="kv"><span>Assistance en direct</span><a href="${whatsappUrl("Bonjour, j'ai besoin d'aide sur Wura.")}" target="_blank" rel="noopener" class="btn ghost sm" style="text-decoration:none">Support WhatsApp</a></div>` : ""}
        <div class="kv"><span>Mentions légales</span><span style="display:flex;gap:12px;font-size:13.5px"><a href="#/cgu" data-go="cgu">CGU</a> · <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a></span></div>
        <div class="kv"><span>Session active</span><button class="btn ghost sm" data-act="logout">Se déconnecter</button></div>
      </div>

      <!-- Zone dangereuse -->
      <div class="card" style="border-color:#E7B9B9">
        <h3 style="color:#A6555E">Zone dangereuse</h3>
        ${!state.accountDelete.confirming ? `
        <p class="note">Supprime ton compte et tout ce qu'il contient : projets, invitations, historique. Action irréversible.</p>
        <button class="btn ghost sm" style="color:#A6555E;border-color:#E7B9B9" data-act="account-delete-start">Supprimer mon compte définitivement</button>` : `
        <p class="note">Cette action est <strong>irréversible</strong>. Entre ton mot de passe pour confirmer la suppression.</p>
        <input class="inp" id="ad-pass" type="password" placeholder="Mot de passe" style="margin-top:10px;max-width:280px">
        ${state.accountDelete.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:10px">${esc(state.accountDelete.error)}</p>` : ""}
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn sm" style="background:#A6555E" data-act="account-delete-confirm" ${state.accountDelete.busy ? "disabled" : ""}>${state.accountDelete.busy ? "…" : "Confirmer la suppression"}</button>
          <button class="btn ghost sm" data-act="account-delete-cancel">Annuler</button>
        </div>`}
      </div>
    </div>
    ` : ""}

  </main></div>`;
}
