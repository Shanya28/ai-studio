import { api } from "../lib/api";
import type { GuestStatus, Project, PublicInvite } from "../types";
import { invitationCard } from "../lib/cards";
import { photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { BrandLinkInBio } from "./brandLinkBio";
import { state, cur, esc, refreshProject } from "../state";
import { Dashboard } from "./dashboard";

/* ---------- PAGE PUBLIQUE (ce que reçoit une invitée ou aperçu créatrice) ---------- */
export function Public(): string {
  const p = cur(); if (!p) return Dashboard();
  if (p.studio === "brand") {
    const pv: PublicInvite = {
      title: p.title,
      studio: p.studio,
      type: p.type,
      date: p.date,
      time: p.time,
      place: p.place,
      palette: p.palette,
      invitation: p.modules.invitation ?? null,
      photo: photoUrl(p, "brand") || photoUrl(p, "product") || null,
      branding: !!p.access?.branding,
      theme: p.modules.theme ? { name: p.modules.theme.name, dress: p.modules.theme.dress } : null,
      strategy: p.modules.strategy ?? null,
      visual: p.modules.visual ?? null,
      products: p.modules.products?.products ?? [],
      contactPhone: p.contactPhone ?? null,
      vibe: p.vibe,
      host: null,
      responded: p.guestList.length,
    };
    return BrandLinkInBio(pv, true);
  }
  const iv = invitationView(p);
  return `<div class="public"><div class="pub-inner">
    <div class="pub-card" role="img" aria-label="Invitation : ${esc(p.title)}${p.date ? `, ${esc(p.date)}` : ""}${p.place ? `, ${esc(p.place)}` : ""}">${invitationCard({ invitation: iv }, 360, undefined, photoUrl(p, "invitation"))}</div>
    ${state.rsvpDone ? `<div class="rsvp" style="text-align:center"><h3>C'est noté</h3>
      <p style="margin:6px 0 0">Ta réponse est enregistrée. Un rappel arrive avant le jour J.</p></div>`
      : `<div class="rsvp"><h3>Tu viens ?</h3><p>Réponds en deux secondes, sans créer de compte.</p>
      <input id="rsvp-name" placeholder="Ton prénom">
      <input id="rsvp-email" type="email" placeholder="Email (optionnel, pour recevoir le rappel)" style="margin-top:8px">
      <div class="hp-field" aria-hidden="true"><label>Site web<input id="rsvp-website" tabindex="-1" autocomplete="off"></label></div>
      <div class="rsvp-btns"><button class="y" data-rsvp-answer="Vient">Je viens</button>
        <button data-rsvp-answer="Peut-être">Peut-être</button>
        <button data-rsvp-answer="Ne vient pas">Je ne peux pas</button></div></div>`}
    <div class="pub-foot">${p.access?.branding ? `Créé avec <b>Wura</b> <span style="font-family:Fraunces,serif;font-style:italic">Maison de Création</span> · Organise le tien<br><small style="color:var(--gris)">Cette mention disparaît sur un projet débloqué ou avec l'offre Créatrice.</small>` : ""}
      <div style="margin-top:10px"><button class="btn ghost sm" data-go="project">Revenir à mon projet</button></div></div>
  </div></div>`;
}

export async function submitPublicRsvp(p: Project, name: string, status: GuestStatus, email?: string, website?: string): Promise<Project> {
  const slug = (p.link || "").replace(/^i\//, "");
  await api(`/public/i/${slug}/rsvp`, { method: "POST", body: { name, status, email: email || undefined, website: website || undefined } });
  return refreshProject(p.id);
}
