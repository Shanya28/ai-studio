import type { Project } from "../types";

/** Même normalisation que le serveur (backend/src/domain/productPhotos.ts) : « Huile visage » et
    « huile  visage » sont le même produit. */
export const productKey = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60);

/** La photo envoyée pour ce produit, ou null. */
export const productPhotoOf = (p: Project, name: string): string | null => p.productPhotos?.[productKey(name)] ?? null;
