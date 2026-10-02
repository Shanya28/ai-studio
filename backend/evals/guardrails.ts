import type { Project } from "../src/ai/orchestrator.js";
import { BEAUTY_CATALOG } from "../src/domain/beautyCatalogData.js";
import { BEAUTY_ADVICE } from "../src/domain/beautyAdviceData.js";
import { routineStepBounds } from "../src/domain/beautyTime.js";
import { numbersIn, inventedNumbers, stringsOf, studyMinutes } from "../src/domain/techPrep.js";
import { TEMPS_LABEL } from "../src/domain/ceremony.js";

/**
 * Contrairement à tests/, ces garde-fous jugent une vraie sortie de bout en bout (mode
 * maquette ou modèle réel selon l'environnement), pas des valeurs fabriquées à la main :
 * ils attrapent les cas où le pipeline entier produit quelque chose d'incohérent, même si
 * chaque brique passée isolément (schéma, calcul de domaine) est correcte.
 */
export interface GuardrailResult {
  name: string;
  pass: boolean;
  detail?: string;
}

const ok = (name: string, pass: boolean, detail?: string): GuardrailResult => ({ name, pass, detail });

export function budgetGuardrails(p: Project): GuardrailResult[] {
  const budget = p.modules.budget;
  if (!budget) return [ok("le module budget a été généré", false)];
  const out: GuardrailResult[] = [];
  const sum = budget.lines.reduce((s: number, l: any) => s + l.est, 0);
  out.push(ok("le total des lignes correspond exactement au budget", sum === budget.total, `${sum} FCFA pour un budget de ${budget.total} FCFA`));
  out.push(ok("au moins quatre catégories de dépense", budget.lines.length >= 4, `${budget.lines.length} catégories`));
  const contingence = budget.lines.find((l: any) => /impr[ée]vu|divers|marge/i.test(l.cat));
  if (contingence) {
    const max = Math.max(...budget.lines.map((l: any) => l.est));
    out.push(ok("le poste imprévu ne domine pas le budget", contingence.est < max, `${contingence.cat} : ${contingence.est} FCFA`));
  }
  return out;
}

/** Compare deux générations du même brief, à deux tailles d'invitées différentes :
    les quantités par invitée ne doivent jamais diminuer quand le nombre d'invitées augmente. */
export function quantityScalingGuardrail(small: Project, big: Project): GuardrailResult[] {
  const a = small.modules.shoppingList, b = big.modules.shoppingList;
  if (!a || !b) return [ok("les listes de courses sont comparables", false, "shoppingList absente sur au moins un des deux projets")];
  let regressed: string | undefined;
  a.forEach((group: any, gi: number) => {
    group.items.forEach((item: any, ii: number) => {
      const other = b[gi]?.items?.[ii];
      if (item.qty != null && other?.qty != null && other.qty < item.qty) {
        regressed = regressed ?? `${item.label} : ${item.qty} → ${other.qty} malgré plus d'invitées`;
      }
    });
  });
  return [ok("les quantités par invitée augmentent avec le nombre d'invitées", !regressed, regressed)];
}

/** Cérémonie : chaque temps choisi a son contenu, les enveloppes font le budget, le pagne est
    compté en pièces entières, les tâches tombent avant la cérémonie, et l'appel à cotisation
    ne fixe aucun montant à la famille (chacun donne selon ses moyens). */
export function ceremonyGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const m = p.modules, c = p.ceremony!;
  const plan: { label: string; envelope: number; timeline: unknown[] }[] = m.tempsPlan ?? [];
  const missing = c.temps.filter((t) => !plan.some((x) => x.label === TEMPS_LABEL[t.kind])).map((t) => TEMPS_LABEL[t.kind]);
  out.push(ok("chaque temps choisi a son enveloppe et son déroulé", !missing.length && plan.every((x) => x.timeline.length >= 3), missing.length ? `manque : ${missing.join(", ")}` : `${plan.length} temps`));
  if (p.budget != null) {
    const sum = plan.reduce((s, x) => s + x.envelope, 0);
    out.push(ok("les enveloppes des temps font exactement le budget", sum === p.budget, `${sum} FCFA pour ${p.budget} FCFA`));
  }
  const pg = m.pagnePlan;
  if (!pg) out.push(ok("le pagne commun a été généré", false));
  else {
    out.push(ok("le pagne est compté en pièces entières qui couvrent le métrage", Number.isInteger(pg.pieces) && pg.pieces * 6 >= pg.wearers * pg.yardsPerPerson, `${pg.pieces} pièces pour ${pg.wearers} personnes à ${pg.yardsPerPerson} yards`));
    out.push(ok("le prix par personne rembourse la famille", pg.perPerson * pg.wearers >= pg.cost, `${pg.perPerson} × ${pg.wearers} pour ${pg.cost} FCFA`));
  }
  const late = (m.rolesPlan?.byPerson ?? []).flatMap((g: any) => g.tasks).filter((t: any) => t.due && p.date && t.due > p.date);
  out.push(ok("aucune tâche de la famille après la cérémonie", !late.length, late[0]?.label));
  out.push(ok("au moins quatre rôles répartis", (m.roles?.roles?.length ?? 0) >= 4, `${m.roles?.roles?.length ?? 0} rôles`));
  const amounts = [...numbersIn(`${m.cotisations?.appel ?? ""}`)].filter((n) => Number(n.replace(",", ".")) >= 1000);
  out.push(ok("l'appel à cotisation ne fixe aucun montant", !!m.cotisations && !amounts.length, amounts.join(", ") || undefined));
  return out;
}

export function pagneScalingGuardrail(small: Project, big: Project): GuardrailResult[] {
  const a = small.modules.pagnePlan, b = big.modules.pagnePlan;
  if (!a || !b) return [ok("les pagnes sont comparables", false)];
  return [ok("plus d'invitées, au moins autant de pièces de pagne", b.pieces >= a.pieces, `${a.pieces} → ${b.pieces} pièces`)];
}

export function brandGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const names = p.modules.names?.names;
  if (names) out.push(ok("les trois noms proposés sont distincts", new Set(names.map((n: any) => n.name.toLowerCase())).size === names.length));
  const products = p.modules.products?.products;
  if (products) {
    out.push(ok("tous les prix sont positifs", products.every((x: any) => x.price > 0)));
    out.push(ok("les prix ne sont pas tous identiques", new Set(products.map((x: any) => x.price)).size > 1));
  }
  return out;
}

/** Mots porteurs de l'envie ("style soleil doré" -> soleil, doré) : les petits mots et les
    mots-outils sont ignorés, une comparaison sur préfixe de 5 lettres absorbe le pluriel et
    l'accord (dorés / dorée). */
const WISH_STOPWORDS = new Set(["style", "avec", "quelque", "chose", "pour", "dans", "genre", "comme", "nail", "art", "ongles", "ongle", "plutôt", "assez", "très", "trop", "peu", "beaucoup", "un", "une", "des", "les"]);
export function wishWords(wish: string): string[] {
  return wish.toLowerCase().split(/[^a-zà-ÿ]+/).filter((w) => w.length >= 4 && !WISH_STOPWORDS.has(w)).map((w) => w.slice(0, 5));
}

export function beautyGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const shopping = p.modules.shopping;
  if (shopping && p.budget) {
    out.push(ok("le total de la liste de produits reste un ordre de grandeur du budget annoncé", shopping.total <= p.budget * 3, `${shopping.total} FCFA pour un budget de ${p.budget} FCFA`));
    const catalogIds = new Set(BEAUTY_CATALOG.map((c) => c.id));
    const unknownItem = shopping.groups.flatMap((g: any) => g.items).find((i: any) => !catalogIds.has(i.id));
    out.push(ok("chaque produit affiché existe dans le catalogue curé", !unknownItem, unknownItem?.id));
  }
  if (p.tempsMatin) {
    const b = routineStepBounds(p.tempsMatin);
    const n = p.modules.routine?.matin?.length ?? 0;
    out.push(ok("la routine du matin respecte le temps annoncé", n >= b.min && n <= b.max, `${n} étapes pour ${p.tempsMatin} min (attendu ${b.min}-${b.max})`));
  }
  if (p.tempsSoir) {
    const b = routineStepBounds(p.tempsSoir);
    const n = p.modules.routine?.soir?.length ?? 0;
    out.push(ok("la routine du soir respecte le temps annoncé", n >= b.min && n <= b.max, `${n} étapes pour ${p.tempsSoir} min (attendu ${b.min}-${b.max})`));
  }

  // Chaque module n'est vérifié que s'il a réellement été demandé (voir Project.beautyFocus) :
  // un module absent parce que hors focus n'est pas une régression, seulement un module qui
  // a réellement échoué (jamais dans p.failed pour un module non demandé) doit compter.
  const hairCare = p.modules.hairCare;
  if (hairCare) out.push(ok("le module cheveux a du contenu", Boolean(hairCare.daily?.length && hairCare.weekly?.length && hairCare.washDay?.length)));
  const lipsCare = p.modules.lipsCare;
  if (lipsCare) out.push(ok("le module lèvres a du contenu", Boolean(lipsCare.daily?.length)));
  const oralCare = p.modules.oralCare;
  if (oralCare) out.push(ok("le module dents a du contenu", Boolean(oralCare.matin?.length && oralCare.soir?.length)));
  const bodyCare = p.modules.bodyCare;
  if (bodyCare) out.push(ok("le module corps a du contenu", Boolean(bodyCare.daily?.length)));
  const selfCare = p.modules.selfCare;
  if (selfCare) out.push(ok("le module bien-être a du contenu", Boolean(selfCare.rituals?.length)));
  const nails = (p.modules.looks?.nails ?? []) as { name: string; desc?: string }[];
  if (p.beautyFocus.includes("ongles")) out.push(ok("chaque concept d'ongles est décrit, pas seulement nommé", nails.length >= 3 && nails.every((n) => (n.desc ?? "").length >= 20)));
  if (p.onglesEnvie && nails[0]) {
    const first = `${nails[0].name} ${nails[0].desc ?? ""}`;
    const kept = wishWords(p.onglesEnvie).filter((w) => first.toLowerCase().includes(w));
    out.push(ok("le premier concept d'ongles reprend l'envie de l'utilisatrice", kept.length > 0, `envie « ${p.onglesEnvie} », premier concept « ${first.trim()} »`));
  }

  const advices = [
    ...((p.modules.routine?.matin ?? []) as any[]),
    ...((p.modules.routine?.soir ?? []) as any[]),
    ...((hairCare?.daily ?? []) as any[]),
    ...((hairCare?.weekly ?? []) as any[]),
    ...((hairCare?.washDay ?? []) as any[]),
    ...((lipsCare?.daily ?? []) as any[]),
    ...((lipsCare?.weekly ?? []) as any[]),
    ...((oralCare?.matin ?? []) as any[]),
    ...((oralCare?.soir ?? []) as any[]),
    ...((bodyCare?.daily ?? []) as any[]),
    ...((bodyCare?.weekly ?? []) as any[]),
    ...((selfCare?.rituals ?? []) as any[]),
  ].flatMap((s) => s.advices ?? []).concat(
    ((p.modules.getready?.groups ?? []) as any[]).flatMap((g) => g.advices ?? []),
  );
  const badSource = advices.find((a: any) => !a?.source?.url);
  out.push(ok("chaque conseil affiché a une source vérifiable", !badSource));
  const catalogAdviceIds = new Set(BEAUTY_ADVICE.map((a) => a.id));
  const unknownAdvice = advices.find((a: any) => !catalogAdviceIds.has(a?.id));
  out.push(ok("chaque conseil affiché existe dans la base curée", !unknownAdvice, unknownAdvice?.id));
  const realVideoUrls = new Set(BEAUTY_ADVICE.filter((a) => a.videoUrl).map((a) => a.videoUrl));
  const badVideo = advices.find((a: any) => a?.videoUrl && !realVideoUrls.has(a.videoUrl));
  out.push(ok("chaque lien vidéo affiché est une vraie vidéo de la base curée", !badVideo, badVideo?.videoUrl));
  return out;
}

/** Tech Studio : la règle d'honnêteté vérifiée sur la sortie finale (le schéma la vérifie
    déjà à chaque appel, ceci attrape un chemin qui la contournerait), et le planning qui doit
    tenir dans le temps qu'elle a annoncé. */
export function techGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const allowed = numbersIn([p.raw, p.title, p.techPoste ?? "", p.techEntreprise ?? ""].join(" "));
  const told = ["story", "pitch", "linkedin", "questions", "cv", "lettre"].flatMap((k) => stringsOf(p.modules[k]));
  const invented = inventedNumbers(told, allowed);
  out.push(ok("aucun chiffre sur elle qu'elle n'a pas écrit", invented.length === 0, invented.join(", ")));
  const plan = p.modules.revisionPlan;
  if (p.type === "entretien") {
    if (!plan) out.push(ok("le planning de révision a été calculé", false));
    else {
      const perDay = studyMinutes(p.techTemps);
      const over = plan.days.find((d: any) => d.tasks.reduce((s: number, t: any) => s + t.minutes, 0) > perDay);
      out.push(ok("chaque jour de révision tient dans le temps annoncé", !over, over ? `${over.date} dépasse ${perDay} min` : undefined));
      out.push(ok("la veille commence par une simulation", plan.days.at(-1)?.tasks[0]?.kind === "simulation"));
    }
    const kinds = new Set((p.modules.questions?.questions ?? []).map((q: any) => q.kind));
    out.push(ok("les questions couvrent technique, comportemental et parcours", kinds.size === 3, [...kinds].join(", ")));
  }
  if (p.type === "candidature") {
    out.push(ok("le CV et la lettre ont été générés", !!p.modules.cv && !!p.modules.lettre));
    out.push(ok("la lettre n'invente pas d'entreprise quand elle n'en a pas donné",
      !!p.techEntreprise || !/\bchez [A-Z]|au sein de [A-Z]/.test(stringsOf(p.modules.lettre).join(" ")),
    ));
  }
  if (p.type === "etude-de-cas" && p.modules.pitchTiming) {
    out.push(ok("le pitch dure deux minutes", p.modules.pitchTiming.totalSeconds === 120, `${p.modules.pitchTiming.totalSeconds} s`));
  }
  return out;
}

/** Contrôle de qualité des données curées elles-mêmes, indépendant d'une génération réelle :
    tourne une seule fois par lancement de npm run eval, pas par cas de test. */
export function beautyCatalogGuardrails(): GuardrailResult[] {
  const ids = new Set<string>();
  let dup = false, badPrice = false;
  for (const item of BEAUTY_CATALOG) {
    if (ids.has(item.id)) dup = true;
    ids.add(item.id);
    if (!(item.priceMinFcfa > 0 && item.priceMinFcfa <= item.priceMaxFcfa)) badPrice = true;
  }
  return [
    ok("aucun id dupliqué dans le catalogue Beauty", !dup),
    ok("chaque fourchette de prix Beauty est positive et cohérente", !badPrice),
    ok("le catalogue Beauty compte au moins 20 entrées", BEAUTY_CATALOG.length >= 20, `${BEAUTY_CATALOG.length} entrées`),
  ];
}

/** Signal faible, jamais bloquant : l'absence d'un mot-clé ne veut pas dire que le ton est
    raté (le français est trop varié pour ça), mais sa présence répétée est un bon indice. */
export function toneHints(text: string, hints: string[]): { found: string[]; missing: string[] } {
  const low = text.toLowerCase();
  return {
    found: hints.filter((h) => low.includes(h.toLowerCase())),
    missing: hints.filter((h) => !low.includes(h.toLowerCase())),
  };
}
