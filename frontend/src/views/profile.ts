import { PALETTES, DNA_STYLES, fcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto } from "../lib/cards";
import { getThemeDef } from "../lib/theme";
import { isStandalone } from "../lib/pwa";
import { state, esc, loadBillingState } from "../state";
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

  const curAvatarId = d.avatarIcon || "initials";
  const curAvatar = AVATAR_OPTIONS.find(a => a.id === curAvatarId) || AVATAR_OPTIONS[0]!;

  const curTheme = getThemeDef();

  if (!state.billing && !state.billingLoading) loadBillingState();
  const isCreatorPlan = state.billing?.plan === "creator";
  const pwdState = state.changePasswordState;

  const hasPhoto = Boolean(d.avatarPhoto || (state.user?.prefs as any)?.avatarPhoto);
  // Une section reste ouverte après un rendu quand elle a quelque chose à montrer (erreur,
  // succès, suppression en cours) : <details> se referme sinon à chaque rendu.
  const pwdOpen = Boolean(pwdState?.error || pwdState?.success || pwdState?.busy || state.accountDelete.confirming);
  const chevron = `<svg class="pf-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
  const link = (attrs: string, label: string, extra = "") => `<button class="pf-row" ${attrs}><span>${label}</span>${extra}${chevron}</button>`;

  /* Profil (2 décembre 2026, « surchargé ») : une liste à la manière des réglages d'un téléphone.
     Les formulaires (coordonnées, mot de passe) restent repliés tant qu'on ne touche pas leur ligne. */
  return `<div class="shell">${Side("profile")}<main class="main pf-page">
    <section class="pf-head">
        <!-- Médaillon Photo de Profil avec bouton caméra ancré -->
        <div style="position:relative;width:68px;height:68px;flex-shrink:0">
          <div class="pf-avatar-circle" style="width:68px;height:68px;border-radius:50%;overflow:hidden;clip-path:circle(50% at 50% 50%);-webkit-clip-path:circle(50% at 50% 50%);background:linear-gradient(135deg, ${c[0]}22, ${c[1]}33);border:2.5px solid ${c[0]};box-shadow:0 3px 12px rgba(58,42,45,0.12);position:relative;display:flex;align-items:center;justify-content:center;box-sizing:border-box">
            ${(d.avatarPhoto || (state.user?.prefs as any)?.avatarPhoto)
              ? `<img src="${d.avatarPhoto || (state.user?.prefs as any)?.avatarPhoto}" alt="Photo de profil" style="position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;object-position:center;border-radius:50%;margin:0;padding:0;border:none">`
              : curAvatar.renderSvg(c[0])}
          </div>
          <label for="pf-avatar-input" style="position:absolute;bottom:-2px;right:-2px;width:24px;height:24px;border-radius:50%;background:var(--bois-fonce);color:#ffffff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.25);border:2px solid #ffffff;z-index:2;transition:transform .15s" title="Changer ma photo de profil">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <input type="file" id="pf-avatar-input" accept="image/*" style="display:none">
          </label>
        </div>

        <div class="pf-id">
          <h1>${esc(state.user?.name || "Créatrice")}</h1>
          <p>${esc(state.user?.email || "")}</p>
          <p class="pf-plan">${isCreatorPlan ? "Créatrice" : "Découverte"}${hasPhoto ? ` · <button class="pf-link" data-act="delete-avatar-photo">Retirer la photo</button>` : ""}</p>
        </div>
    </section>

    <div class="pf-list">
      <details class="pf-fold">
        <summary class="pf-row"><span>Mes coordonnées</span>${chevron}</summary>
        <div class="pf-body">
          <p class="note">Elles préremplissent tes invitations, devis et boutique.</p>
          <label for="pf-name">Prénom</label>
          <input class="inp" id="pf-name" value="${esc(state.user?.name || "")}" placeholder="ex : Nadia">
          <label for="pf-phone">Numéro WhatsApp</label>
          <input class="inp" id="pf-phone" value="${esc(d.contactPhone || "")}" placeholder="ex : +229 97 00 00 00">
          <button class="btn sm" id="pf-save-identite">Enregistrer</button>
        </div>
      </details>

      <details class="pf-fold" ${pwdOpen ? "open" : ""}>
        <summary class="pf-row"><span>Mot de passe et compte</span>${chevron}</summary>
        <div class="pf-body">
          <label for="pf-old-pwd">Mot de passe actuel</label>
          <input class="inp" id="pf-old-pwd" type="password" placeholder="••••••••">
          <label for="pf-new-pwd">Nouveau mot de passe</label>
          <input class="inp" id="pf-new-pwd" type="password" placeholder="••••••••">
          <label for="pf-confirm-pwd">Confirmer le nouveau mot de passe</label>
          <input class="inp" id="pf-confirm-pwd" type="password" placeholder="••••••••">
          ${pwdState?.error ? `<p class="pf-msg pf-err">${esc(pwdState.error)}</p>` : ""}
          ${pwdState?.success ? `<p class="pf-msg pf-ok">${esc(pwdState.success)}</p>` : ""}
          <button class="btn sm" id="pf-change-pwd-btn" ${pwdState?.busy ? "disabled" : ""}>${pwdState?.busy ? "Mise à jour…" : "Changer le mot de passe"}</button>
          <div class="pf-danger">
        ${!state.accountDelete.confirming ? `
          <button class="pf-link pf-link-danger" data-act="account-delete-start">Supprimer mon compte définitivement</button>
        ` : `
          <div class="pf-delete-box">
            <p class="note" style="color:#A6555E;margin:0 0 8px">Action irréversible. Entre ton mot de passe :</p>
            <input class="inp" id="ad-pass" type="password" placeholder="Mot de passe" style="margin-bottom:8px">
            ${state.accountDelete.error ? `<p style="color:#A6555E;font-size:13px;margin:0 0 8px">${esc(state.accountDelete.error)}</p>` : ""}
            <div style="display:flex;gap:8px;justify-content:center">
              <button class="btn sm" style="background:#A6555E" data-act="account-delete-confirm">Confirmer</button>
              <button class="btn ghost sm" data-act="account-delete-cancel">Annuler</button>
            </div>
          </div>
        `}
          </div>
        </div>
      </details>
    </div>

    <div class="pf-list">
      ${link('data-go="subscription"', "Abonnement", `<small>${isCreatorPlan ? "Créatrice" : "Découverte"}</small>`)}
      ${link('data-go="referral"', "Parrainage")}
      <button class="pf-row" data-act="toggle-theme" role="switch" aria-checked="${curTheme.kind === "dark"}"><span>Mode sombre</span><i class="pf-switch ${curTheme.kind === "dark" ? "on" : ""}"></i></button>
    </div>

    <div class="pf-list">
      ${link('data-go="aide"', "Aide")}
      ${!isStandalone() ? link('data-act="install-pwa"', "Installer l'application") : ""}
      <button class="pf-row pf-out" data-act="logout"><span>Se déconnecter</span></button>
    </div>

    <p class="pf-legal"><a href="#/cgu" data-go="cgu">CGU</a> · <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a></p>
  </main></div>`;
}
