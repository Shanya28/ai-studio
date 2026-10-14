import { authToken } from "../lib/api";
import { studioIcon } from "../lib/cards";
import { isSoundEnabled } from "../lib/sound";
import { go } from "../state";

export function Landing(): string {
  if (authToken()) {
    go("dashboard");
    return "";
  }

  const soundOn = isSoundEnabled();

  return `
  <!-- HEADER MOBILE ÉPURÉ RESPECTANT LE HAUT DE L'APPAREIL -->
  <header class="app-landing-header">
    <div class="logo">
      <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="32" height="32" style="border-radius:8px">
      <div class="logo-text"><b>Wura</b><span>Maison de Création</span></div>
    </div>
    <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
      <button class="sound-btn ${soundOn ? "is-active" : "is-muted"}" data-act="toggle-sound" title="${soundOn ? "Sons activés (cliquer pour couper)" : "Sons coupés (cliquer pour activer)"}" style="background:${soundOn ? "rgba(46,125,50,0.08)" : "none"};border:1px solid ${soundOn ? "rgba(46,125,50,0.25)" : "transparent"};border-radius:50%;cursor:pointer;padding:6px;display:flex;align-items:center;color:${soundOn ? "#2E7D32" : "var(--gris)"};transition:all .15s" aria-label="Sons">
        ${soundOn ? `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
        ` : `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <line x1="23" y1="9" x2="17" y2="15"/>
            <line x1="17" y1="9" x2="23" y2="15"/>
          </svg>
        `}
      </button>
      <button class="theme-btn" data-act="open-theme-picker" title="Thème" style="background:none;border:none;cursor:pointer;padding:6px;display:flex;align-items:center;color:inherit" aria-label="Thème">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
        </svg>
      </button>
      <button class="btn ghost sm" data-go="auth" data-auth-mode="login" style="padding:7px 12px;font-size:12.5px;border-radius:20px">Connexion</button>
    </div>
  </header>

  <!-- ONBOARDING HERO MOBILE SANS DÉBORDEMENT -->
  <main class="app-landing-main">
    <div class="card" style="border-radius:24px;padding:26px 20px;text-align:center;background:var(--fond-carte-subtil);border:1px solid var(--trait);box-shadow:0 8px 30px rgba(58,42,45,0.06);box-sizing:border-box">
      
      <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(185,131,122,0.12);padding:5px 12px;border-radius:20px;margin-bottom:14px">
        <span style="width:6px;height:6px;border-radius:50%;background:var(--rose)"></span>
        <span style="font-size:11.5px;font-weight:600;color:var(--rose);letter-spacing:0.3px">L'Artisanat Moderne Mobile</span>
      </div>

      <h1 style="font-family:Fraunces,serif;font-size:clamp(24px,6.5vw,33px);line-height:1.2;margin:0 0 12px;color:var(--encre);font-weight:500">
        Donne vie à tes projets les plus précieux
      </h1>

      <p style="font-size:14px;line-height:1.55;color:var(--gris);margin:0 auto 22px;max-width:420px">
        L'application pour concevoir tes événements, bâtir ta marque, révéler ta beauté, piloter tes finances et réussir ta carrière.
      </p>

      <!-- APERÇU ÉLÉGANT DES 5 UNIVERS (CLIQUABLES POUR VOIR LES INFOS) -->
      <div style="display:flex;flex-direction:column;gap:10px;text-align:left;margin-bottom:26px">
        <div class="landing-studio-bar" data-act="open-studio-info" data-studio="event" role="button" tabindex="0" title="Cliquer pour voir les détails d'Event Studio">
          <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(145deg, #FFF5F2, #F7DFD8);border:1.2px solid #E8C5BC;color:#9A5B52;box-shadow:0 2px 8px rgba(185,131,122,0.18);display:flex;align-items:center;justify-content:center;flex-shrink:0">${studioIcon("event")}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;color:var(--encre);display:block">Événements & Cérémonies</b>
            <span style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Invitations d'art, plannings, dots & pagnes</span>
          </div>
          <div style="display:flex;align-items:center;gap:3px;color:var(--bois-fonce);font-size:11.5px;font-weight:600">
            <span style="color:var(--gris);font-size:11px">Infos</span>
            <span style="font-size:14px">→</span>
          </div>
        </div>

        <div class="landing-studio-bar" data-act="open-studio-info" data-studio="brand" role="button" tabindex="0" title="Cliquer pour voir les détails de Brand Studio">
          <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(145deg, #FAF4FA, #EFE1EF);border:1.2px solid #D8BFD8;color:#723772;box-shadow:0 2px 8px rgba(142,74,142,0.18);display:flex;align-items:center;justify-content:center;flex-shrink:0">${studioIcon("brand")}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;color:var(--encre);display:block">Marque & Identité</b>
            <span style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Logos d'orfèvre, packaging & boutique Link-in-bio</span>
          </div>
          <div style="display:flex;align-items:center;gap:3px;color:var(--bois-fonce);font-size:11.5px;font-weight:600">
            <span style="color:var(--gris);font-size:11px">Infos</span>
            <span style="font-size:14px">→</span>
          </div>
        </div>

        <div class="landing-studio-bar" data-act="open-studio-info" data-studio="beauty" role="button" tabindex="0" title="Cliquer pour voir les détails de Beauty Studio">
          <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(145deg, #FFF7F7, #FCE3E3);border:1.2px solid #F3C4C4;color:#C24848;box-shadow:0 2px 8px rgba(229,115,115,0.18);display:flex;align-items:center;justify-content:center;flex-shrink:0">${studioIcon("beauty")}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;color:var(--encre);display:block">Beauté & Routines</b>
            <span style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Soins sur-mesure, nail art & shopping list</span>
          </div>
          <div style="display:flex;align-items:center;gap:3px;color:var(--bois-fonce);font-size:11.5px;font-weight:600">
            <span style="color:var(--gris);font-size:11px">Infos</span>
            <span style="font-size:14px">→</span>
          </div>
        </div>

        <div class="landing-studio-bar" data-act="open-studio-info" data-studio="money" role="button" tabindex="0" title="Cliquer pour voir les détails de Money Studio">
          <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(145deg, #F4FAF0, #DEEED4);border:1.2px solid #C4DFC3;color:#1E6322;box-shadow:0 2px 8px rgba(46,125,50,0.18);display:flex;align-items:center;justify-content:center;flex-shrink:0">${studioIcon("money")}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;color:var(--encre);display:block">Finances & Budget</b>
            <span style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Règle 50/30/20 & rentabilité business</span>
          </div>
          <div style="display:flex;align-items:center;gap:3px;color:var(--bois-fonce);font-size:11.5px;font-weight:600">
            <span style="color:var(--gris);font-size:11px">Infos</span>
            <span style="font-size:14px">→</span>
          </div>
        </div>

        <div class="landing-studio-bar" data-act="open-studio-info" data-studio="tech" role="button" tabindex="0" title="Cliquer pour voir les détails de Carrière Studio">
          <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(145deg, #F0F2FA, #DCE0F5);border:1.2px solid #BFC6EE;color:#2C3C96;box-shadow:0 2px 8px rgba(63,81,181,0.18);display:flex;align-items:center;justify-content:center;flex-shrink:0">${studioIcon("tech")}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:13.5px;color:var(--encre);display:block">Carrière & Ambition</b>
            <span style="font-size:12px;color:var(--gris);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">CV Word professionnel & simulation d'entretien</span>
          </div>
          <div style="display:flex;align-items:center;gap:3px;color:var(--bois-fonce);font-size:11.5px;font-weight:600">
            <span style="color:var(--gris);font-size:11px">Infos</span>
            <span style="font-size:14px">→</span>
          </div>
        </div>
      </div>

      <!-- BOUTONS D'ACTION MOBILES -->
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="btn" data-go="auth" data-auth-mode="register" style="width:100%;padding:15px;font-size:15.5px;font-weight:600;border-radius:26px;box-shadow:0 4px 14px rgba(185,131,122,0.35);justify-content:center">
          Commencer l'expérience →
        </button>
        <button class="btn ghost" data-go="auth" data-auth-mode="login" style="width:100%;padding:13px;font-size:14px;border-radius:26px;justify-content:center">
          J'ai déjà un compte · Connexion
        </button>
      </div>

      <p style="font-size:12px;color:var(--gris);margin:16px 0 0">
        Accès complet offert pour le lancement
      </p>
    </div>

    <!-- PIED DE PAGE DISCRET -->
    <div style="text-align:center;margin-top:28px">
      <div style="display:flex;gap:12px;justify-content:center;font-size:12px;color:var(--gris)">
        <a href="#/aide" data-go="aide" style="color:inherit;text-decoration:none">Centre d'aide</a> ·
        <a href="#/cgu" data-go="cgu" style="color:inherit;text-decoration:none">CGU</a> ·
        <a href="#/confidentialite" data-go="confidentialite" style="color:inherit;text-decoration:none">Confidentialité</a>
      </div>
      <p style="font-size:11px;color:var(--bois-fonce);margin:10px 0 0;font-style:italic">
        Wura · Maison de Création
      </p>
    </div>
  </main>`;
}
