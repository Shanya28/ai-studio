import type { Project as ProjectType } from "../types";
import { PALETTES, fcfa, priceFcfa, BRAND_TYPES, GEN_MODULES, CEREMONY_MODULES, CEREMONY_TYPES, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { invitationCard, logoCard } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { invitationView } from "../lib/invitation";
import { state, esc, cur, studioOf, zonesOf, progress } from "../state";
import { Side } from "./side";
import { Panel } from "../panels/event";
import { PanelBrand } from "../panels/brand";
import { PanelBeauty } from "../panels/beauty";
import { PanelTech, duration } from "../panels/tech";
import { PanelMoney } from "../panels/money";
import { Dashboard } from "./dashboard";
import { Board } from "./board";
import { LockedPanel } from "./locked";

function panelOf(p: ProjectType): string {
  if (p.access && !p.access.unlocked) return LockedPanel(p);
  if (state.tab === "board") return Board(p);
  return p.studio === "brand" ? PanelBrand(p) : p.studio === "beauty" ? PanelBeauty(p) : p.studio === "tech" ? PanelTech(p) : p.studio === "money" ? PanelMoney(p) : Panel(p);
}

/** Résumé du brief : jamais un nouveau texte inventé pour l'occasion, seulement une
    description déjà générée et validée (theme.concept, strategy.positionnement...),
    juste mise en avant en haut de page plutôt qu'enfouie dans un onglet. */
function heroSummary(p: ProjectType): { desc: string; mood: string[] } {
  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      return { desc: `Rentabilité : seuil de ${m?.pointMortUnitesParMois ?? 0} ventes/mois pour amortir les charges.`, mood: ["Prix conseillé", "Marges nettes", "Point mort"] };
    }
    if (p.type === "savings") {
      const m = p.modules.savingsPlan;
      return { desc: `Objectif : réunir ${fcfa(m?.montantCible)} avec un effort de ${fcfa(m?.effortMensuel)}/mois.`, mood: ["Épargne", "Fonds d'urgence", "Discipline"] };
    }
    const m = p.modules.budgetPlan;
    return { desc: `Budget 50/30/20 équilibré basé sur un revenu de ${fcfa(m?.revenuEstime)}.`, mood: ["Besoins 50%", "Plaisirs 30%", "Épargne 20%"] };
  }
  if (p.studio === "brand") {
    const s = p.modules.strategy;
    return { desc: s?.positionnement || "", mood: s?.personnalite || [] };
  }
  if (p.studio === "tech") {
    if (p.type === "etude-de-cas") return { desc: p.modules.story?.accroche || "", mood: [] };
    if (p.type === "candidature") return { desc: p.modules.cv?.profil || "", mood: (p.modules.cv?.competences ?? []).slice(0, 3) };
    return { desc: "", mood: (p.modules.skills?.skills ?? []).slice(0, 3).map((s: any) => s.name) };
  }
  if (p.studio === "beauty") {
    const l = p.modules.looks?.looks?.[0];
    return { desc: l?.desc || "", mood: p.modules.profile?.objectifs?.slice(0, 3) || [] };
  }
  return { desc: p.modules.theme?.concept || "", mood: [] };
}

/** Mosaïque éditoriale asymétrique : mêmes visuels réels qu'avant (aucun contenu fabriqué),
    juste composés comme une page de moodboard plutôt qu'une grille SaaS uniforme. */
export function Cover(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      return `<div class="cover-ed">
      <button class="cv ced-mood txt" data-tab="rentabilite"><span>Marge unitaire</span><p style="font-size:22px;color:var(--vert, #2e7d32);font-weight:700">+${m ? fcfa(m.margeUnitaireFcfa) : ""}</p></button>
      <button class="cv ced-inv txt" data-tab="seuil"><span>Point mort</span><p style="font-size:20px;font-weight:700">${m ? `${m.pointMortUnitesParMois} ventes/mois` : ""}</p></button>
      <button class="cv ced-detail full txt" data-tab="rentabilite"><span>Prix conseillé</span><p style="font-size:18px;font-weight:700">${m ? fcfa(m.prixVenteConseille) : ""}</p></button></div>`;
    }
    if (p.type === "savings") {
      const m = p.modules.savingsPlan;
      return `<div class="cover-ed">
      <button class="cv ced-mood txt" data-tab="objectif"><span>Cible</span><p style="font-size:22px;font-weight:700;color:var(--bois)">${m ? fcfa(m.montantCible) : ""}</p></button>
      <button class="cv ced-inv txt" data-tab="objectif"><span>Effort mensuel</span><p style="font-size:20px;font-weight:700">${m ? `${fcfa(m.effortMensuel)} / mois` : ""}</p></button>
      <button class="cv ced-detail full txt" data-tab="challenge"><span>Challenge</span><p>${m?.challenge?.length ? `${m.challenge.length} étapes vers l'objectif` : "Plan d'épargne"}</p></button></div>`;
    }
    const m = p.modules.budgetPlan;
    return `<div class="cover-ed">
    <button class="cv ced-mood txt" data-tab="repartition"><span>50% Besoins</span><p style="font-size:22px;font-weight:700;color:var(--bois)">${m ? fcfa(Math.round(m.revenuEstime * m.partBesoins)) : ""}</p></button>
    <button class="cv ced-inv txt" data-tab="repartition"><span>20% Épargne</span><p style="font-size:20px;font-weight:700;color:var(--vert, #2e7d32)">${m ? fcfa(Math.round(m.revenuEstime * m.partEpargne)) : ""}</p></button>
    <button class="cv ced-detail full txt" data-tab="enveloppes"><span>Enveloppes MoMo / Cash</span><p>${m?.enveloppes?.length ? `${m.enveloppes.length} enveloppes configurées` : "Gestion budgétaire"}</p></button></div>`;
  }
  if (p.studio === "brand") {
    const logo = p.modules.visual?.logo || "wordmark", locked = !!p.access && !p.access.unlocked;
    const names = p.modules.names?.names || [];
    return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="visuel" style="background:#fff">${logoCard(p.title, c, logo, 420, photoUrl(p, "brand"))}</button>
    <button class="cv ced-inv ${locked ? "locked" : ""}" data-tab="produits" ${locked ? `style="background:linear-gradient(135deg,${c[1]},${c[3]})"` : ""}>${locked ? `<span class="lock-mark">Photo verrouillée</span>` : photo(p, "packaging", `Packaging de ${p.title}`, { regen: false })}<b>Packaging</b></button>
    <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
    <button class="cv ced-detail txt" data-tab="identite">${names.length ? `<span>Noms proposés</span>${names.slice(0, 3).map((n: any) => `<div class="pv-tl"><u>·</u>${esc(n.name)}</div>`).join("")}` : `<span>Positionnement</span><p>${esc((p.modules.strategy?.positionnement || "").slice(0, 140))}</p>`}</button></div>`;
  }
  if (p.studio === "tech") {
    const m = p.modules;
    if (p.type === "etude-de-cas") {
      const timing = m.pitchTiming;
      return `<div class="cover-ed">
      <button class="cv ced-mood" data-tab="histoire">${photo(p, "mockup", `Ton projet ${m.story?.titre || p.title} sur un écran`, { regen: false })}<b>${esc(m.story?.titre || p.title)}</b></button>
      <button class="cv ced-inv txt" data-tab="oral"><span>Version entretien</span><p>${timing ? `${Math.round(timing.totalSeconds / 60)} min à l'oral` : "Pitch"}</p></button>
      <button class="cv ced-detail full txt" data-tab="histoire"><span>Le problème</span><p>${esc((m.story?.probleme || "").slice(0, 140))}</p></button></div>`;
    }
    if (p.type === "candidature") return `<div class="cover-ed">
      <button class="cv ced-mood" data-tab="cv">${photo(p, "desk", "Espace de travail pour préparer ta candidature", { regen: false })}<b>${esc(p.techPoste || "Ta candidature")}</b></button>
      <button class="cv ced-inv txt" data-tab="lettre"><span>Lettre</span><p>${m.lettre ? esc(m.lettre.objet) : "À venir"}</p></button>
      <button class="cv ced-detail full txt" data-tab="cv"><span>Ton profil</span><p>${esc((m.cv?.profil || "").slice(0, 140))}</p></button></div>`;
    const plan = m.revisionPlan;
    return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="evaluation">${photo(p, "desk", "Espace de travail pour préparer l'entretien", { regen: false })}<b>${esc(p.techPoste || "Ton entretien")}</b></button>
    <button class="cv ced-inv txt" data-tab="planning"><span>Planning</span><p>${plan ? `${plan.days.length} jours · ${duration(plan.minutesPerDay)} par jour` : "À venir"}</p></button>
    <button class="cv ced-detail full txt" data-tab="questions"><span>Ce qu'ils vont évaluer</span><p>${esc((m.skills?.skills ?? []).map((s: any) => s.name).join(", "))}</p></button></div>`;
  }
  if (p.studio === "beauty") {
    // Les photos (look, ongles) n'existent que si "ongles" fait partie du focus (seul focus
    // qui génère le module looks, voir panels/beauty.ts) : pour tout autre focus (dents,
    // corps...), la couverture est faite de texte réel, jamais d'une illustration générique.
    if (p.beautyFocus.includes("ongles") && p.modules.looks) {
      const nails = p.modules.looks.nails || [], look = p.modules.looks.looks?.[0];
      return `<div class="cover-ed">
      <button class="cv ced-mood" data-tab="looks">${look ? photo(p, "look", `Look ${look.name}`, { regen: false }) : ""}<b>${esc(look?.name || "")}</b></button>
      <button class="cv ced-inv" data-tab="looks">${nails[0] ? photo(p, "nail0", `Nail art ${nails[0].name}`, { regen: false }) : ""}<b>${esc(nails[0]?.name || "Ongles")}</b></button>
      <button class="cv ced-detail full txt" data-tab="looks"><span>${esc(look?.name || "Look")}</span><p>${esc((look?.desc || "").slice(0, 140))}</p></button></div>`;
    }
    const profile = p.modules.profile, getready = p.modules.getready;
    const focusLabel = p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(" · ");
    return `<div class="cover-ed">
    <button class="cv ced-mood txt" data-tab="profil"><span>${esc(focusLabel)}</span><p>${esc(profile?.style || p.vibe)}</p></button>
    <button class="cv ced-inv txt" data-tab="profil"><span>Avant le jour J</span><p>${getready?.groups.length ? `${getready.groups.length} étapes` : "Plan"}</p></button>
    <button class="cv ced-detail full txt" data-tab="profil"><span>Objectifs</span><p>${esc((profile?.objectifs || []).join(", "))}</p></button></div>`;
  }
  const mood = p.modules.mood?.tiles || [], theme = p.modules.theme, locked = !!p.access && !p.access.unlocked;
  return `<div class="cover-ed">
    <button class="cv ced-mood" data-tab="vision">${mood[0] ? photo(p, "mood0", `Moodboard de ${theme?.name || p.title}`, { regen: false }) : ""}<b>${esc(theme?.name || p.title)}</b></button>
    <button class="cv ced-inv" data-tab="invitees" style="background:linear-gradient(150deg,${c[0]},${c[2]})">${invitationCard({ invitation: invitationView(p) }, 92, undefined, photoUrl(p, "invitation"))}<b>Invitation</b></button>
    <div class="cv ced-pal"><span>Palette</span><div class="pv-sw">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div><em>${esc(PALETTES[p.palette].name)}</em></div>
    <button class="cv ced-detail ${locked ? "locked" : ""}" data-tab="vision" ${locked ? `style="background:linear-gradient(135deg,${c[1]},${c[3]})"` : ""}>${locked ? `<span class="lock-mark">Photo verrouillée</span>` : mood[1] ? photo(p, "mood1", `Moodboard : ${mood[1].label || ""}`, { regen: false }) : ""}<b>${esc(mood[1]?.label || "Ambiance")}</b></button></div>`;
}

/** Projet verrouillé (deuxième Event, ou Brand sans paiement ni offre Créatrice) : le serveur
    a déjà retiré les modules payants, ce bandeau explique ce qui manque et propose les deux
    façons de l'ouvrir. Le prix affiché vient de la réponse serveur (access.priceFcfa). */
function lockPanel(p: ProjectType): string {
  const a = p.access;
  if (!a || a.unlocked) return "";
  const what = p.studio === "brand"
    ? "Le positionnement et les noms sont à toi. Tout le reste est déjà généré et t'attend ci-dessous."
    : "Le thème et une photo du moodboard sont à toi. Tout le reste est déjà généré et t'attend ci-dessous.";
  return `<div class="credit-gate">
    <p><b>Ce projet est à débloquer.</b> ${what}</p>
    <div class="credit-gate-actions">
      <button class="btn" data-act="unlock-project">Débloquer ce projet, ${priceFcfa(a.priceFcfa ?? 0)}</button>
      <button class="btn ghost" data-go="pricing">Passer à Créatrice</button>
    </div></div>`;
}

/** Ton univers visuel : que des champs réels (style choisi, ambiance, personnalité de marque
    déjà générée). Rien n'est inventé pour cette carte, en particulier pas de typographie :
    l'app n'en propose qu'une seule, partout.
    Pas de pastilles de palette ici : Cover() (juste au-dessus sur la page projet) en affiche
    déjà une, sans rien apporter de plus à la répéter.
    N'existe pas en Beauty (voir l'appel conditionnel plus bas) : jugée sans utilité propre
    pour ce studio, Style/Ambiance/objectifs y sont déjà visibles ailleurs sur la page. */
function visualDNACard(p: ProjectType): string {
  const { mood } = heroSummary(p);
  return `<div class="card visual-dna"><h3>Ton univers visuel</h3>
    <div class="kv"><span>Style</span><b>${p.styleDNA ? esc(p.styleDNA) : "Création sur-mesure de l'Atelier"}</b></div>
    <div class="kv"><span>Ambiance</span><b>${esc(p.vibe)}</b></div>
    ${mood.length ? `<div class="chips" style="margin-top:12px">${mood.map((m: string) => `<span class="chip">${esc(m)}</span>`).join("")}</div>` : ""}</div>`;
}

/** Prochaine étape : calculée depuis les vrais modules du studio (GEN_MODULES) comparés à
    ce qui est réellement dans p.modules, jamais une suite d'étapes inventée. Les photos sont
    exclues : elles suivent les modules texte, chacune se régénère depuis sa propre case. */
/** Progression compacte et dépliable : évite la surcharge cognitive sur mobile tout en
    donnant un accès instantané aux étapes suivantes si l'utilisatrice le souhaite. */
function nextStepPanel(p: ProjectType): string {
  const relevant = ([k]: [string, string]) => (p.studio !== "beauty" && p.studio !== "tech" && p.studio !== "money") || p.modules[k] !== undefined || p.failed.includes(k);
  const modules = (p.ceremony ? CEREMONY_MODULES : GEN_MODULES[p.studio]).filter(([k]) => k !== "images").filter(relevant);
  const isDone = (k: string) => p.modules[k] != null && !p.failed.includes(k);
  const done = modules.filter(([k]) => isDone(k));
  const next = modules.find(([k]) => !isDone(k));
  const pct = Math.round((done.length / modules.length) * 100);
  const expanded = !!state.projectChecklistExpanded;

  return `<div class="card next-panel-compact" style="padding:12px 14px;border-radius:14px;margin:12px 0 16px;box-sizing:border-box;background:var(--fond-carte);border:1px solid var(--trait)">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:140px">
        <span class="pill" style="font-size:11.5px;font-weight:700;padding:2px 8px;background:rgba(185,131,122,0.14);color:var(--bois-fonce)">${pct}% prêt</span>
        <div class="bar" style="flex:1;margin:0;min-width:60px;height:6px"><i style="width:${pct}%"></i></div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        ${next ? `<button class="btn sm" data-next-create="${next[0]}" style="font-size:11.5px;padding:5px 10px">Créer ${esc(next[1])} →</button>` : `<span style="font-size:11.5px;color:#2E7D32;font-weight:600">✓ Tout est prêt</span>`}
        <button class="btn ghost sm" data-act="toggle-project-checklist" style="font-size:11.5px;padding:4px 8px" title="Afficher ou masquer la liste des modules">
          ${expanded ? "Masquer ▲" : `Étapes (${done.length}/${modules.length}) ▼`}
        </button>
      </div>
    </div>
    ${expanded ? `
      <ul class="next-checklist" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--trait);animation:fadeIn .2s ease-out">
        ${modules.map(([k, l]) => `<li class="${isDone(k) ? "done" : next?.[0] === k ? "next" : ""}"><i></i>${esc(l)}</li>`).join("")}
      </ul>
      <div style="margin-top:10px;text-align:right">
        <button class="btn ghost sm" data-act="board-create" style="font-size:11.5px;padding:4px 10px">Créer depuis cet univers</button>
      </div>
    ` : ""}
  </div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  const S = studioOf(p), Z = zonesOf(p);
  if (!Z.some(z => z[0] === state.tab)) state.tab = Z[0]![0]!;
  const meta = p.studio === "money"
    ? (p.type === "business"
      ? [p.modules.businessPlan?.activite || "Activité", `Marge ${p.modules.businessPlan?.tauxMargePourcent ?? 0}%`, `Point mort ${p.modules.businessPlan?.pointMortUnitesParMois ?? 0} ventes`]
      : p.type === "savings"
      ? [p.modules.savingsPlan?.objectif || "Épargne", `Cible ${fcfa(p.modules.savingsPlan?.montantCible)}`, `${p.modules.savingsPlan?.dureeMois ?? 0} mois`]
      : ["Budget 50/30/20", `Revenu ${fcfa(p.modules.budgetPlan?.revenuEstime)}`, `${p.modules.budgetPlan?.postes?.length ?? 0} postes`])
    : p.studio === "event"
      ? [p.ceremony ? CEREMONY_TYPES.find(t => t.id === p.ceremony!.kind)?.label ?? "Cérémonie" : p.modules.theme?.name || p.title, `${p.guestList.filter(g => g.status === "Vient").length}/${p.guests ?? "?"} confirmées`, fcfa(p.budget), p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "date à confirmer"]
      : p.studio === "brand"
        ? [(BRAND_TYPES.find(t => t.id === p.type) || { label: "" }).label, `${p.modules.products?.products?.length || p.teaser?.products.length || 0} pièces`, PALETTES[p.palette].name]
        : p.studio === "tech"
          ? (p.type === "etude-de-cas"
            ? ["Étude de cas", "Pitch de deux minutes", "Post LinkedIn"]
            : p.type === "candidature"
            ? [p.techPoste || "Candidature", "CV et lettre", p.techEntreprise || "toutes structures"]
            : [p.techPoste || "Entretien", p.date ? `le ${new Date(p.date).toLocaleDateString("fr-FR")}` : "date à confirmer", p.techEntreprise || "entreprise non précisée"])
        : [p.modules.profile?.style || p.vibe,
          p.beautyFocus.includes("peau") ? `Peau ${(p.modules.profile?.peau || "").toLowerCase()}` : p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(", "),
          fcfa(p.budget)];
  if (p.access?.reason === "launch_free") meta.push("Offert (Lancement)");
  const sugg = p.studio === "money" ? ["Ajuste l'épargne à 25%", "Calcule avec un loyer plus bas", "Propose d'autres leviers de rentabilité"]
    : p.studio === "brand" ? ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"]
    : p.studio === "beauty" ? ["Routine plus courte", "Look plus naturel", "Budget 15 000 FCFA"]
      : p.studio === "tech" ? (p.type === "etude-de-cas" ? ["Réécris le post LinkedIn", "Refais la version orale"] : p.type === "candidature" ? ["Réécris la lettre", "Réécris le CV"] : ["Refais les questions", "Propose d'autres exercices"])
      : p.ceremony ? ["Donne plus à la réception", "Ajoute 20 invités", "Passe la palette en bordeaux"]
      : ["Je n'ai que 100 000 FCFA", "Ajoute 5 invitées", "Passe la palette en sauge"];
  const { desc } = heroSummary(p);
  return `<div class="shell">${Side("projects")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-go="projects" style="margin-bottom:12px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <div class="p-head">
      <div>
        <p class="p-eyebrow">Atelier de Création</p>
        <div class="crumb">${S.name} · Mes projets</div>
        <h1 class="p-title">${esc(p.title)}</h1>
        ${desc ? `<p class="p-desc">${esc(desc)}</p>` : ""}
        <div class="p-meta">${meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
      </div>
      <div class="p-actions-wrap" style="display:flex;flex-direction:column;gap:8px;width:100%;margin-top:10px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span style="text-align:center" title="Avancement de la checklist"><span class="pct">${progress(p)}%</span><small style="display:block;font-size:10px;color:var(--gris);margin-top:-3px">Checklist</small></span>
          ${p.access && !p.access.unlocked
            ? `<button class="btn sm" data-act="unlock-project" style="flex:1">Débloquer le projet</button>`
            : `<button class="btn sm" data-act="open-share-hub" style="background:#25D366;color:#fff;border:none;display:inline-flex;align-items:center;gap:6px;flex:1;justify-content:center"><span>Partager</span></button>
               <button class="btn ghost sm ${state.askOpen ? "on" : ""}" data-act="toggle-ask" title="Ajuster un élément"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" style="margin-right:4px;vertical-align:-2px"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>Ajuster</button>`}
        </div>
        ${p.access && !p.access.unlocked ? "" : `
        <div class="project-actions-scroll">
          <button class="btn ghost sm" data-act="export-pdf" title="Télécharger ou imprimer la fiche PDF officielle">Fiche PDF</button>
          <button class="btn ghost sm" data-act="open-quote-modal" title="Établir un devis proforma ou un reçu MoMo officiel">Devis / Reçu</button>
          <button class="btn ghost sm" data-act="export-story-916" title="Générer un visuel Story format 9:16">Statut 9:16</button>
          <button class="btn ghost sm" data-act="duplicate-project" title="Dupliquer ce projet pour tester une variante">Dupliquer</button>
          <button class="btn ghost sm" data-act="delete-current-project" title="Supprimer ce projet définitivement" style="color:#A6555E;border-color:rgba(166,85,94,0.3)"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" style="margin-right:4px;vertical-align:-2px"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>Supprimer</button>
        </div>`}
      </div>
    </div>

    ${Cover(p)}

    ${state.askOpen ? `<div class="ask"><span style="font-size:13px;font-weight:600;color:var(--bois-fonce)">Ajuster :</span>
      <input id="ai-in" placeholder="Ex : donne plus à la réception, passe la palette en bordeaux...">
      <button class="mic-btn" data-act="voice-input" data-target="ai-in" title="Parler au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips" style="margin:-8px 0 18px">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}

    ${lockPanel(p)}

    <!-- ONGLETS DE NAVIGATION DIRECTEMENT VISIBLES ET ACCESSIBLES -->
    ${p.access && !p.access.unlocked ? "" : `<div class="tabs project-tabs-bar">${Z.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>`}

    <!-- PROGRESSION COMPACTE SANS ENCOMBREMENT -->
    ${p.access && !p.access.unlocked ? "" : nextStepPanel(p)}

    ${panelOf(p)}
  </main></div>`;
}
