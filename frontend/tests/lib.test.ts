import { test } from "node:test";
import assert from "node:assert/strict";
import { fcfa, priceFcfa, beautyModulesFor, PALETTES } from "../src/lib/palettes.js";
import { wrap, fit, fitLine, initials } from "../src/lib/cards.js";
import { invitationView } from "../src/lib/invitation.js";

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

test("beautyModulesFor() : profile/shopping/getready toujours inclus, le reste selon le focus", () => {
  const peauOnly = beautyModulesFor(["peau"]).map(([name]) => name);
  assert.ok(peauOnly.includes("profile"));
  assert.ok(peauOnly.includes("shopping"));
  assert.ok(peauOnly.includes("getready"));
  assert.ok(peauOnly.includes("routine"));
  assert.ok(!peauOnly.includes("hairCare"));

  const peauEtCheveux = beautyModulesFor(["peau", "cheveux"]).map(([name]) => name);
  assert.ok(peauEtCheveux.includes("routine"));
  assert.ok(peauEtCheveux.includes("hairCare"));
});

test("wrap() coupe en lignes d'au plus `max` caractères et jamais plus de trois lignes", () => {
  assert.deepEqual(wrap("Mes 20 ans", 20), ["Mes 20 ans"]);
  const lines = wrap("Un titre vraiment beaucoup trop long pour tenir sur une seule ligne de carte", 12);
  assert.ok(lines.length <= 3);
  for (const l of lines) assert.ok(l.length <= 12 || l.split(" ").length === 1); // un seul mot peut dépasser max
});

test("fit() reste dans les bornes [petite valeur, max]", () => {
  assert.ok(fit(["Mes 20 ans"], 200, 30) <= 30);
  assert.ok(fit(["Un très long titre qui dépasse largement"], 200, 30) < 30);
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

test("invitationView() : date absente affiche un texte honnête plutôt qu'une fausse date", () => {
  const iv = invitationView({ title: "Mes 20 ans", date: null, time: null, place: null, palette: "rose-or", modules: {} });
  assert.equal(iv.line2, "Mes 20 ans");
  assert.match(iv.line3, /date à confirmer/);
  assert.equal(iv.line4, "À la maison");
  assert.deepEqual(iv.palette, PALETTES["rose-or"].c);
});

test("invitationView() : le texte généré par le modèle prime, mais titre/date/lieu viennent toujours du projet", () => {
  const iv = invitationView({
    title: "Mes 20 ans", date: "2026-10-18", time: "19:00", place: "Rooftop, Cotonou", palette: "bordeaux",
    modules: { invitation: { template: "botanique", line1: "Tu es conviée", line5: "RSVP obligatoire" } },
  });
  assert.equal(iv.template, "botanique");
  assert.equal(iv.line1, "Tu es conviée");
  assert.equal(iv.line2, "Mes 20 ans");
  assert.match(iv.line3, /19:00/);
  assert.equal(iv.line4, "Rooftop, Cotonou");
  assert.equal(iv.line5, "RSVP obligatoire");
});

test("invitationView() : ne laisse jamais passer de MoMo, acompte ou Réponds sur le lien sur la carte", () => {
  const iv = invitationView({
    title: "Soirée filles", date: "2026-11-01", time: "20:00", place: "Haie Vive", palette: "rose-or",
    modules: { invitation: { line1: "Acompte MoMo requis", line5: "Confirmation par MoMo avant jeudi" } },
  });
  assert.equal(iv.line1, "Tu es invitée");
  assert.equal(iv.line5, "Confirmation souhaitée");
  assert.equal(iv.rsvp, "Confirmation souhaitée");

  const iv2 = invitationView({
    title: "Dîner", date: null, time: null, place: null, palette: "rose-or",
    modules: { invitation: { line5: "Réponds sur le lien s'il te plaît" } },
  });
  assert.equal(iv2.line5, "Confirmation souhaitée");
});

test("avatarCrop() : un carré, coupé vers le haut sur un portrait pour garder le visage", async () => {
  const { avatarCrop } = await import("../src/lib/photoInput.js");
  assert.deepEqual(avatarCrop(1080, 1920), { sx: 0, sy: 280, side: 1080 }, "portrait : un tiers au-dessus, deux tiers en dessous");
  assert.deepEqual(avatarCrop(1600, 900), { sx: 350, sy: 0, side: 900 }, "paysage : au centre");
  assert.deepEqual(avatarCrop(500, 500), { sx: 0, sy: 0, side: 500 });
});
