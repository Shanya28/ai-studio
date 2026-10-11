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
    <div class="logo"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="30" height="30"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
    <div style="display:flex;gap:10px;align-items:center">
      <button class="sound-btn" data-act="toggle-sound" title="Sons de l'application" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Sons"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>
      <button class="theme-btn" data-act="open-theme-picker" title="Changer de thème" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Thème"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg></button>
      <button class="btn ghost sm" data-go="aide">Aide & FAQ</button>
      <button class="btn ghost sm" data-go="auth">Connexion</button>
    </div>
  </header>

  <main class="app-landing-main">
    <!-- ATELIER D'ACTION DIRECT -->
    <div class="mir-card mir-hero" style="margin-top:14px">
      <span class="pill" style="font-size:11px;background:var(--rose);color:#fff;margin-bottom:8px">L'Atelier Créatif Tout-en-Un</span>
      <h1 class="mir-heading" style="font-size:clamp(22px,4vw,28px);margin:8px 0 6px">Qu'est-ce qu'on crée aujourd'hui ?</h1>
      <p class="mir-sub">Une fête, une marque, une routine ou ton budget : l'Atelier conçoit ton projet sur-mesure.</p>
      <textarea id="mir-input" rows="2" placeholder="Une soirée d'anniversaire rose gold, ma marque de cosmétiques, mon budget 50/30/20..."></textarea>
      <div class="mir-row" style="display:flex;gap:8px;align-items:center">
        <button class="btn" id="mir-submit" style="flex:1;padding:13px;font-size:15px">Donner vie à mon projet →</button>
        <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter ton idée au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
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
        <button class="btn ghost sm" data-go="inspirations" style="font-size:12px">Inspirations</button>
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
          <span class="app-tile-icon" style="background:#FBE9E7;color:#D84315">${studioIcon("event")}</span>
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

    <!-- HISTOIRE DE LA MAISON WURA -->
    <div class="card" style="margin-top:34px;background:var(--fond-carte-subtil);border:1px solid var(--trait);padding:24px 22px;border-radius:18px">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
        <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="36" height="36" style="border-radius:10px">
        <div>
          <span class="pill" style="font-size:10.5px;background:var(--rose);color:#fff">Histoire & Origine</span>
          <h2 style="font-size:19px;margin:3px 0 0;font-family:Fraunces,serif;color:var(--bois-fonce)">Pourquoi notre Maison s'appelle Wura ?</h2>
        </div>
      </div>
      <p style="font-size:14px;color:var(--texte);line-height:1.65;margin:0 0 14px">
        En Yoruba, <strong>Wùrà</strong> désigne <strong>l'Or pur</strong>. L'or ne rouille jamais. Il traverse le temps, se polit avec amour et incarne la noblesse ainsi que l'indépendance.
      </p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:16px">
        <div style="background:#fff;padding:12px 14px;border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:13px;color:var(--bois-fonce);display:block;margin-bottom:3px">L'Or de tes finances</b>
          <span style="font-size:12px;color:var(--gris);line-height:1.4;display:block">Faire fructifier tes revenus, gérer ton budget 50/30/20 et sécuriser ton épargne (Money Studio).</span>
        </div>
        <div style="background:#fff;padding:12px 14px;border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:13px;color:var(--bois-fonce);display:block;margin-bottom:3px">L'Or de ton ambition</b>
          <span style="font-size:12px;color:var(--gris);line-height:1.4;display:block">Façonner ton CV, préparer tes entretiens d'embauche et propulser ton parcours professionnel (Carrière Studio).</span>
        </div>
        <div style="background:#fff;padding:12px 14px;border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:13px;color:var(--bois-fonce);display:block;margin-bottom:3px">L'Or de ton identité</b>
          <span style="font-size:12px;color:var(--gris);line-height:1.4;display:block">Bâtir une marque remarquable, son logo, son packaging et son catalogue produits (Brand Studio).</span>
        </div>
        <div style="background:#fff;padding:12px 14px;border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:13px;color:var(--bois-fonce);display:block;margin-bottom:3px">L'Or de tes célébrations</b>
          <span style="font-size:12px;color:var(--gris);line-height:1.4;display:block">Graver tes plus beaux moments (mariages, dots, fêtes) comme des joyaux (Event Studio).</span>
        </div>
        <div style="background:#fff;padding:12px 14px;border-radius:12px;border:1px solid var(--trait)">
          <b style="font-size:13px;color:var(--bois-fonce);display:block;margin-bottom:3px">L'Or de ton éclat</b>
          <span style="font-size:12px;color:var(--gris);line-height:1.4;display:block">Révéler ta beauté brute, soigner ta peau et sublimer tes cheveux afro (Beauty Studio).</span>
        </div>
      </div>
      <p style="font-size:12.5px;color:var(--gris);margin:0;font-style:italic">
        Wura est ton atelier d'artisanat moderne : chaque projet y est façonné comme un bijou sur-mesure.
      </p>
    </div>

    <!-- BAS DE PAGE DISCRET -->
    <div style="text-align:center;margin:34px 0 20px;padding:0 16px">
      <p style="font-size:13px;color:var(--gris);margin:0 0 10px">
        <b>Accès offert & illimité</b> pour la phase de lancement.
      </p>
      <div style="display:flex;gap:14px;justify-content:center;font-size:12px;color:var(--gris)">
        <a href="#/aide" data-go="aide">Centre d'aide</a> ·
        <a href="#/cgu" data-go="cgu">CGU</a> ·
        <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a> ·
        <a href="#/pricing" data-go="pricing">Offres</a>
      </div>
    </div>
  </main>`;
}
