import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildRevisionPlan, buildPitchTiming, planDays, largestRemainder, numbersIn, inventedNumbers, stringsOf,
  parseTechType, parseStudyTime, parseShortText, REHEARSAL_MINUTES, MAX_PLAN_DAYS, DEFAULT_PLAN_DAYS,
} from "../src/domain/techPrep.js";
import { buildCaseStorySchema, buildTechQuestionsSchema, buildCvSchema } from "../src/ai/schemas.js";
import { toJsonSchema } from "../src/ai/client.js";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import type { Server } from "node:http";

/* ---------- Domaine : le modèle donne des parts, le serveur compte ---------- */

test("largestRemainder : somme exacte, même avec des poids qui ne tombent pas juste", () => {
  assert.deepEqual(largestRemainder([1, 1, 1], 10).reduce((s, n) => s + n, 0), 10);
  assert.deepEqual(largestRemainder([0.5, 0.3, 0.2], 24), [12, 7, 5]);
  assert.deepEqual(largestRemainder([0, 0], 4), [2, 2]);
});

test("planDays : jusqu'à la veille de l'entretien, plafonné, une semaine sans date", () => {
  assert.deepEqual(planDays("2026-10-01", "2026-10-04"), ["2026-10-01", "2026-10-02", "2026-10-03"]);
  const far = planDays("2026-10-01", "2026-12-01");
  assert.equal(far.length, MAX_PLAN_DAYS);
  assert.equal(far.at(-1), "2026-11-30");
  assert.equal(planDays("2026-10-01", null).length, DEFAULT_PLAN_DAYS);
  assert.equal(planDays("2026-10-01", "2026-09-20").length, DEFAULT_PLAN_DAYS, "une date passée ne donne pas un plan vide");
  assert.equal(planDays("2026-10-01", "pas une date").length, DEFAULT_PLAN_DAYS);
});

test("buildRevisionPlan : chaque jour tient dans le temps annoncé, la veille commence par une simulation", () => {
  const skills = [{ name: "SQL", weight: 0.5 }, { name: "Stats", weight: 0.3 }, { name: "Dataviz", weight: 0.2 }];
  const plan = buildRevisionPlan(skills, { today: "2026-10-01", interviewDate: "2026-10-05", minutesPerDay: 60 });
  assert.equal(plan.days.length, 4);
  for (const d of plan.days) assert.equal(d.tasks.reduce((s, t) => s + t.minutes, 0), 60, `jour ${d.date}`);
  const last = plan.days.at(-1)!;
  assert.equal(last.tasks[0]!.kind, "simulation");
  assert.equal(last.tasks[0]!.minutes, REHEARSAL_MINUTES);
  // La compétence la plus lourde passe en premier et reçoit le plus de temps.
  assert.equal(plan.days[0]!.tasks[0]!.skill, "SQL");
  const minutesOf = (name: string) => plan.days.flatMap((d) => d.tasks).filter((t) => t.skill === name).reduce((s, t) => s + t.minutes, 0);
  assert.ok(minutesOf("SQL") > minutesOf("Stats") && minutesOf("Stats") > minutesOf("Dataviz"));
  assert.equal(plan.totalMinutes, 240);
});

test("buildPitchTiming : deux minutes exactement, par tranches de cinq secondes", () => {
  const t = buildPitchTiming([{ label: "Contexte", share: 0.2 }, { label: "Action", share: 0.5 }, { label: "Résultat", share: 0.3 }]);
  assert.equal(t.totalSeconds, 120);
  assert.deepEqual(t.parts.map((p) => p.seconds), [25, 60, 35]);
  assert.ok(t.parts.every((p) => p.seconds % 5 === 0));
});

test("entrées du wizard normalisées avant d'atteindre un prompt", () => {
  assert.equal(parseTechType("etude-de-cas"), "etude-de-cas");
  assert.equal(parseTechType("présenter mon projet"), "etude-de-cas");
  assert.equal(parseTechType("n'importe quoi"), "entretien");
  assert.equal(parseTechType("candidature"), "candidature");
  assert.equal(parseTechType("faire mon CV"), "candidature");
  assert.equal(parseTechType("une lettre de motivation pour un projet"), "candidature", "CV et lettre passent avant « projet »");
  assert.equal(parseStudyTime("2h"), "2h");
  assert.equal(parseStudyTime("10h"), null);
  assert.equal(parseShortText("  Développeuse\nfront-end  "), "Développeuse front-end");
  assert.equal(parseShortText("x"), null);
  assert.equal(parseShortText(42), null);
});

/* ---------- Honnêteté : un chiffre qu'elle n'a pas écrit ne passe pas ---------- */

test("numbersIn / inventedNumbers : ses chiffres passent, les inventés non, les noms de technos ne comptent pas", () => {
  const allowed = numbersIn("Mon appli a eu 1 500 visites et 200 utilisatrices, note 4,5 sur l'App Store");
  assert.ok(allowed.has("1500") && allowed.has("200") && allowed.has("4,5"));
  assert.deepEqual(inventedNumbers(["Elle a eu 1500 visites et 200 utilisatrices."], allowed), []);
  assert.deepEqual(inventedNumbers(["Les ventes ont augmenté de 40 % pour 350 clientes."], allowed), ["40", "350"]);
  // HTML5, ES6, HTTP/2 : des noms, pas des résultats. Sous 10 : trop de faux positifs.
  assert.deepEqual(inventedNumbers(["J'ai utilisé HTML5, ES6 et HTTP/2 en 3 étapes avec Python 3."], allowed), []);
});

test("stringsOf : seules les chaînes comptent, pas les parts numériques", () => {
  assert.deepEqual(stringsOf({ a: "x", b: [{ c: "y", share: 0.35 }], n: 12 }), ["x", "y"]);
});

test("le schéma d'étude de cas refuse un résultat inventé et dit lequel retirer", () => {
  const schema = buildCaseStorySchema(numbersIn("Une appli de tontine pour 30 membres de mon association"));
  const story = {
    titre: "Tontine en ligne", accroche: "Une appli pour gérer notre tontine.",
    probleme: "Les comptes de la tontine se faisaient sur papier et se perdaient.",
    role: "J'ai conçu et développé l'application seule, de la maquette au déploiement.",
    choix: [{ decision: "React", pourquoi: "Je le maîtrise." }, { decision: "Firebase", pourquoi: "Rapide à mettre en place." }],
    difficultes: [{ obstacle: "La synchronisation", solution: "Des transactions." }],
    resultats: ["Utilisée par les 30 membres de mon association"],
    apprentissages: ["Montrer tôt"], aCompleter: [],
  };
  assert.equal(schema.safeParse(story).success, true);
  const lie = schema.safeParse({ ...story, resultats: ["Utilisée par 500 personnes, 95 % de satisfaction"] });
  assert.equal(lie.success, false);
  assert.match(lie.error!.issues[0]!.message, /500, 95/);
});

test("le schéma de CV refuse une année ou une durée qu'elle n'a pas écrite", () => {
  const schema = buildCvSchema(numbersIn("BTS en gestion obtenu en 2022, stage à la SBEE, caissière à Erevan pendant 18 mois"));
  const cv = {
    titre: "Assistante de gestion", profil: "Titulaire d'un BTS en gestion, je cherche un premier poste d'assistante de gestion.",
    experiences: [{ poste: "Caissière", structure: "Erevan", periode: "18 mois", missions: ["Tenir la caisse et accueillir les clients"] }],
    formations: [{ diplome: "BTS en gestion", etablissement: "", periode: "2022" }],
    competences: ["Caisse", "Accueil"], langues: [], extras: [], aCompleter: ["Les dates du stage à la SBEE"],
  };
  assert.equal(schema.safeParse(cv).success, true);
  const lie = schema.safeParse({ ...cv, formations: [{ diplome: "BTS en gestion", etablissement: "", periode: "2020 - 2022" }] });
  assert.equal(lie.success, false, "2020 n'est pas dans son texte");
  assert.match(lie.error!.issues[0]!.message, /2020/);
});

test("le schéma de questions reste un JSON Schema complet malgré la vérification des chiffres", () => {
  const js = toJsonSchema(buildTechQuestionsSchema(new Set()));
  assert.equal(js.type, "object");
  assert.ok(js.properties.questions.items.properties.piste);
});

/* ---------- De bout en bout, en mode maquette ---------- */

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};
const signup = signupWith(call);

test("Tech Studio : entretien et étude de cas, gratuits, calculés par le serveur", async (t) => {
  await new Promise<void>((r) => { server = createApp().listen(0, r); });
  t.after(() => new Promise<void>((r) => { server.close(() => r()); }));

  const reg = await signup({ email: "tech@example.com", password: "motdepasse1", name: "Aïcha" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const interview = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({
      text: "Licence en informatique, deux projets React dont un site pour une association de 40 membres",
      overrides: { studio: "tech", type: "entretien", techPoste: "Développeuse front-end", techEntreprise: "Une startup de Cotonou", techTemps: "2h", date: "2099-01-10" },
    }),
  });
  assert.equal(interview.status, 201);
  const p = interview.body;
  assert.equal(p.studio, "tech");
  assert.equal(p.access.unlocked, true);
  for (const m of ["skills", "questions", "exercises", "askBack", "jourj"]) assert.ok(p.modules[m], `module ${m}`);
  assert.equal(p.modules.story, undefined, "l'entrée entretien ne génère pas d'étude de cas");
  const plan = p.modules.revisionPlan;
  assert.equal(plan.days.length, 14, "entretien lointain : plan plafonné");
  assert.ok(plan.days.every((d: any) => d.tasks.reduce((s: number, x: any) => s + x.minutes, 0) === 120));
  assert.equal(plan.days.at(-1).date, "2099-01-09");
  assert.ok(p.checkTotal > 0);
  assert.ok("desk" in p.modules.images, "photo prévue (null sans clé Gemini)");

  const caseStudy = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "Mon projet : une appli de tontine utilisée par 30 membres de mon association", overrides: { studio: "tech", type: "etude-de-cas", techCapture: "data:image/png;base64,pasuneimage" } }),
  });
  assert.equal(caseStudy.status, 201);
  const c = caseStudy.body;
  assert.equal(c.type, "etude-de-cas");
  assert.equal(c.techCapture, null, "une capture invalide est ignorée à la création");
  for (const m of ["story", "pitch", "linkedin"]) assert.ok(c.modules[m], `module ${m}`);
  assert.equal(c.modules.pitchTiming.totalSeconds, 120);
  assert.equal(c.access.unlocked, true, "deuxième projet Tech : toujours gratuit");

  const bad = await call(`/projects/${c.id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ techCapture: "data:image/png;base64,pasuneimage" }) });
  assert.equal(bad.status, 400);

  const regen = await call(`/projects/${c.id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "pitch" }) });
  assert.equal(regen.status, 200);
  assert.equal(regen.body.modules.pitchTiming.totalSeconds, 120);

  // Candidature, hors tech : CV et lettre seulement, gratuits, cases « à compléter » cochables.
  const cand = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "BTS en gestion, stage de 3 mois à la SBEE, caissière dans un supermarché", overrides: { studio: "tech", type: "candidature", techPoste: "Assistante comptable" } }),
  });
  assert.equal(cand.status, 201);
  const k = cand.body;
  assert.equal(k.type, "candidature");
  assert.ok(k.modules.cv && k.modules.lettre, "CV et lettre générés");
  assert.equal(k.modules.skills, undefined, "la candidature ne génère pas de préparation d'entretien");
  assert.equal(k.checkTotal, k.modules.cv.aCompleter.length + k.modules.lettre.aCompleter.length);
  assert.ok("desk" in k.modules.images);
  assert.equal(k.access.unlocked, true);

  const regenLettre = await call(`/projects/${k.id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "lettre" }) });
  assert.equal(regenLettre.status, 200);
  assert.ok(regenLettre.body.modules.lettre.paragraphes.length >= 3);
});
