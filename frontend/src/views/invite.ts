import { api, assetUrl } from "../lib/api";
import type { GuestStatus } from "../types";
import { invitationCard } from "../lib/cards";
import { invitationView } from "../lib/invitation";
import { BrandLinkInBio } from "./brandLinkBio";
import { state, esc, referralLink } from "../state";

/* ---------- INVITATION PUBLIQUE (#/i/:slug), sans compte ----------
   Distinct de Public() (views/public.ts) : celle-ci sert l'aperçu de la propriétaire
   connectée depuis un projet déjà chargé en mémoire. Celle-ci sert une vraie visiteuse
   anonyme, à partir du seul payload public renvoyé par GET /public/i/:slug
   (backend/src/http/public.routes.ts), jamais du Project complet. */
/** Lien de carte vers le lieu, ouvert seulement si l'invitée touche le lien : rien n'est envoyé
    à Google en affichant la page. */
const mapLink = (place: string | null | undefined) => place
  ? `<a class="pub-map" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}" target="_blank" rel="noopener">Voir le lieu sur la carte</a>` : "";
const COUNT_SELECT = (id: string) => `<label class="rsvp-count" for="${id}">Vous serez combien, toi comprise ?
      <select id="${id}" class="inp">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}">${n === 1 ? "Juste moi" : n}</option>`).join("")}</select></label>`;

export function Invite(): string {
  if (state.publicInviteError) return `<div class="public"><div class="pub-inner">
    <div class="pub-foot" style="text-align:center;padding:40px 20px"><h3>Page introuvable</h3>
      <p style="margin-top:8px">${state.publicInviteError}</p></div></div></div>`;
  const pv = state.publicInvite;
  if (!pv) return `<div class="public"><div class="pub-inner"><div class="pub-foot" style="text-align:center;padding:40px 20px">Chargement…</div></div></div>`;
  if (pv.studio === "brand") return BrandLinkInBio(pv);
  const iv = invitationView({ title: pv.title, date: pv.date, time: pv.time, place: pv.place, palette: pv.palette, modules: { invitation: pv.invitation } });
  return `<div class="public"><div class="pub-inner">
    <div class="pub-card" role="img" aria-label="Invitation : ${esc(pv.title)}${pv.date ? `, ${esc(pv.date)}` : ""}${pv.place ? `, ${esc(pv.place)}` : ""}">${invitationCard({ invitation: iv }, 360, undefined, assetUrl(pv.photo))}</div>
    ${mapLink(pv.place)}
    ${state.publicRsvpDone ? `<div class="rsvp" style="text-align:center"><h3>C'est noté</h3>
      <p style="margin:6px 0 0">Ta réponse est bien enregistrée ! Hâte de te retrouver.</p></div>
      ${pv.promo ? `<div class="rsvp" style="text-align:center">
        <h3 style="font-family:Fraunces,serif">Toi aussi, tu as une fête à organiser ?</h3>
        <p style="margin:6px 0 14px">Anniversaire, baptême, mariage : invitation, budget et liste de courses prêts en quelques minutes. Le premier est gratuit.</p>
        <a class="btn" href="${esc(pv.ref ? referralLink(pv.ref) : `${location.origin}${location.pathname}#/landing`)}" style="display:inline-block;text-decoration:none">Organiser la mienne</a></div>` : ""}`
      : `<div class="rsvp"><h3>Tu viens ?</h3><p>Réponds en deux secondes, sans créer de compte.</p>
      <input id="pub-rsvp-name" placeholder="Ton prénom">
      ${COUNT_SELECT("pub-rsvp-count")}
      <div class="hp-field" aria-hidden="true"><label>Site web<input id="pub-rsvp-website" tabindex="-1" autocomplete="off"></label></div>
      <div class="rsvp-btns"><button class="y" data-pub-rsvp="Vient">Je viens</button>
        <button data-pub-rsvp="Peut-être">Peut-être</button>
        <button data-pub-rsvp="Ne vient pas">Je ne peux pas</button></div></div>`}
    ${pv.branding ? `<a class="pub-foot" href="${location.origin}${location.pathname}#/landing" style="display:block;text-decoration:none;color:inherit">Créé avec <b>Wura</b> <span style="font-family:Fraunces,serif;font-style:italic">Maison de Création</span> · Organise le tien</a>` : ""}
  </div></div>`;
}

export async function submitInviteRsvp(slug: string, name: string, status: GuestStatus, email?: string, website?: string, count?: number): Promise<void> {
  await api(`/public/i/${slug}/rsvp`, { method: "POST", body: { name, status, email: email || undefined, website: website || undefined, count } });
}
