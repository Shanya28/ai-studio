import { test } from "node:test";
import assert from "node:assert/strict";
import { fcfa, priceFcfa, typeLabel, studioLabel } from "../src/lib/palettes.js";
import { fitLine, initials } from "../src/lib/cards.js";

// Intl.NumberFormat("fr-FR") sépare les milliers par une espace fine insécable (U+202F),
// visuellement identique à une espace normale mais différente au sens strict : jamais taper
// ce caractère à la main dans un attendu, le reproduire par le même formateur.
const nb = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

test("fcfa() arrondit au multiple de 500 le plus proche, jamais pour un montant contractuel", () => {
  assert.equal(fcfa(150000), `${nb(150000)} FCFA`);
  assert.equal(fcfa(150240), `${nb(150000)} FCFA`);
  assert.equal(fcfa(150260), `${nb(150500)} FCFA`);
  assert.equal(fcfa(null), "0 FCFA");
  assert.equal(fcfa(undefined), "0 FCFA");
});

test("priceFcfa() n'arrondit jamais : c'est le prix exact d'une offre", () => {
  assert.equal(priceFcfa(3900), `${nb(3900)} FCFA`);
  assert.equal(priceFcfa(1500), `${nb(1500)} FCFA`);
});

test("fitLine() garde une ligne de logo dans sa largeur, espacement compris", () => {
  // Le sous-titre du logo en toutes lettres débordait de la carte (35 capitales espacées).
  const text = "ATELIER CRÉATIF · ÉDITION ORIGINALE";
  const size = fitLine(text, 300, 30, .84);
  assert.ok(size * text.length * .84 <= 300.0001);
  assert.equal(fitLine("Lunora", 300, 30, .84), 30);
});

test("initials() prend les deux premières lettres de mots réels, jamais vide", () => {
  assert.equal(initials("Shanya Oniloude"), "SO");
  assert.equal(initials(""), "A");
  assert.equal(initials("42"), "A"); // pas une lettre : filtré, retombe sur "A"
});

test("avatarCrop() : un carré, coupé vers le haut sur un portrait pour garder le visage", async () => {
  const { avatarCrop } = await import("../src/lib/photoInput.js");
  assert.deepEqual(avatarCrop(1080, 1920), { sx: 0, sy: 280, side: 1080 }, "portrait : un tiers au-dessus, deux tiers en dessous");
  assert.deepEqual(avatarCrop(1600, 900), { sx: 350, sy: 0, side: 900 }, "paysage : au centre");
  assert.deepEqual(avatarCrop(500, 500), { sx: 0, sy: 0, side: 500 });
});

test("typeLabel() et studioLabel() : un type inconnu ou un ancien studio ne casse rien", () => {
  assert.equal(typeLabel("bijoux"), "Bijoux");
  assert.equal(typeLabel("birthday"), "Marque");
  assert.equal(typeLabel(undefined), "Marque");
  assert.equal(studioLabel("brand"), "Marque");
  assert.equal(studioLabel("event"), "Anciens studios");
});
