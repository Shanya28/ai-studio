import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEveryDay, buildThisWeek } from "../src/domain/beautyPlanning.js";
import type { Project } from "../src/ai/orchestrator.js";

function fakeProject(modules: Record<string, any>): Project {
  return { modules } as Project;
}

test("buildEveryDay : un module manquant donne juste une section plus courte, jamais une exception", () => {
  const p = fakeProject({});
  const { matin, soir } = buildEveryDay(p);
  assert.deepEqual(matin, []);
  assert.deepEqual(soir, []);
});

test("buildEveryDay : agrège les étapes quotidiennes de chaque module présent", () => {
  const p = fakeProject({
    routine: { matin: [{ step: "Nettoyant" }, { step: "SPF" }], soir: [{ step: "Démaquillant" }] },
    lipsCare: { daily: [{ step: "Baume" }] },
    oralCare: { matin: [{ step: "Brossage" }], soir: [{ step: "Brossage" }] },
  });
  const { matin, soir } = buildEveryDay(p);
  assert.equal(matin.length, 4); // 2 routine + 1 lips + 1 oral
  assert.equal(soir.length, 2); // 1 routine + 1 oral
  assert.ok(matin.every((t) => t.minutes > 0));
});

test("buildThisWeek : chaque jour de la semaine apparaît une fois", () => {
  const p = fakeProject({});
  const week = buildThisWeek(p);
  assert.deepEqual(week.map((d) => d.day), ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]);
  assert.ok(week.every((d) => Array.isArray(d.tasks)));
});

test("buildThisWeek : les gestes hebdomadaires cheveux/ongles/corps atterrissent sur les bons jours", () => {
  const p = fakeProject({
    hairCare: { weekly: [{ step: "Masque" }], washDay: [{ step: "Shampoing" }] },
    looks: { nails: [{ name: "French rosée", style: "french" }] },
    bodyCare: { weekly: [{ step: "Gommage" }] },
  });
  const week = buildThisWeek(p);
  const byDay = Object.fromEntries(week.map((d) => [d.day, d.tasks]));
  assert.equal(byDay["Samedi"]!.length, 2);
  assert.equal(byDay["Mercredi"]!.length, 1);
  assert.equal(byDay["Dimanche"]!.length, 1);
  assert.equal(byDay["Lundi"]!.length, 0);
});
