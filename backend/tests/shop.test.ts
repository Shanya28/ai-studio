import { test } from "node:test";
import assert from "node:assert/strict";
import { patchShop, socialHandle } from "../src/domain/shop.js";

test("socialHandle : le nom du compte, quelle que soit la façon de l'écrire", () => {
  for (const s of ["perles.awa", " @perles.awa ", "https://www.instagram.com/perles.awa/?hl=fr", "tiktok.com/@perles.awa", "instagram.com/perles.awa#x"])
    assert.equal(socialHandle(s), "perles.awa", s);
  for (const s of ["", "mon compte", "javascript:alert(1)", "a\"onclick=x", "é", "https://exemple.com/x"]) assert.equal(socialHandle(s), null, s);
});

test("patchShop : ne change que ce qui est envoyé, un champ vidé disparaît", () => {
  const first = patchShop(undefined, { look: "photo", notice: " Livraison offerte ", instagram: "@awa" });
  assert.deepEqual(first, { ok: true, shop: { look: "photo", notice: "Livraison offerte", instagram: "awa" } });
  const next = patchShop({ look: "photo", notice: "x", cover: "data:image/png;base64,AA" }, { notice: "  ", delivery: "Cotonou, 1 000 FCFA" });
  assert.deepEqual(next, { ok: true, shop: { look: "photo", cover: "data:image/png;base64,AA", delivery: "Cotonou, 1 000 FCFA" } });
  assert.equal(patchShop({}, { tiktok: "mon compte" }).ok, false);
});
