import { state, esc, toast } from "../state";
import { Side } from "./side";

export function Referral(): string {
  const userName = state.user?.name || state.draft.host || "Créatrice";
  const origin = window.location.origin;
  const refCode = (state.user?.name || "studio").toLowerCase().replace(/[^a-z0-9]/g, "");
  const refLink = `${origin}/?ref=${encodeURIComponent(refCode)}`;
  const waMsg = `Coucou ! J'utilise AI Studio for Girls pour monter mes projets (événements, marque, budget et soins). C'est pratique et rapide.\n\nRejoins l'atelier avec mon lien d'invitation : ${refLink}`;

  return `<div class="shell">${Side("referral")}<main class="main">
    <div class="topline">
      <div>
        <h1 class="hi">Parrainage & Collaboration</h1>
        <p class="sub">Invite tes amies et tes associées à créer avec toi sur AI Studio for Girls.</p>
      </div>
    </div>

    <div class="grid2" style="margin-top:24px;gap:24px">
      <!-- CARTE PARRAINAGE -->
      <div class="card" style="padding:26px;border-radius:18px;background:var(--fond-carte);border:1.5px solid var(--rose)">
        <span class="pill" style="font-size:11px;background:var(--rose);color:#fff">Offre Parrainage</span>
        <h2 style="font-size:24px;margin:12px 0 8px;font-family:Fraunces,serif;color:var(--bois-fonce)">Gagne 1 mois d'accès Créatrice</h2>
        <p style="font-size:14.5px;color:var(--gris);line-height:1.5;margin-bottom:18px">
          Partage ton lien exclusif avec 2 amies. Dès qu'elles créent leur premier studio, vous recevez toutes les deux 1 mois d'abonnement offert pour des projets illimités !
        </p>

        <div style="background:var(--fond-carte-subtil);border:1px dashed var(--rose);padding:14px;border-radius:12px;margin-bottom:18px">
          <span class="note" style="display:block;margin-bottom:6px">Ton lien d'invitation personnel :</span>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="text" readonly value="${esc(refLink)}" id="ref-link-input" style="flex:1;font-size:13px;padding:8px 10px;border:1px solid var(--trait);border-radius:8px;background:var(--fond-carte)">
            <button class="btn sm" data-act="copy-ref-link">Copier</button>
          </div>
        </div>

        <button class="btn" data-act="share-ref-wa" style="width:100%;background:#25D366;color:#fff;border:none;padding:12px;font-size:15px;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.12.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29"/></svg>
          Inviter sur WhatsApp en 1 clic
        </button>
      </div>

      <!-- CARTE COLLABORATION -->
      <div class="card" style="padding:26px;border-radius:18px">
        <span class="pill" style="font-size:11px">Co-organisation</span>
        <h2 style="font-size:24px;margin:12px 0 8px;font-family:Fraunces,serif;color:var(--bois-fonce)">Travailler à deux sur un projet</h2>
        <p style="font-size:14.5px;color:var(--gris);line-height:1.5;margin-bottom:16px">
          Tu organises un mariage avec ta sœur ? Tu lances une marque avec une amie associée ?
        </p>

        <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:20px">
          <div style="display:flex;gap:12px;align-items:flex-start">
            <span style="font-weight:600;color:var(--bois);font-size:16px">•</span>
            <div>
              <b style="font-size:14px;color:var(--bois-fonce)">Accès instantané par lien</b>
              <p style="font-size:13px;color:var(--gris);margin:2px 0 0">Ta collaboratrice peut ouvrir le projet sur son smartphone sans mot de passe compliqué.</p>
            </div>
          </div>

          <div style="display:flex;gap:12px;align-items:flex-start">
            <span style="font-weight:600;color:var(--bois);font-size:16px">•</span>
            <div>
              <b style="font-size:14px;color:var(--bois-fonce)">Checklist partagée</b>
              <p style="font-size:13px;color:var(--gris);margin:2px 0 0">Chacune coche ses tâches et voit l'avancement en temps réel.</p>
            </div>
          </div>

          <div style="display:flex;gap:12px;align-items:flex-start">
            <span style="font-weight:600;color:var(--bois);font-size:16px">•</span>
            <div>
              <b style="font-size:14px;color:var(--bois-fonce)">Exports WhatsApp synchronisés</b>
              <p style="font-size:13px;color:var(--gris);margin:2px 0 0">Partagez facilement les cartons et les messages dans vos groupes respectifs.</p>
            </div>
          </div>
        </div>

        <button class="btn ghost" data-go="projects" style="width:100%">
          Ouvrir un projet pour inviter une copine →
        </button>
      </div>
    </div>
  </main></div>`;
}
