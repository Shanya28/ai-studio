import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseCeremony, parseTemps, buildTemps, buildPagne, cotisationTotals, buildRoles, parseCotisations,
  parseAssignees, parsePagneOverrides, shiftDays, UNASSIGNED, YARDS_PER_PIECE,
} from "../src/domain/ceremony.js";
import { projectAccess } from "../src/domain/billing.js";
import { buildTempsSchema, RolesSchema } from "../src/ai/schemas.js";
import { toJsonSchema } from "../src/ai/client.js";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import type { Server } from "node:http";

/* ---------- Domaine : le modèle donne des parts, le serveur compte ---------- */

test("parseCeremony : mariage, dot, baptême, mais jamais un anniversaire de mariage ni un EVJF", () => {
  assert.equal(parseCeremony("mariage"), "mariage");
  assert.equal(parseCeremony("Mariage civil et religieux"), "mariage");
  assert.equal(parseCeremony("la dot de ma sœur"), "dot");
  assert.equal(parseCeremony("baptême de mon fils"), "bapteme");
  assert.equal(parseCeremony("anniversaire de mariage"), null);
  assert.equal(parseCeremony("EVJF avant le mariage"), null);
  assert.equal(parseCeremony("bridal shower"), null);
  assert.equal(parseCeremony("anniversaire"), null);
  assert.equal(parseCeremony(42), null);
});

test("parseTemps : ids connus seulement, sans doublon, dans l'ordre du déroulé, défauts si vide", () => {
  assert.deepEqual(parseTemps(["reception", "dot", "dot", "piscine"], "mariage").map((t) => t.kind), ["dot", "reception"]);
  assert.deepEqual(parseTemps([], "mariage").map((t) => t.kind), ["dot", "mairie", "eglise", "reception"]);
  assert.deepEqual(parseTemps(undefined, "bapteme").map((t) => t.kind), ["eglise", "reception"]);
  const withDate = parseTemps([{ kind: "dot", date: "2026-11-02", time: "09:30" }, { kind: "reception", date: "demain", time: "25:00" }], "dot");
  assert.deepEqual(withDate, [{ kind: "dot", date: "2026-11-02", time: "09:30" }, { kind: "reception", date: null, time: null }]);
});

const GEN = [
  { kind: "dot", share: 0.3, why: "présents", lines: [{ cat: "Présents", share: 0.6, why: "" }, { cat: "Boissons", share: 0.4, why: "" }], steps: [{ offsetMin: 60, label: "Remise" }, { offsetMin: 0, label: "Arrivée" }, { offsetMin: 120, label: "Repas" }] },
  { kind: "reception", share: 0.5, why: "repas", lines: [{ cat: "Traiteur", share: 0.7, why: "" }, { cat: "Salle", share: 0.3, why: "" }], steps: [{ offsetMin: 0, label: "Accueil" }, { offsetMin: 90, label: "Repas" }, { offsetMin: 240, label: "Bal" }] },
];

test("buildTemps : enveloppes et postes à somme exacte, horaires tirés des décalages", () => {
  const chosen = [{ kind: "dot" as const, date: "2026-11-01", time: null }, { kind: "reception" as const, date: null, time: "18:30" }];
  const plan = buildTemps(GEN, chosen, { budget: 1_000_000, date: "2026-11-14" });
  assert.equal(plan.reduce((s, t) => s + t.envelope, 0), 1_000_000, "les enveloppes font le budget exact");
  for (const t of plan) assert.equal(t.lines.reduce((s, l) => s + l.est, 0), t.envelope, `postes de ${t.label}`);
  assert.equal(plan[0]!.envelope, 375_000, "0,3 / 0,8 du budget, arrondi au 500");
  assert.deepEqual(plan[0]!.timeline.map((x) => x.time), ["10:00", "11:00", "12:00"], "heure par défaut de la dot, décalages triés");
  assert.equal(plan[0]!.date, "2026-11-01");
  assert.equal(plan[1]!.date, "2026-11-14", "sans date propre, la date du projet");
  assert.equal(plan[1]!.timeline[0]!.time, "18:30");
  assert.deepEqual(buildTemps(GEN, [{ kind: "mairie", date: null, time: null }], { budget: 100_000, date: null }), [], "un temps non généré ne s'invente pas");
  assert.ok(buildTemps(GEN, chosen, { budget: null, date: null }).every((t) => t.envelope === 0), "sans budget, aucun montant");
});

test("buildPagne : pièces entières de 6 yards, prix par personne arrondi au 500 supérieur, surplus jamais négatif", () => {
  const gen = { shareOfGuests: 0.4, yardsPerPerson: 3, piecePrice: 17_800, orderDaysBefore: 45 };
  const p = buildPagne(gen, 100, { wearers: null, piecePrice: null }, "2026-11-14");
  assert.equal(p.wearers, 40);
  assert.equal(p.pieces, Math.ceil((40 * 3) / YARDS_PER_PIECE));
  assert.equal(p.piecePrice, 18_000, "estimation arrondie au 500");
  assert.equal(p.cost, 20 * 18_000);
  assert.equal(p.perPerson, 9_000);
  assert.equal(p.surplus, 0);
  assert.equal(p.orderBy, "2026-09-30");
  assert.deepEqual(p.estimated, { wearers: true, piecePrice: true });

  const odd = buildPagne(gen, 100, { wearers: 7, piecePrice: 25_000 }, null);
  assert.equal(odd.pieces, 4, "21 yards font 4 pièces, jamais 3,5");
  assert.equal(odd.cost, 100_000);
  assert.equal(odd.perPerson, 14_500);
  assert.ok(odd.perPerson * odd.wearers >= odd.cost && odd.surplus === 1_500);
  assert.equal(odd.orderBy, null);

  const more = buildPagne(gen, 300, { wearers: null, piecePrice: null }, null);
  assert.ok(more.pieces > p.pieces, "plus d'invitées, plus de pièces");
});

test("cotisations : promis, donné, reste, sans qu'un don en trop efface la promesse d'une autre", () => {
  const list = parseCotisations([
    { name: "Tonton Rémi", promised: 100_000, given: 50_000 },
    { name: "Tante Victoire", promised: 50_000, given: 80_000 },
    { name: "  ", promised: 1, given: 1 },
    { name: "Cousine Ella", promised: -5, given: 20_000 },
  ]);
  assert.equal(list.length, 3, "une ligne sans nom est ignorée");
  const t = cotisationTotals(list, 500_000);
  assert.equal(t.promised, 150_000);
  assert.equal(t.given, 150_000);
  assert.equal(t.outstanding, 50_000, "Tonton Rémi doit encore 50 000, le surplus de Tante Victoire ne l'efface pas");
  assert.equal(t.gapToBudget, 350_000);
  assert.equal(t.coveredPct, 30);
  assert.equal(cotisationTotals([], null).gapToBudget, null);
});

test("buildRoles : échéances datées, checklist regroupée par personne, clés stables quand on réattribue", () => {
  const roles = [
    { role: "Porte-parole", profil: "un oncle", tasks: [{ label: "Présenter la famille", daysBefore: 0 }, { label: "Rencontrer l'autre famille", daysBefore: 60 }] },
    { role: "Trésorière", profil: "une tante", tasks: [{ label: "Appel à cotisation", daysBefore: 45 }, { label: "Payer le traiteur", daysBefore: 3 }] },
    { role: "Accueil", profil: "une amie", tasks: [{ label: "Placer les invités", daysBefore: 0 }, { label: "Plan de table", daysBefore: 7 }] },
  ];
  const plan = buildRoles(roles, { "Porte-parole": "Tonton Rémi", "Trésorière": "Tante Victoire" }, "2026-11-14");
  assert.deepEqual(plan.roles[0]!.tasks.map((t) => t.due), ["2026-09-15", "2026-11-14"], "de la plus lointaine au jour J");
  assert.deepEqual(plan.byPerson.map((g) => g.who), ["Tante Victoire", "Tonton Rémi", UNASSIGNED], "les non attribuées en dernier");
  const again = buildRoles(roles, { "Porte-parole": "Tante Victoire" }, null);
  const keys = (pl: typeof plan) => pl.roles.flatMap((r) => r.tasks.map((t) => t.key)).sort();
  assert.deepEqual(keys(again), keys(plan));
  assert.equal(again.byPerson[0]!.tasks.length, 2);
  assert.equal(again.roles[0]!.tasks[0]!.due, null);
});

test("entrées normalisées : prix du pagne, attributions, dates", () => {
  assert.deepEqual(parsePagneOverrides({ wearers: 12.4, piecePrice: 10 }), { wearers: 12, piecePrice: null });
  assert.deepEqual(parseAssignees({ "Porte-parole": "  Tonton\nRémi ", "": "x", Accueil: "" }), { "Porte-parole": "Tonton Rémi" });
  assert.equal(shiftDays("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDays("pas une date", 3), null);
});

/* ---------- Schémas : les temps sont les siens, les rôles distincts ---------- */

test("buildTempsSchema : un élément par temps choisi, chacun une fois", () => {
  const schema = buildTempsSchema(["dot", "reception"]);
  const ok = { temps: GEN };
  assert.ok(schema.safeParse(ok).success);
  assert.equal(schema.safeParse({ temps: [GEN[0], GEN[0]] }).success, false, "deux fois la dot, pas de réception");
  assert.equal(schema.safeParse({ temps: [GEN[0], { ...GEN[1], kind: "mairie" }] }).success, false, "un temps qu'elle n'a pas choisi");
  assert.ok(JSON.stringify(toJsonSchema(schema)).includes("reception"), "le schéma envoyé au modèle liste ses temps");
});

test("RolesSchema : deux rôles du même nom sont refusés", () => {
  const role = (name: string) => ({ role: name, profil: "", tasks: [{ label: "a", daysBefore: 1 }, { label: "b", daysBefore: 0 }] });
  assert.ok(RolesSchema.safeParse({ roles: [role("Accueil"), role("Cuisine"), role("Trésorière"), role("Pagne")] }).success);
  assert.equal(RolesSchema.safeParse({ roles: [role("Accueil"), role("accueil"), role("Trésorière"), role("Pagne")] }).success, false);
});

/* ---------- Prix : 3 000 FCFA, jamais offerte, ne consomme pas l'Event gratuit ---------- */

test("projectAccess : une cérémonie se paie même en premier projet Event, Créatrice l'ouvre", () => {
  assert.deepEqual(projectAccess({ studio: "event", rank: 0, paid: false, premium: false, ceremony: true }), { unlocked: false, reason: "locked", priceFcfa: 3000, branding: true });
  assert.equal(projectAccess({ studio: "event", rank: 0, paid: true, premium: false, ceremony: true }).reason, "paid");
  assert.equal(projectAccess({ studio: "event", rank: 3, paid: false, premium: true, ceremony: true }).reason, "premium");
});

/* ---------- Bout en bout, en mode maquette ---------- */

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};
const signup = signupWith(call);

test("une cérémonie : verrouillée à 3 000 FCFA, débloquée, puis temps, pagne, cotisations et rôles calculés par le serveur", async (t) => {
  await new Promise<void>((r) => { server = createApp().listen(0, r); });
  t.after(() => new Promise<void>((r) => { server.close(() => r()); }));
  const reg = await signup({ email: "ceremonie@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const created = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({
      text: "le mariage de ma grande sœur, 120 invités, budget 2 500 000 FCFA, ambiance élégante bordeaux",
      overrides: { studio: "event", type: "mariage", date: "2026-12-19", ceremonyTemps: ["reception", "dot", "eglise"], ceremony: { kind: "bapteme" } },
    }),
  });
  assert.equal(created.status, 201);
  const p = created.body;
  assert.equal(p.type, "mariage");
  assert.equal(p.access.unlocked, false, "premier projet Event, mais une cérémonie n'est jamais offerte");
  assert.equal(p.access.priceFcfa, 3000);
  assert.equal(p.modules.temps, undefined, "le texte complet n'atteint pas le réseau");
  assert.deepEqual(p.teaser.temps, ["Dot", "Église", "Réception"]);
  assert.ok(p.teaser.rolesCount >= 4 && p.teaser.pagne);

  // Une fête ordinaire créée ensuite reste l'Event gratuit : la cérémonie n'a pas pris sa place.
  const party = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "mon anniversaire des 25 ans, 20 amies, budget 150 000 FCFA", overrides: { studio: "event", type: "birthday" } }) });
  assert.equal(party.body.access.reason, "free_allowance");

  const checkout = await call("/billing/checkout", { method: "POST", headers: auth, body: JSON.stringify({ kind: "project", projectId: p.id, method: "mtn_momo" }) });
  assert.equal(checkout.body.amountFcfa, 3000);
  await call("/billing/_dev/resolve", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }) });

  const open = (await call(`/projects/${p.id}`, { headers: auth })).body;
  assert.equal(open.access.reason, "paid");
  assert.equal(open.ceremony.kind, "mariage", "le type lu dans le type, pas dans l'objet envoyé par le client");
  assert.deepEqual(open.ceremony.temps.map((x: any) => x.kind), ["dot", "eglise", "reception"]);
  for (const name of ["temps", "pagne", "cotisations", "roles", "shopping", "food", "messages", "invitation"]) assert.ok(open.modules[name], name);
  for (const name of ["budgetSplit", "schedule", "checklist"]) assert.equal(open.modules[name], undefined, `${name} remplacé en cérémonie`);
  assert.equal(open.modules.tempsPlan.reduce((s: number, x: any) => s + x.envelope, 0), 2_500_000);
  assert.equal(open.modules.budget.estimated, 2_500_000, "la table Budget commune reprend les postes de chaque temps");
  assert.ok(open.modules.budget.lines.some((l: any) => l.cat.startsWith("Réception · ")));
  assert.equal(open.modules.pagnePlan.cost, open.modules.pagnePlan.pieces * open.modules.pagnePlan.piecePrice);
  assert.ok(open.modules.pagnePlan.orderBy < "2026-12-19");
  assert.ok(open.checkTotal >= open.modules.rolesPlan.roles.reduce((n: number, r: any) => n + r.tasks.length, 0));

  const dotDate = await call(`/projects/${p.id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ ceremony: { temps: [{ kind: "dot", date: "2026-11-21", time: "09:00" }] } }) });
  const dot = dotDate.body.modules.tempsPlan.find((x: any) => x.kind === "dot");
  assert.equal(dot.date, "2026-11-21");
  assert.equal(dot.timeline[0].time, "09:00");
  assert.equal(dotDate.body.ceremony.temps.length, 3, "une date modifiée, aucun temps perdu");

  const role = open.modules.roles.roles[0].role;
  const edited = await call(`/projects/${p.id}`, {
    method: "PATCH", headers: auth,
    body: JSON.stringify({ ceremony: {
      pagne: { wearers: 50, piecePrice: 20000 },
      cotisations: [{ name: "Tonton Rémi", promised: 300000, given: 100000 }, { name: "Tante Victoire", promised: 200000, given: 200000 }],
      assignees: { [role]: "Tonton Rémi" },
    } }),
  });
  assert.equal(edited.status, 200);
  const m = edited.body.modules;
  assert.equal(m.pagnePlan.wearers, 50);
  assert.equal(m.pagnePlan.cost, m.pagnePlan.pieces * 20000);
  assert.deepEqual([m.cotisationTotals.promised, m.cotisationTotals.given, m.cotisationTotals.outstanding], [500000, 300000, 200000]);
  assert.equal(m.cotisationTotals.gapToBudget, 2_000_000);
  assert.equal(m.rolesPlan.byPerson[0].who, "Tonton Rémi");

  // Régénérer un module garde ce qu'elle a saisi.
  await call(`/projects/${p.id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "roles" }) });
  const after = (await call(`/projects/${p.id}`, { headers: auth })).body;
  assert.equal(after.ceremony.cotisations.length, 2);
  assert.equal(after.modules.pagnePlan.wearers, 50);

  const party2 = await call(`/projects/${party.body.id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ ceremony: { cotisations: [] } }) });
  assert.equal(party2.status, 400, "une fête ordinaire n'a pas de cotisations");

  // Les cotisations de la famille ne sortent jamais sur la page publique.
  const pub = await call(`/public/${open.link}`);
  assert.equal(JSON.stringify(pub.body ?? {}).includes("Tonton"), false);
});
