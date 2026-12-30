import { test } from "node:test";
import assert from "node:assert/strict";
import { addTo, cartOf, orderText, qtyOf, MAX_QTY } from "../src/lib/cart.js";

const products = [{ name: "Collier", price: 18000 }, { name: "Bague", price: 9500 }];

test("panier : quantités, total, et une boutique ne touche pas l'autre", () => {
  addTo("A", "Collier", 1); addTo("A", "Collier", 1); addTo("A", "Bague", 1); addTo("B", "Bague", 1);
  const cart = cartOf("A", products);
  assert.deepEqual([cart.count, cart.total], [3, 45500]);
  assert.equal(orderText("Awa", cart, (n) => `${n} F`), "Bonjour Awa, je voudrais commander :\n- 2 x Collier (18000 F)\n- 1 x Bague (9500 F)\nTotal des pièces : 45500 F");
  addTo("A", "Bague", -1); addTo("A", "Bague", -1);
  assert.equal(qtyOf("A", "Bague"), 0);
  assert.equal(addTo("A", "Collier", 100), MAX_QTY);
  assert.equal(cartOf("A", [{ ...products[0]!, soldOut: true }]).count, 0, "une pièce épuisée ne se commande plus");
  assert.deepEqual(cartOf("A", [products[1]!]).lines, [], "une pièce retirée de la vente ne compte plus");
});
