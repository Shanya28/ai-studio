import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeGuests } from "../src/domain/guests.js";

const g = (name: string, status = "Vient") => ({ name, status });

test("une réponse arrivée par le lien pendant l'édition n'est pas effacée", () => {
  const current = [g("Awa"), g("Grâce")]; // Grâce a répondu après l'ouverture de l'écran
  const sent = [g("Awa", "Peut-être"), g("Ines")];
  assert.deepEqual(mergeGuests(current, sent, ["Awa"]).map((x) => x.name), ["Awa", "Ines", "Grâce"]);
});

test("un nom que l'écran connaissait et qu'elle a retiré reste retiré", () => {
  assert.deepEqual(mergeGuests([g("Awa"), g("Grâce")], [g("Awa")], ["Awa", "Grâce"]).map((x) => x.name), ["Awa"]);
});

test("pas de doublon si elle ajoute à la main un nom qui vient de répondre", () => {
  assert.deepEqual(mergeGuests([g("awa")], [g("Awa", "Peut-être")], []).map((x) => x.name), ["Awa"]);
});

test("sans liste vue (ancien client), la liste envoyée remplace tout", () => {
  assert.deepEqual(mergeGuests([g("Awa")], [g("Ines")]).map((x) => x.name), ["Ines"]);
});
