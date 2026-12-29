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

export function brandGuardrails(p: Project): GuardrailResult[] {
  const out: GuardrailResult[] = [];
  const names = p.modules.names?.names;
  if (names) out.push(ok("les trois noms proposés sont distincts", new Set(names.map((n: any) => n.name.toLowerCase())).size === names.length));
  else out.push(ok("les noms ont été générés", false));
  const products = p.modules.products?.products;
  if (products) {
    out.push(ok("tous les prix sont positifs", products.every((x: any) => x.price > 0)));
    out.push(ok("les prix ne sont pas tous identiques", new Set(products.map((x: any) => x.price)).size > 1));
  } else out.push(ok("les produits ont été générés", false));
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
