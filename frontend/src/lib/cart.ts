/** Panier d'une boutique publique : la cliente choisit plusieurs pièces et envoie une seule
    commande sur WhatsApp. Il vit dans l'onglet, le temps de la visite : rien n'est envoyé à Wura,
    rien n'est encaissé. Les prix sont ceux de la boutique, le total une simple addition. */
export interface CartProduct { name: string; price: number; soldOut?: boolean }
export interface Cart { lines: ({ name: string; price: number } & { qty: number })[]; count: number; total: number }

export const MAX_QTY = 20;
const carts = new Map<string, Map<string, number>>();

export const qtyOf = (shop: string, name: string): number => carts.get(shop)?.get(name) ?? 0;

export function addTo(shop: string, name: string, delta: number): number {
  const cart = carts.get(shop) ?? new Map<string, number>();
  carts.set(shop, cart);
  const qty = Math.min(MAX_QTY, Math.max(0, (cart.get(name) ?? 0) + delta));
  if (qty) cart.set(name, qty); else cart.delete(name);
  return qty;
}

/** Seules les pièces encore en vente, pas épuisées, comptent, au prix affiché. */
export function cartOf(shop: string, products: CartProduct[]): Cart {
  const lines = products.filter((p) => !p.soldOut).map((p) => ({ name: p.name, price: p.price, qty: qtyOf(shop, p.name) })).filter((l) => l.qty > 0);
  return { lines, count: lines.reduce((n, l) => n + l.qty, 0), total: lines.reduce((n, l) => n + l.qty * l.price, 0) };
}

export function orderText(title: string, cart: Cart, money: (n: number) => string): string {
  return [`Bonjour ${title}, je voudrais commander :`, ...cart.lines.map((l) => `- ${l.qty} x ${l.name} (${money(l.price)})`), `Total des pièces : ${money(cart.total)}`].join("\n");
}
