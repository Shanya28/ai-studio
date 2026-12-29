import { BrandLinkInBio, storefrontOf } from "./brandLinkBio";
import { cur } from "../state";
import { Dashboard } from "./dashboard";

/** Aperçu de sa boutique par la créatrice connectée, à partir du projet déjà chargé. La page
    que voient ses clientes est dans views/invite.ts. */
export function Public(): string {
  const p = cur();
  return p ? BrandLinkInBio(storefrontOf(p), true) : Dashboard();
}
