import type { Project } from "../src/ai/orchestrator.js";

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

export function beautyGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const shopping = p.modules.shopping;
  if (shopping && p.budget) {
    const total = shopping.groups.reduce((s: number, g: any) => s + g.items.reduce((t: number, i: any) => t + i.price, 0), 0);
    out.push(ok("le total de la liste de produits reste un ordre de grandeur du budget annoncé", total <= p.budget * 3, `${total} FCFA pour un budget de ${p.budget} FCFA`));
  }
  return out;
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
