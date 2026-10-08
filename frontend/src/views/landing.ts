import { studioIcon } from "../lib/cards";
import { authToken } from "../lib/api";
import { go } from "../state";

export function Landing(): string {
  if (authToken()) {
    go("dashboard");
    return "";
  }

  return `
  <!-- HEADER APP ÉPURÉ -->
  <header class="app-landing-header">
    <div class="logo"><img class="logo-mark" src="/icons/logo-mark.png" alt="AI Studio" width="30" height="30"><div class="logo-text"><b>AI Studio</b><span>for Girls</span></div></div>
    <div style="display:flex;gap:10px;align-items:center">
      <button class="theme-btn" data-act="toggle-theme" title="Changer de thème (mode nuit)" style="background:none;border:none;font-size:18px;cursor:pointer;padding:4px">🌙</button>
      <button class="btn ghost sm" data-go="auth">Connexion</button>
    </div>
  </header>

  <main class="app-landing-main">
    <!-- ATELIER D'ACTION DIRECT -->
    <div class="mir-card mir-hero" style="margin-top:14px">
      <span class="pill" style="font-size:11px;background:var(--rose);color:#fff;margin-bottom:8px">✦ L'Atelier Créatif Tout-en-Un</span>
      <h1 class="mir-heading" style="font-size:clamp(22px,4vw,28px);margin:8px 0 6px">Qu'est-ce qu'on crée aujourd'hui ?</h1>
      <p class="mir-sub">Décris ton idée en une phrase, l'IA construit le projet complet avec toi.</p>
      <textarea id="mir-input" rows="2" placeholder="Une soirée d'anniversaire rose gold, ma marque de cosmétiques, mon budget 50/30/20..."></textarea>
      <div class="mir-row" style="display:flex;gap:8px;align-items:center">
        <button class="btn" id="mir-submit" style="flex:1;padding:13px;font-size:15px">Rendre ça réel →</button>
        <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter ton idée au micro 🎙️">🎙️</button>
      </div>
      <div class="mir-suggest">
        <button class="chip" data-mir-fill="Organiser mon anniversaire chic pour 15 copines">Anniversaire chic</button>
        <button class="chip" data-mir-fill="Lancer une petite marque de cosmétiques et gloss">Marque cosmétiques</button>
        <button class="chip" data-mir-fill="Gérer mon budget mensuel 50/30/20 et mon épargne">Budget 50/30/20</button>
        <button class="chip" data-mir-fill="Routine éclat et soins pour peau noire mixte">Routine éclat</button>
        <button class="chip" data-mir-fill="Organiser une dot traditionnelle avec pagne officiel">Dot & Cérémonie</button>
      </div>
    </div>

    <!-- GRILLE DES STUDIOS TACTILES (APP LAUNCHER) -->
    <div style="margin-top:28px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h2 style="font-size:18px;margin:0;font-family:Fraunces,serif;color:var(--bois-fonce)">Ou choisis un studio</h2>
        <button class="btn ghost sm" data-go="inspirations" style="font-size:12px">Inspirations ✨</button>
      </div>

      <div class="app-studios-grid">
        <button class="app-studio-tile" data-studio="event">
          <span class="app-tile-icon" style="background:#FFF0ED;color:#B9837A">${studioIcon("event")}</span>
          <div>
            <b>Event Studio</b>
            <small>Anniversaires, soirées, invitations</small>
          </div>
        </button>

        <button class="app-studio-tile" data-studio="event" data-type="mariage">
          <span class="app-tile-icon" style="background:#FBE9E7;color:#D84315">👑</span>
          <div>
            <b>Cérémonies</b>
            <small>Mariage, dot, baptême & pagne</small>
          </div>
        </button>

        <button class="app-studio-tile" data-studio="brand">
          <span class="app-tile-icon" style="background:#F5EFF5;color:#8E4A8E">${studioIcon("brand")}</span>
          <div>
            <b>Brand Studio</b>
            <small>Logo, packaging, marque</small>
          </div>
        </button>

        <button class="app-studio-tile" data-studio="beauty">
          <span class="app-tile-icon" style="background:#FFF5F5;color:#E57373">${studioIcon("beauty")}</span>
          <div>
            <b>Beauty Studio</b>
            <small>Routines visage, soins, nail art</small>
          </div>
        </button>

        <button class="app-studio-tile" data-studio="money">
          <span class="app-tile-icon" style="background:#F1F8E9;color:#2E7D32">${studioIcon("money")}</span>
          <div>
            <b>Money Studio</b>
            <small>Budget 50/30/20 & rentabilité</small>
          </div>
        </button>

        <button class="app-studio-tile" data-studio="tech">
          <span class="app-tile-icon" style="background:#E8EAF6;color:#3F51B5">${studioIcon("tech")}</span>
          <div>
            <b>Carrière Studio</b>
            <small>CV, lettre de motivation, entretiens</small>
          </div>
        </button>
      </div>
    </div>

    <!-- BAS DE PAGE DISCRET -->
    <div style="text-align:center;margin:34px 0 20px;padding:0 16px">
      <p style="font-size:13px;color:var(--gris);margin:0 0 10px">
        ✨ <b>Accès offert & illimité</b> pour la phase de lancement.
      </p>
      <div style="display:flex;gap:14px;justify-content:center;font-size:12px;color:var(--gris)">
        <a href="#/cgu" data-go="cgu">CGU</a> ·
        <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a> ·
        <a href="#/pricing" data-go="pricing">Offres</a>
      </div>
    </div>
  </main>`;
}
