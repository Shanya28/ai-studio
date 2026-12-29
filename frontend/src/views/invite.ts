import { BrandLinkInBio } from "./brandLinkBio";
import { state, esc } from "../state";

/** Boutique publique (#/i/:slug), sans compte : une vraie cliente, à partir du seul contenu
    renvoyé par GET /public/i/:slug (backend/src/http/public.routes.ts), jamais du projet
    complet. L'adresse #/i/ date des invitations : gardée, des boutiques déjà partagées s'en servent. */
export function Invite(): string {
  const wait = (html: string) => `<div class="public"><div class="pub-inner"><div class="pub-foot" style="text-align:center;padding:40px 20px">${html}</div></div></div>`;
  if (state.publicInviteError) return wait(`<h3>Page introuvable</h3><p style="margin-top:8px">${esc(state.publicInviteError)}</p>`);
  return state.publicInvite ? BrandLinkInBio(state.publicInvite) : wait("Chargement…");
}
