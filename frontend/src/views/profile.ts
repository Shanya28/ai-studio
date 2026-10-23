import { PALETTES, DNA_STYLES, fcfa } from "../lib/palettes";
import { paletteUiPhoto, uiPhoto } from "../lib/cards";
import { whatsappUrl } from "../lib/whatsapp";
import { THEMES, getTheme, getThemeDef } from "../lib/theme";
import { isSoundEnabled } from "../lib/sound";
import { isStandalone } from "../lib/pwa";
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

  const curAvatarId = d.avatarIcon || "initials";
  const curAvatar = AVATAR_OPTIONS.find(a => a.id === curAvatarId) || AVATAR_OPTIONS[0]!;

  const curToneId = d.aiTone || "chaleureux";
  const curCurrency = d.currency || "FCFA";
  const curTheme = getThemeDef();

  const isCreatorPlan = state.billing?.plan === "creator";
  const pwdState = state.changePasswordState;

  return `<div class="shell">${Side("profile")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>

    <!-- En-tête Profil Élégant & Sobre avec Photo de Profil (Sans aucun débordement) -->
    <div class="card" style="padding:18px 16px;border-radius:18px;margin-bottom:18px;box-sizing:border-box;overflow:hidden;width:100%">
      <div style="display:flex;align-items:center;gap:15px;box-sizing:border-box;width:100%">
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

        <div style="flex:1;min-width:0;overflow:hidden">
          <h2 style="font-size:18.5px;margin:0 0 2px;color:var(--encre);font-family:Fraunces,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${esc(state.user?.name || (d.host && d.host !== "Shanya" ? d.host : "") || "Créatrice")}
          </h2>
          <p style="margin:0 0 6px;font-size:12.5px;color:var(--gris);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${esc(state.user?.email || "compte@wurastudio.app")}
          </p>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="pill" style="font-size:10.5px;font-weight:600;padding:2px 8px;background:${isCreatorPlan ? "rgba(46,125,50,0.12)" : "var(--fond-carte-subtil)"};color:${isCreatorPlan ? "#2E7D32" : "var(--bois-fonce)"}">
              ${isCreatorPlan ? "Compte Créatrice" : "Plan Découverte"}
            </span>
            ${(d.avatarPhoto || (state.user?.prefs as any)?.avatarPhoto) ? `
              <button class="btn ghost sm" data-act="delete-avatar-photo" style="font-size:10.5px;padding:2px 8px;border-radius:12px;color:#A6555E;border-color:rgba(166,85,94,0.3)" title="Supprimer ma photo de profil">Retirer photo</button>
            ` : ""}
          </div>
        </div>
      </div>
    </div>

    <!-- Raccourcis Rapides (Abonnement, Parrainage) -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px">
      <div class="card" data-go="subscription" style="cursor:pointer;padding:14px;border-radius:14px;text-align:center;border:1px solid var(--trait)">
        <div style="display:grid;place-items:center;height:24px;margin-bottom:6px;color:var(--bois-fonce)">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M11 3 8 9l4 12 4-12-3-6"/><path d="M2 9h20"/></svg>
        </div>
        <b style="font-size:13px;display:block;color:var(--encre)">Abonnement</b>
        <small style="font-size:11px;color:var(--gris)">${isCreatorPlan ? "Gérer mon offre" : "Passer à Créatrice"}</small>
      </div>
      <div class="card" data-go="referral" style="cursor:pointer;padding:14px;border-radius:14px;text-align:center;border:1px solid var(--trait)">
        <div style="display:grid;place-items:center;height:24px;margin-bottom:6px;color:var(--bois-fonce)">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <b style="font-size:13px;display:block;color:var(--encre)">Parrainage</b>
        <small style="font-size:11px;color:var(--gris)">1 mois offert</small>
      </div>
    </div>

    ${state.user?.isAdmin ? `<div class="card" style="padding:16px 20px;border-radius:18px;margin-bottom:18px">
      <h3 style="font-size:17px;margin:0 0 10px">Espace admin</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-go="admin-retours">Retours de test</button><button class="btn ghost sm" data-go="admin-paiements">Paiements MoMo</button></div>
    </div>` : ""}

    <!-- 1. Mes Coordonnées Essentielles -->
    <div class="card" style="padding:20px;border-radius:18px;margin-bottom:18px">
      <h3 style="font-size:17px;margin:0 0 6px">Mes Coordonnées</h3>
      <p class="note" style="margin:0 0 16px">Utilisées pour préremplir tes invitations, devis et boutique.</p>

      <div class="grid2">
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Prénom d'usage</label>
          <input class="inp" id="pf-name" value="${esc(state.user?.name || (d.host && d.host !== "Shanya" ? d.host : ""))}" placeholder="ex: Nadia">
        </div>
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Nom de marque / Studio</label>
          <input class="inp" id="pf-brand" value="${esc(d.brandName || "")}" placeholder="ex: Maison Kenza">
        </div>
      </div>

      <div class="grid2" style="margin-top:12px">
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Numéro WhatsApp</label>
          <input class="inp" id="pf-phone" value="${esc(d.contactPhone || "")}" placeholder="ex: +229 97 00 00 00">
        </div>
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Ville de résidence</label>
          <input class="inp" id="pf-city" value="${esc(d.city || "")}" placeholder="ex: Cotonou">
        </div>
      </div>

      <div style="margin-top:16px;text-align:right">
        <button class="btn sm" id="pf-save-identite">Enregistrer mes coordonnées</button>
      </div>
    </div>

    <!-- 2. Préférences de l'Application -->
    <div class="card" style="padding:20px;border-radius:18px;margin-bottom:18px">
      <h3 style="font-size:17px;margin:0 0 6px">Préférences de l'Application</h3>
      <p class="note" style="margin:0 0 16px">Affichage visuel, sons et gestion financière.</p>

      <div class="kv">
        <div>
          <b>Thème d'affichage</b>
          <small style="display:block;color:var(--gris)">Actuel : ${esc(curTheme.name)}</small>
        </div>
        <button class="btn ghost sm" data-act="open-theme-picker">Changer de thème</button>
      </div>

      <div class="kv">
        <div>
          <b>Sons de l'Atelier</b>
          <small style="display:block;color:var(--gris)">Effets sonores feutrés et clochettes douces</small>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span class="pill" style="font-size:11.5px;font-weight:600;padding:3px 10px;background:${isSoundEnabled() ? "rgba(46,125,50,0.12)" : "rgba(126,111,113,0.12)"};color:${isSoundEnabled() ? "#2E7D32" : "var(--gris)"}">
            ${isSoundEnabled() ? "Activés" : "Coupés"}
          </span>
          <button class="btn ghost sm" data-act="toggle-sound">
            ${isSoundEnabled() ? "Couper" : "Activer"}
          </button>
        </div>
      </div>

      <div class="grid2" style="margin-top:14px">
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Devise par défaut</label>
          <select class="inp" id="pf-currency">
            ${CURRENCIES.map(curr => `<option value="${curr.id}" ${curCurrency === curr.id ? "selected" : ""}>${esc(curr.label)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Ton d'écriture de l'IA</label>
          <select class="inp" id="pf-ai-tone">
            ${AI_TONES.map(t => `<option value="${t.id}" ${curToneId === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div style="margin-top:12px">
        <label style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">Numéro Mobile Money (pour tes règlements)</label>
        <input class="inp" id="pf-momo-number" value="${esc(d.momoNumber || "")}" placeholder="ex: 97 XX XX XX">
      </div>

      <div style="margin-top:16px;text-align:right">
        <button class="btn sm" id="pf-save-prefs">Enregistrer mes préférences</button>
      </div>
    </div>

    <!-- 3. Assistance & Légal -->
    <div class="card" style="padding:20px;border-radius:18px;margin-bottom:18px">
      <h3 style="font-size:17px;margin:0 0 6px">Assistance & Informations</h3>
      <p class="note" style="margin:0 0 16px">Guides, support humain et cadre légal.</p>

      <div class="kv">
        <span>Centre d'aide & FAQ</span>
        <button class="btn ghost sm" data-go="aide">Consulter les guides</button>
      </div>

      ${whatsappUrl() ? `
      <div class="kv">
        <span>Aide sur WhatsApp</span>
        <a href="${whatsappUrl("Bonjour, j'ai besoin d'aide sur Wura.")}" target="_blank" rel="noopener" class="btn ghost sm" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px;color:#1B9E4B">
          Contacter l'opératrice
        </a>
      </div>` : ""}

      ${!isStandalone() ? `
      <div class="kv">
        <span>Application mobile</span>
        <button class="btn ghost sm" data-act="install-pwa">Installer sur l'écran d'accueil</button>
      </div>` : ""}

      <div class="kv">
        <span>Conditions & Confidentialité</span>
        <span style="font-size:13px"><a href="#/cgu" data-go="cgu">CGU</a> · <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a></span>
      </div>
    </div>

    <!-- 4. Sécurité du Compte -->
    <div class="card" style="padding:20px;border-radius:18px;margin-bottom:18px">
      <h3 style="font-size:17px;margin:0 0 6px">Sécurité du Compte</h3>
      <p class="note" style="margin:0 0 16px">Modification et mise à jour de ton mot de passe.</p>

      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px">
        <div>
          <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Mot de passe actuel</label>
          <input class="inp" id="pf-old-pwd" type="password" placeholder="••••••••">
        </div>
        <div>
          <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Nouveau mot de passe</label>
          <input class="inp" id="pf-new-pwd" type="password" placeholder="••••••••">
        </div>
        <div>
          <label style="font-size:12px;color:var(--gris);display:block;margin-bottom:4px">Confirmer le nouveau mot de passe</label>
          <input class="inp" id="pf-confirm-pwd" type="password" placeholder="••••••••">
        </div>

        ${pwdState?.error ? `<div style="color:#C0392B;font-size:13px;padding:8px 12px;background:rgba(192,57,43,0.08);border-radius:8px;border:1px solid rgba(192,57,43,0.2)">${esc(pwdState.error)}</div>` : ""}
        ${pwdState?.success ? `<div style="color:#27AE60;font-size:13px;padding:8px 12px;background:rgba(39,174,96,0.08);border-radius:8px;border:1px solid rgba(39,174,96,0.2)">${esc(pwdState.success)}</div>` : ""}

        <div>
          <button class="btn sm" id="pf-change-pwd-btn" ${pwdState?.busy ? "disabled" : ""}>
            ${pwdState?.busy ? "Mise à jour…" : "Mettre à jour mon mot de passe"}
          </button>
        </div>
      </div>
    </div>

    <!-- 5. DÉCONNEXION & ZONE SENSIBLE (TOTALEMENT VISIBLE ET ACCESSIBLE DIRECTEMENT) -->
    <div class="card" style="padding:22px;border-radius:18px;margin-bottom:24px;border:1.5px solid rgba(166,85,94,0.25);background:rgba(166,85,94,0.03);text-align:center">
      <h3 style="font-size:16px;margin:0 0 6px;color:#A6555E">Session & Compte</h3>
      <p class="note" style="margin:0 auto 16px;max-width:320px">Tu pourras te reconnecter à tout moment pour retrouver tous tes projets.</p>

      <button class="btn" data-act="logout" style="width:100%;padding:14px;background:#A6555E;color:#fff;border-radius:14px;font-size:15.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 14px rgba(166,85,94,0.25);border:none">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Se déconnecter
      </button>

      <div style="margin-top:16px">
        ${!state.accountDelete.confirming ? `
          <button class="btn ghost sm" style="color:var(--gris);border:none;font-size:12px" data-act="account-delete-start">Supprimer mon compte définitivement</button>
        ` : `
          <div style="padding:12px;background:#fff;border-radius:12px;border:1px solid #E7B9B9;margin-top:10px">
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
  </main></div>`;
}
