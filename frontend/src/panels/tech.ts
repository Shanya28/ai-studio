import type { Project } from "../types";
import { photo, photoPick, hasPhoto } from "../lib/photo";
import { state, esc } from "../state";
import { cardHead } from "../fx";

function chk(p: Project, k: string, l: string): string {
  return `<label class="check ${p.checked[k] ? "done" : ""}"><input type="checkbox" data-check="${esc(k)}" ${p.checked[k] ? "checked" : ""}><span>${esc(l)}</span></label>`;
}
function H(t: string, s: string): string {
  return `<div class="zone-h"><h2>${t}</h2><span>${s}</span></div>`;
}
const copyBtn = (id: string, toast = "Copié") =>
  `<button class="btn ghost sm" style="margin-top:12px" data-copy="${id}" data-copy-toast="${esc(toast)}">Copier</button>`;

/** « 1 h 30 », « 45 min » : les minutes viennent du planning calculé par le serveur. */
export function duration(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : `${m} min`;
}
const dayLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

const KIND_LABEL: Record<string, [string, string]> = {
  parcours: ["Ton parcours", "ce qu'on te demandera presque à coup sûr"],
  technique: ["Le métier", "le savoir-faire propre au poste"],
  comportementale: ["Comportementales", "raconte une situation réelle"],
};

function interview(p: Project): string {
  const z = state.tab, m = p.modules;
  if (z === "nego") return negotiationView(p);
  const skills = m.skills?.skills as { name: string; why: string }[] | undefined;
  const plan = m.revisionPlan as { days: { date: string; tasks: { kind: string; skill: string; minutes: number }[] }[]; minutesPerDay: number; interviewDate: string | null } | undefined;

  if (z === "questions") {
    const qs = (m.questions?.questions ?? []) as { kind: string; question: string; piste: string }[];
    return `
    <div class="card" style="margin-bottom:14px">${cardHead("Questions probables", "Les pistes partent de ton parcours. Quand une piste te demande de chercher un exemple, c'est qu'il manquait dans ce que tu as écrit : je n'en ai pas inventé.", ["tech-questions"])}
      <div style="margin-top:10px">
        <button class="btn ghost sm" data-act="copy-tech-questions">Copier toutes les questions</button>
      </div>
    </div>
    ${["parcours", "technique", "comportementale"].map(kind => {
      const list = qs.filter(q => q.kind === kind);
      if (!list.length) return "";
      const [title, sub] = KIND_LABEL[kind]!;
      return `${H(title, sub)}<div class="grid2">${list.map(q => `
        <div class="card"><h3 style="font-size:16.5px">${esc(q.question)}</h3>
          <p class="note" style="margin:10px 0 4px">Piste pour ta réponse</p><p style="font-size:14.5px;margin:0">${esc(q.piste)}</p></div>`).join("")}</div>`;
    }).join("")}`;
  }

  if (z === "exercices") {
    const items = (m.exercises?.items ?? []) as { title: string; statement: string; hint: string }[];
    return `
    ${H("Exercices", "vingt à quarante-cinq minutes chacun")}
    <div class="card" style="margin-bottom:14px">${cardHead("Pour t'entraîner", "Fais-les sans regarder l'indice d'abord.", ["tech-exercises"])}</div>
    <div class="grid2">${items.map(x => `
      <div class="card"><h3 style="font-size:16.5px">${esc(x.title)}</h3><p style="font-size:14.5px">${esc(x.statement)}</p>
        <details class="tech-hint"><summary>Voir l'indice</summary><p class="note" style="margin-top:8px">${esc(x.hint)}</p></details></div>`).join("")}</div>`;
  }

  if (z === "planning") {
    if (!plan) return `<p class="note">Le planning apparaît dès que les compétences sont générées.</p>`;
    const today = new Date().toISOString().slice(0, 10);
    const intro = plan.interviewDate
      ? `Jusqu'à la veille de ton entretien du ${new Date(`${plan.interviewDate}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`
      : "Pas de date d'entretien : une semaine pour tout couvrir une fois.";
    return `
    ${H("Planning de révision", `${plan.days.length} jours · ${duration(plan.minutesPerDay)} par jour`)}
    <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
      <button class="btn sm" data-act="share-tech-planning" style="background:#25D366;border-color:#25D366;color:#fff">Partager mon planning sur WhatsApp</button>
      <button class="btn ghost sm" data-act="copy-tech-planning">Copier le planning</button>
    </div>
    <p class="note" style="margin:-4px 0 14px">${intro} Les compétences les plus importantes passent en premier.</p>
    <div class="grid2">${plan.days.map(d => `
      <div class="card ${d.date === today ? "tech-today" : ""}"><h3 style="font-size:16px;text-transform:capitalize">${esc(dayLabel(d.date))}${d.date === today ? ` <small class="note">aujourd'hui</small>` : ""}</h3>
        ${d.tasks.map((t, i) => chk(p, `r:${d.date}:${i}`, `${t.skill} · ${duration(t.minutes)}`)).join("")}</div>`).join("")}</div>`;
  }

  if (z === "jourj") {
    const jourj = m.jourj?.groups as { group: string; items: string[] }[] | undefined;
    return `
    ${H("Le jour de l'entretien", "à cocher au fur et à mesure")}
    <div class="card">${cardHead("Checklist", "", ["tech-jourj"])}
      ${jourj ? jourj.map(g => `<div class="list-group"><h4>${esc(g.group)}</h4>${g.items.map((it, ix) => chk(p, `j:${g.group}:${ix}`, it)).join("")}</div>`).join("") : `<p class="note">Indisponible pour le moment.</p>`}</div>`;
  }

  // evaluation
  const minutesBySkill = new Map<string, number>();
  for (const d of plan?.days ?? []) for (const t of d.tasks) if (t.kind === "revision") minutesBySkill.set(t.skill, (minutesBySkill.get(t.skill) ?? 0) + t.minutes);
  const askBack = m.askBack?.questions as string[] | undefined;
  return `
    ${H("Ce qu'ils vont évaluer", p.techPoste ? esc(p.techPoste) : "pour ce poste")}
    <div class="tile" style="height:200px;margin-bottom:14px">${photo(p, "desk", `Espace de travail pour préparer l'entretien${p.techPoste ? ` de ${p.techPoste}` : ""}`)}<b>Ta préparation</b></div>
    <div class="card">${cardHead("Compétences", "De la plus importante à la moins importante.", ["tech-skills"])}
      ${skills ? skills.map(s => `<div class="kv"><span><b>${esc(s.name)}</b><br><small class="note">${esc(s.why)}</small></span>
        <b style="white-space:nowrap">${minutesBySkill.has(s.name) ? `${duration(minutesBySkill.get(s.name)!)} au planning` : ""}</b></div>`).join("") : `<p class="note">Indisponible pour le moment.</p>`}</div>
    ${H("Tes questions, à la fin", "montre que tu t'intéresses vraiment au poste")}
    <div class="card">${cardHead("À poser au recruteur", "", ["tech-askback"])}
      ${askBack ? `<div id="ask-back">${askBack.map(q => `<div class="kv"><span>${esc(q)}</span></div>`).join("")}</div>${copyBtn("ask-back")}` : `<p class="note">Indisponible pour le moment.</p>`}</div>`;
}

function caseStudy(p: Project): string {
  const z = state.tab, m = p.modules;

  if (z === "nego") return negotiationView(p);

  if (z === "oral") {
    const parts = (m.pitch?.parts ?? []) as { label: string; script: string }[];
    const timing = m.pitchTiming as { totalSeconds: number; parts: { seconds: number }[] } | undefined;
    const sec = (s: number) => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}` : `${s} s`;
    return `
    ${H("Version entretien", timing ? `${sec(timing.totalSeconds)} à l'oral` : "à l'oral")}

    <div class="card" style="margin-bottom:16px;border:1.5px solid var(--bois);background:linear-gradient(135deg, #fff, #FFFDFB)">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
          <h3 style="margin:0;font-size:16px;color:var(--bois-fonce)">Entraînement Oral au Pitch (2 minutes)</h3>
          <p class="note" style="margin:2px 0 0">Chronomètre calibré pour poser ta voix sans précipitation, avec signal sonore de fin.</p>
        </div>
        <div id="pitch-timer-display" style="font-size:26px;font-family:monospace;font-weight:700;color:var(--bois)">02:00</div>
      </div>
      <div style="width:100%;height:6px;background:var(--trait);border-radius:3px;margin:12px 0;overflow:hidden">
        <div id="pitch-timer-bar" style="width:100%;height:100%;background:var(--bois);transition:width 0.4s ease"></div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">
        <button class="btn sm" id="btn-pitch-start" data-act="pitch-timer-toggle">Démarrer l'oral</button>
        <button class="btn ghost sm" data-act="pitch-timer-reset">Réinitialiser (2 min)</button>
        <button class="mic-btn" data-act="voice-input" data-target="pitch-transcript" title="Activer la transcription vocale en direct" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      </div>
      <div style="margin-top:12px">
        <textarea id="pitch-transcript" rows="2" style="width:100%;font-size:13px;padding:8px;border-radius:8px;border:1px solid var(--trait);resize:vertical" placeholder="Texte transcrit en direct pendant que tu parles..."></textarea>
      </div>
    </div>

    <div class="card">${cardHead("« Parle-moi d'un projet dont tu es fière »", "Entraîne-toi à voix haute avec le minuteur : le temps de chaque partie est indiqué.", ["tech-pitch"])}
      <div class="timeline" id="pitch">${parts.map((x, i) => `<div class="tl"><b>${timing ? sec(timing.parts[i]?.seconds ?? 0) : ""}</b>
        <span><strong>${esc(x.label)}</strong><br>${esc(x.script)}</span></div>`).join("")}</div>
      ${parts.length ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="pitch" data-copy-toast="Pitch oral copié">Copier</button>
        <button class="btn sm" data-share-msg="pitch" style="background:#25D366;border-color:#25D366;color:#fff">Partager sur WhatsApp</button>
      </div>` : ""}</div>`;
  }

  if (z === "linkedin") {
    const li = m.linkedin as { post: string; hashtags: string[] } | undefined;
    return `
    ${H("LinkedIn", "prêt à publier")}
    <div class="card">${cardHead("Ton post", "Relis-le et mets-le à ta voix avant de publier.", ["tech-linkedin"])}
      ${li ? `<div class="msg" id="li-post" style="white-space:pre-line">${esc(li.post)}\n\n${esc(li.hashtags.join(" "))}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn ghost sm" data-copy="li-post" data-copy-toast="Copié pour LinkedIn">Copier pour LinkedIn</button>
        <button class="btn sm" data-share-msg="li-post" style="background:#25D366;border-color:#25D366;color:#fff">Partager sur WhatsApp</button>
      </div>` : `<p class="note">Indisponible pour le moment.</p>`}</div>
    ${hasPhoto(p, "mockup") ? `<div class="tile" style="height:240px;margin-top:14px">${photo(p, "mockup", `Ton projet ${m.story?.titre ?? ""} sur un écran`)}<b>Photo à joindre au post</b></div>` : ""}`;
  }

  // histoire
  const s = m.story as {
    titre: string; accroche: string; probleme: string; role: string;
    choix: { decision: string; pourquoi: string }[]; difficultes: { obstacle: string; solution: string }[];
    resultats: string[]; apprentissages: string[]; aCompleter: string[];
  } | undefined;
  if (!s) return `<p class="note">L'étude de cas n'a pas pu être générée : régénère-la.</p>`;
  return `
    <div class="tile" style="height:280px;margin-bottom:14px">${photo(p, "mockup", `Ton projet ${s.titre} sur un écran d'ordinateur`)}<b>${esc(s.titre)}</b></div>
    <div class="card" style="margin-bottom:14px"><h3 style="font-size:15px">Ta capture d'écran</h3>
      <p class="note">Posée telle quelle sur l'écran de la photo ci-dessus. Change-la, puis régénère la photo.</p>
      ${photoPick(p.techCapture, "project", "techCapture")}</div>
    <div class="card" id="case-study">${cardHead(esc(s.titre), esc(s.accroche), ["tech-story"])}
      <p class="note" style="margin:14px 0 4px">Le problème</p><p style="font-size:14.5px;margin:0">${esc(s.probleme)}</p>
      <p class="note" style="margin:14px 0 4px">Ce que j'ai fait</p><p style="font-size:14.5px;margin:0">${esc(s.role)}</p>
      <p class="note" style="margin:14px 0 4px">Mes choix</p>${s.choix.map(c => `<div class="kv"><span>${esc(c.decision)}</span><b style="max-width:62%;text-align:right;font-weight:400">${esc(c.pourquoi)}</b></div>`).join("")}
      <p class="note" style="margin:14px 0 4px">Les difficultés</p>${s.difficultes.map(d => `<div class="kv"><span>${esc(d.obstacle)}</span><b style="max-width:62%;text-align:right;font-weight:400">${esc(d.solution)}</b></div>`).join("")}
      <p class="note" style="margin:14px 0 4px">Les résultats</p>
      ${s.resultats.length ? s.resultats.map(r => `<div class="kv"><span>${esc(r)}</span></div>`).join("") : `<p style="font-size:14.5px;margin:0">Aucun résultat dans ce que tu as écrit, donc je n'en ai pas inventé.</p>`}
      <p class="note" style="margin:14px 0 4px">Ce que j'en retiens</p>${s.apprentissages.map(a => `<div class="kv"><span>${esc(a)}</span></div>`).join("")}</div>
    ${copyBtn("case-study", "Étude de cas copiée")}
    ${s.aCompleter.length ? `${H("Pour la rendre plus forte", "ce qui manque, à toi de l'ajouter si c'est vrai")}
    <div class="card">${s.aCompleter.map((a, i) => chk(p, `c:${i}`, a)).join("")}</div>` : ""}`;
}

/* ---------- Candidature : CV et lettre ---------- */

/** Coordonnées du CV : le modèle n'en écrit jamais (rien d'inventé sur elle), elle les tape
    une fois. Gardées dans ce navigateur seulement, par commodité : l'appli marche sans. */
export const CV_CONTACT_FIELDS = [["nom", "Nom complet"], ["tel", "Téléphone"], ["email", "Email"], ["ville", "Ville"]] as const;
export type CvContact = Record<(typeof CV_CONTACT_FIELDS)[number][0], string>;
const CV_CONTACT_KEY = "cv-contact";
export function cvContact(): CvContact {
  let saved: Partial<CvContact> = {};
  try { saved = JSON.parse(localStorage.getItem(CV_CONTACT_KEY) || "{}"); } catch { /* stockage indisponible */ }
  return { nom: saved.nom ?? state.user?.name ?? "", tel: saved.tel ?? "", email: saved.email ?? state.user?.email ?? "", ville: saved.ville ?? "Cotonou" };
}
export function saveCvContact(c: CvContact): void {
  try { localStorage.setItem(CV_CONTACT_KEY, JSON.stringify(c)); } catch { /* stockage indisponible */ }
}
/** Une valeur de contact, réécrite en place quand elle la tape (events.ts, data-cv-contact). */
const show = (k: keyof CvContact, v: string, ph: string) => `<span data-cv-show="${k}" data-ph="${esc(ph)}" class="${v ? "" : "is-ph"}">${esc(v || ph)}</span>`;

const printBtn = (id: string, label: string) =>
  `<button class="btn sm" data-print="${id}">${label}</button>`;

function contactCard(c: CvContact): string {
  return `<div class="card" style="margin-bottom:14px"><h3 style="font-size:15px">Tes coordonnées</h3>
    <p class="note">Je ne les écris jamais à ta place. Elles restent sur ce téléphone ou cet ordinateur, et apparaissent sur le CV, la lettre et le PDF.</p>
    <div class="row2" style="margin-top:10px">${CV_CONTACT_FIELDS.map(([k, l]) => `
      <div><label for="cvc-${k}">${l}</label><input class="inp" id="cvc-${k}" data-cv-contact="${k}" value="${esc(c[k])}"></div>`).join("")}</div></div>`;
}

type Cv = {
  titre: string; profil: string;
  experiences: { poste: string; structure: string; periode: string; missions: string[] }[];
  formations: { diplome: string; etablissement: string; periode: string }[];
  competences: string[]; langues: { langue: string; niveau: string }[]; extras: string[]; aCompleter: string[];
};
type Lettre = { objet: string; salutation: string; paragraphes: string[]; formule: string; aCompleter: string[] };

function cvDoc(cv: Cv, c: CvContact): string {
  const sec = (title: string, body: string) => body ? `<section><h4 class="word-sec-title">${title}</h4>${body}</section>` : "";
  return `<article class="doc-page cv-doc word-style" id="cv-doc">
    <header class="word-cv-header">
      <h2 class="word-name">${show("nom", c.nom, "Prénom NOM")}</h2>
      <div class="word-job-title">${esc(cv.titre)}</div>
      <div class="word-contact-bar">
        <span>Tél : ${show("tel", c.tel, "+229 XX XX XX XX")}</span>
        <span class="sep">•</span>
        <span>Email : ${show("email", c.email, "email@domaine.com")}</span>
        <span class="sep">•</span>
        <span>Ville : ${show("ville", c.ville, "Cotonou")}, Bénin</span>
      </div>
    </header>
    ${sec("Profil Professionnel", `<p class="word-p">${esc(cv.profil)}</p>`)}
    ${sec("Expériences Professionnelles", cv.experiences.map(x => `
      <div class="doc-item">
        <div class="doc-row"><span class="doc-poste">${esc(x.poste)}</span><span class="doc-date">${esc(x.periode)}</span></div>
        ${x.structure ? `<div class="doc-structure">${esc(x.structure)}</div>` : ""}
        <ul class="word-missions">${x.missions.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
      </div>`).join(""))}
    ${sec("Formation & Diplômes", cv.formations.map(f => `
      <div class="doc-item">
        <div class="doc-row"><span class="doc-diplome">${esc(f.diplome)}</span><span class="doc-date">${esc(f.periode)}</span></div>
        ${f.etablissement ? `<div class="doc-structure">${esc(f.etablissement)}</div>` : ""}
      </div>`).join(""))}
    ${sec("Compétences Clés", `<div class="word-skills-grid">${cv.competences.map(k => `<span class="word-skill-pill">${esc(k)}</span>`).join("")}</div>`)}
    ${sec("Langues", cv.langues.length ? `<p class="word-p">${cv.langues.map(l => `<strong>${esc(l.langue)}</strong>${l.niveau ? ` (${esc(l.niveau.toLowerCase())})` : ""}`).join(" &nbsp;•&nbsp; ")}</p>` : "")}
    ${sec("Centres d'Intérêt & Activités", cv.extras.length ? `<ul class="word-missions">${cv.extras.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "")}
  </article>`;
}

function lettreDoc(l: Lettre, c: CvContact, p: Project): string {
  const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  return `<article class="doc-page lettre-doc benin-style" id="lettre-doc">
    <div class="lettre-top-grid">
      <div class="lettre-from">
        <div class="lettre-sender-name"><b>${show("nom", c.nom, "Prénom NOM")}</b></div>
        <div class="lettre-sender-line">${esc(p.techPoste || "Candidate")}</div>
        <div class="lettre-sender-line">Tél : ${show("tel", c.tel, "+229 XX XX XX XX")}</div>
        <div class="lettre-sender-line">Email : ${show("email", c.email, "email@domaine.com")}</div>
        <div class="lettre-sender-line">${show("ville", c.ville, "Cotonou")}, Bénin</div>
      </div>
      <div class="lettre-to">
        <div class="lettre-dest-titre"><b>À l'attention de la Direction des Ressources Humaines</b></div>
        <div class="lettre-dest-company">${p.techEntreprise ? `<b>${esc(p.techEntreprise)}</b>` : "Entreprise / Direction"}</div>
        <div class="lettre-dest-city">Cotonou - BÉNIN</div>
      </div>
    </div>

    <div class="lettre-date">
      ${show("ville", c.ville, "Cotonou")}, le ${today}
    </div>

    <div class="lettre-objet">
      <u><b>Objet : ${esc(l.objet.startsWith("Candidature") ? l.objet : `Candidature au poste de ${l.objet}`)}</b></u>
      <div class="lettre-ref"><small style="font-weight:normal;color:var(--gris)">Réf : Candidature spontanée / Offre de recrutement</small></div>
    </div>

    <div class="lettre-salutation">
      ${esc(l.salutation || "Monsieur le Directeur,")}
    </div>

    <div class="lettre-body">
      ${l.paragraphes.map(x => `<p class="lettre-p">${esc(x)}</p>`).join("")}
    </div>

    <p class="lettre-formule">${esc(l.formule)}</p>

    <div class="lettre-sign-block">
      <div class="lettre-sign-title">La postulante,</div>
      <div class="lettre-sign-name">${show("nom", c.nom, "Prénom NOM")}</div>
    </div>

    <div class="lettre-pj">
      <b>P.J. :</b> Curriculum Vitae (CV)
    </div>
  </article>`;
}

function toComplete(p: Project, prefix: string, items: string[]): string {
  return items.length ? `${H("Pour le rendre plus fort", "ce qui manque, à toi de l'ajouter si c'est vrai")}
    <div class="card">${items.map((a, i) => chk(p, `${prefix}:${i}`, a)).join("")}</div>` : "";
}

function negotiationView(p: Project): string {
  return `
    ${H("Négociation Salariale", "Modèles de phrases et stratégies pour valoriser tes compétences sans paraître hésitante")}
    
    <div class="card" style="margin-bottom:16px;background:linear-gradient(135deg, #fff, #FBFBF9);border-color:var(--champagne)">
      <h3 style="margin:0 0 6px;color:var(--bois-fonce)">Les 3 règles d'or de la négociation</h3>
      <ul style="font-size:14px;line-height:1.6;margin:0;padding-left:18px">
        <li><b>Ne donne jamais un chiffre isolé en premier :</b> Parle toujours d'une fourchette (ex : 350 000 à 450 000 FCFA net) et lie-la à la valeur concrète que tu apportes.</li>
        <li><b>Ne négocie jamais par le besoin personnel :</b> Évite « j'ai des charges ou mon loyer a augmenté ». Dis plutôt « au vu de mon autonomie immédiate et de la complexité des missions ».</li>
        <li><b>Considère l'ensemble du package :</b> Si le salaire fixe est bloqué par la grille, négocie les avantages (forfait transport/internet, jours de télétravail, formations).</li>
      </ul>
    </div>

    <div class="grid2">
      <div class="card">
        <span class="pill" style="font-size:11px">Situation 1</span>
        <h4 style="margin:8px 0 4px;font-size:15px">Quand le recruteur demande tes prétentions trop tôt</h4>
        <p class="note" style="margin-bottom:10px">Lors du premier contact ou avant que les missions ne soient détaillées.</p>
        <div class="msg" id="nego-phrase-1" style="font-size:13.5px;line-height:1.5;background:#FAF8F7;padding:12px;border-radius:8px;border-left:3px solid var(--bois)">
          « Avant de donner un chiffre précis, j'aimerais mieux comprendre les responsabilités exactes et les objectifs prioritaires liés au poste. Pour un rôle de ce niveau, je recherche une rémunération alignée avec le marché et la valeur apportée. Quelle est la fourchette budgétée de votre côté ? »
        </div>
        <button class="btn ghost sm" style="margin-top:10px" data-copy="nego-phrase-1" data-copy-toast="Formule copiée">Copier la formule</button>
      </div>

      <div class="card">
        <span class="pill" style="font-size:11px">Situation 2</span>
        <h4 style="margin:8px 0 4px;font-size:15px">Quand tu dois annoncer ta fourchette</h4>
        <p class="note" style="margin-bottom:10px">Après avoir démontré ton adéquation et tes compétences lors de l'entretien.</p>
        <div class="msg" id="nego-phrase-2" style="font-size:13.5px;line-height:1.5;background:#FAF8F7;padding:12px;border-radius:8px;border-left:3px solid var(--bois)">
          « Au vu des responsabilités évoquées et de ma capacité à être opérationnelle sans temps d'adaptation, mes attentes se situent dans une fourchette compétitive, selon les avantages et les perspectives d'évolution associés à la fonction. »
        </div>
        <button class="btn ghost sm" style="margin-top:10px" data-copy="nego-phrase-2" data-copy-toast="Formule copiée">Copier la formule</button>
      </div>

      <div class="card">
        <span class="pill" style="font-size:11px">Situation 3</span>
        <h4 style="margin:8px 0 4px;font-size:15px">Quand la proposition reçue est inférieure à tes attentes</h4>
        <p class="note" style="margin-bottom:10px">Répondre positivement tout en défendant ta valeur avec fermeté et élégance.</p>
        <div class="msg" id="nego-phrase-3" style="font-size:13.5px;line-height:1.5;background:#FAF8F7;padding:12px;border-radius:8px;border-left:3px solid var(--bois)">
          « Je vous remercie chaleureusement pour cette offre. Je suis très motivée à l'idée de collaborer avec vous. Cependant, votre proposition est légèrement en-deçà de ce que j'envisageais pour ce périmètre. Pouvons-nous nous accorder sur un réajustement, ou prévoir une clause de réévaluation à l'issue de la période d'essai ? »
        </div>
        <button class="btn ghost sm" style="margin-top:10px" data-copy="nego-phrase-3" data-copy-toast="Formule copiée">Copier la formule</button>
      </div>

      <div class="card">
        <span class="pill" style="font-size:11px">Situation 4</span>
        <h4 style="margin:8px 0 4px;font-size:15px">Quand le salaire fixe est non négociable</h4>
        <p class="note" style="margin-bottom:10px">Négocier les conditions de travail pour améliorer ta qualité de vie et tes coûts réels.</p>
        <div class="msg" id="nego-phrase-4" style="font-size:13.5px;line-height:1.5;background:#FAF8F7;padding:12px;border-radius:8px;border-left:3px solid var(--bois)">
          « Je comprends les contraintes budgétaires actuelles sur le fixe. Serait-il envisageable d'équilibrer cela par la prise en charge de mon forfait connexion internet et transport, ainsi que deux jours de télétravail par semaine ? »
        </div>
        <button class="btn ghost sm" style="margin-top:10px" data-copy="nego-phrase-4" data-copy-toast="Formule copiée">Copier la formule</button>
      </div>
    </div>
  `;
}

function application(p: Project): string {
  const m = p.modules, c = cvContact();
  if (state.tab === "nego") return negotiationView(p);
  if (state.tab === "lettre") {
    const l = m.lettre as Lettre | undefined;
    if (!l) return `<p class="note">La lettre n'a pas pu être générée : régénère-la.</p>`;
    return `
    ${H("Lettre de motivation", p.techPoste ? esc(p.techPoste) : "prête à envoyer")}
    ${contactCard(c)}
    <div class="card" style="margin-bottom:14px">${cardHead("Ta lettre (Format Bénin)", "Mise en page selon les normes administratives et professionnelles au Bénin.", ["tech-lettre"])}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${printBtn("lettre-doc", "Télécharger en PDF")}
        <button class="btn sm" data-export-word="lettre-doc" data-word-filename="Lettre_Motivation_${esc(c.nom || 'Candidat')}" style="background:#2B579A;border-color:#2B579A;color:#fff">Télécharger pour Word (.doc)</button>
        <button class="btn ghost sm" data-copy="lettre-doc" data-copy-toast="Lettre copiée, colle-la dans ton email">Copier le texte</button>
        <button class="btn sm" data-share-msg="lettre-doc" style="background:#25D366;border-color:#25D366;color:#fff">Partager pour relecture (WhatsApp)</button></div></div>
    ${lettreDoc(l, c, p)}
    ${toComplete(p, "l", l.aCompleter)}`;
  }
  const cv = m.cv as Cv | undefined;
  if (!cv) return `<p class="note">Le CV n'a pas pu être généré : régénère-le.</p>`;
  return `
    ${H("Ton CV", p.techPoste ? esc(p.techPoste) : "prêt à envoyer")}
    <div class="tile" style="height:180px;margin-bottom:14px">${photo(p, "desk", `Espace de travail pour préparer ta candidature${p.techPoste ? ` de ${p.techPoste}` : ""}`)}<b>Ta candidature</b></div>
    ${contactCard(c)}
    <div class="card" style="margin-bottom:14px">${cardHead("Ton CV (Format Word)", "Mise en page A4 professionnelle conforme aux modèles Microsoft Word.", ["tech-cv"])}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${printBtn("cv-doc", "Télécharger en PDF")}
        <button class="btn sm" data-export-word="cv-doc" data-word-filename="CV_${esc(c.nom || 'Candidat')}" style="background:#2B579A;border-color:#2B579A;color:#fff">Télécharger pour Word (.doc)</button>
        <button class="btn ghost sm" data-copy="cv-doc" data-copy-toast="CV copié">Copier le texte</button>
        <button class="btn sm" data-share-msg="cv-doc" style="background:#25D366;border-color:#25D366;color:#fff">Partager pour relecture (WhatsApp)</button></div></div>
    ${cvDoc(cv, c)}
    ${toComplete(p, "cv", cv.aCompleter)}`;
}

export function PanelTech(p: Project): string {
  return p.type === "candidature" ? application(p) : p.type === "etude-de-cas" ? caseStudy(p) : interview(p);
}
