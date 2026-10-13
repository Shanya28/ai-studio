import type { Project } from "../types";
import { PALETTES, fcfa } from "./palettes";
import { toast, esc } from "../state";

/** Construit un texte de groupe WhatsApp riche, poli et avec des émojis pour chaque studio. */
export function buildWhatsAppMessage(p: Project): string {
  const origin = window.location.origin;
  const link = p.link ? `${origin}#/i/${p.link.replace(/^i\//, "")}` : `${origin}#/projects`;

  if (p.studio === "event") {
    if (p.ceremony) {
      const pagne = p.modules.pagne;
      const pagneTxt = pagne ? `\n*Pagne officiel :* ${pagne.nom} (${fcfa(pagne.prixParPersonneFcfa)} par personne)` : "";
      const momo = p.ceremony?.tresorierMomo;
      const momoTxt = momo ? `\n*Cotisations & MoMo :* ${p.ceremony?.tresorierNom || "Trésorerie"} au ${momo}` : "";
      return `*${p.title}*\n\nLa famille se réunit pour un grand moment ! Tout a été préparé sur notre studio en ligne :${pagneTxt}${momoTxt}\n\nRetrouve tous les détails, le déroulé et les rôles ici :\n${link}\n\n_Organisé avec Wura_`;
    }
    const dateTxt = p.date ? `\n*Date :* ${new Date(p.date).toLocaleDateString("fr-FR")}` : "";
    const placeTxt = p.place ? `\n*Lieu :* ${p.place}` : "";
    return `Coucou ! J'ai le plaisir de vous inviter à : *${p.title}* !${dateTxt}${placeTxt}\n\nClique ici pour voir ton invitation et confirmer ta présence :\n${link}\n\n_Wura - Maison de Création_`;
  }

  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      return `*Plan de Rentabilité : ${p.title}*\n\nActivité : ${m?.activite || p.title}\nPrix conseillé : ${fcfa(m?.prixVenteConseille)}\nMarge nette : +${fcfa(m?.margeUnitaireFcfa)} (${m?.tauxMargePourcent}%)\nPoint mort : ${m?.pointMortUnitesParMois} ventes / mois\n\n_Calculé avec le Money Studio de Wura_`;
    }
    if (p.type === "savings") {
      const m = p.modules.savingsPlan;
      return `*Mon Challenge d'Épargne : ${p.title}*\n\nObjectif : ${fcfa(m?.montantCible)} en ${m?.dureeMois} mois\nEffort mensuel : ${fcfa(m?.effortMensuel)} / mois\nCoussin d'urgence conseillé : ${fcfa(m?.coussinSecuriteConseille)}\n\n_Wura - Maison de Création_`;
    }
    const m = p.modules.budgetPlan;
    return `*Mon Budget 50/30/20 : ${p.title}*\n\nRevenu mensuel : ${fcfa(m?.revenuEstime)}\nBesoins (50%) : ${fcfa(Math.round((m?.revenuEstime || 0) * (m?.partBesoins || 0.5)))}\nPlaisirs (30%) : ${fcfa(Math.round((m?.revenuEstime || 0) * (m?.partEnvies || 0.3)))}\nÉpargne (20%) : ${fcfa(Math.round((m?.revenuEstime || 0) * (m?.partEpargne || 0.2)))}\n\n_Optimisé avec le Money Studio de Wura_`;
  }

  if (p.studio === "brand") {
    const s = p.modules.strategy;
    const pos = s?.positionnement ? `\n\n« ${s.positionnement} »` : "";
    return `*Découvrez ${p.title}*${pos}\n\nUne nouvelle marque créée et pensée avec passion.\nUnivers visuel, packaging et collections sur mesure.\n\n_Conçu avec le Brand Studio de Wura_`;
  }

  if (p.studio === "beauty") {
    const pr = p.modules.profile;
    return `*Mon univers beauté : ${p.title}*\n\nStyle : ${pr?.style || p.vibe}\nObjectifs : ${(pr?.objectifs || []).join(", ") || "Éclat & Soin"}\n\n_Routine et conseils personnalisés sur Wura_`;
  }

  if (p.studio === "tech") {
    return `*Projet Carrière : ${p.title}*\n\nPoste ciblé : ${p.techPoste || p.title}\nPréparation complète : pitch, CV, lettre et simulation d'entretien.\n\n_Wura - Maison de Création_`;
  }

  return `Découvre mon projet *${p.title}* sur Wura :\n${link}`;
}

/** Copie le message dans le presse-papier. */
export async function copyWhatsAppText(p: Project): Promise<void> {
  const text = buildWhatsAppMessage(p);
  try {
    await navigator.clipboard.writeText(text);
    toast("Message copié. Tu peux le coller dans ton groupe WhatsApp.");
  } catch {
    toast("Impossible de copier automatiquement.");
  }
}

/** Ouvre WhatsApp avec le message pré-rempli. */
export function openWhatsAppDirect(p: Project): void {
  const text = buildWhatsAppMessage(p);
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

/** Génère un visuel Story / Statut (format 9:16 - 1080x1920) sur Canvas HTML5. */
export async function exportStoryImage(p: Project): Promise<void> {
  toast("Génération du visuel Story 9:16 en cours…");

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    toast("Erreur lors de la création du visuel");
    return;
  }

  const palette = PALETTES[p.palette] || PALETTES["rose-argent"];
  const colors = palette.c;

  // 1. Fond dégradé haut de gamme
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
  bgGrad.addColorStop(0, colors[0] || "#FCF8F6");
  bgGrad.addColorStop(0.5, colors[1] || "#F3E9E5");
  bgGrad.addColorStop(1, colors[2] || "#E8D8D3");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1920);

  // 2. Cercles d'ambiance et halos lumineux
  const halo1 = ctx.createRadialGradient(200, 300, 50, 200, 300, 600);
  halo1.addColorStop(0, "rgba(255, 255, 255, 0.45)");
  halo1.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = halo1;
  ctx.beginPath();
  ctx.arc(200, 300, 600, 0, Math.PI * 2);
  ctx.fill();

  const halo2 = ctx.createRadialGradient(880, 1600, 100, 880, 1600, 700);
  halo2.addColorStop(0, "rgba(185, 131, 122, 0.25)");
  halo2.addColorStop(1, "rgba(185, 131, 122, 0)");
  ctx.fillStyle = halo2;
  ctx.beginPath();
  ctx.arc(880, 1600, 700, 0, Math.PI * 2);
  ctx.fill();

  // 3. Cadre décoratif délicat
  ctx.strokeStyle = "rgba(43, 31, 34, 0.12)";
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 60, 960, 1800);

  ctx.strokeStyle = "rgba(185, 131, 122, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(74, 74, 932, 1772);

  // 4. Logo en haut
  ctx.textAlign = "center";
  ctx.fillStyle = "#B9837A";
  ctx.font = "600 28px 'Inter', sans-serif";
  ctx.letterSpacing = "6px";
  ctx.fillText("WURA", 540, 160);

  ctx.fillStyle = "#2B1F22";
  ctx.font = "italic 32px Georgia, serif";
  ctx.fillText("Maison de Création", 540, 215);

  // 5. Carte centrale surélevée
  ctx.save();
  ctx.shadowColor = "rgba(43, 31, 34, 0.10)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 15;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(120, 340, 840, 1200, 32);
  ctx.fill();
  ctx.restore();

  // Bordure dorée carte
  ctx.strokeStyle = "rgba(224, 188, 180, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(120, 340, 840, 1200, 32);
  ctx.stroke();

  // 6. Contenu selon le studio
  ctx.fillStyle = "#B9837A";
  ctx.font = "bold 22px 'Inter', sans-serif";
  const studioLabel = p.studio.toUpperCase() + " STUDIO";
  ctx.fillText(studioLabel, 540, 430);

  // Titre principal
  ctx.fillStyle = "#2B1F22";
  ctx.font = "bold 58px Georgia, serif";
  const title = p.title.length > 24 ? p.title.slice(0, 22) + "…" : p.title;
  ctx.fillText(title, 540, 520);

  // Ligne de séparation
  ctx.strokeStyle = "#E8D8D3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(340, 570);
  ctx.lineTo(740, 570);
  ctx.stroke();

  // Données clés
  if (p.studio === "money") {
    if (p.type === "business") {
      const m = p.modules.businessPlan;
      drawStatBox(ctx, 540, 720, "MARGE NETTE", `+${m ? fcfa(m.margeUnitaireFcfa) : ""}`, "#2e7d32");
      drawStatBox(ctx, 540, 920, "PRIX CONSEILLÉ", m ? fcfa(m.prixVenteConseille) : "", "#2B1F22");
      drawStatBox(ctx, 540, 1120, "POINT MORT", `${m?.pointMortUnitesParMois || 0} ventes / mois`, "#B9837A");
    } else if (p.type === "savings") {
      const m = p.modules.savingsPlan;
      drawStatBox(ctx, 540, 720, "OBJECTIF ÉPARGNE", m ? fcfa(m.montantCible) : "", "#B9837A");
      drawStatBox(ctx, 540, 920, "EFFORT MENSUEL", `${m ? fcfa(m.effortMensuel) : ""} / mois`, "#2B1F22");
      drawStatBox(ctx, 540, 1120, "COUSSIN DE SÉCURITÉ", m ? fcfa(m.coussinSecuriteConseille) : "", "#5c6b54");
    } else {
      const m = p.modules.budgetPlan;
      drawStatBox(ctx, 540, 720, "REVENU MENSUEL", m ? fcfa(m.revenuEstime) : "", "#2B1F22");
      drawStatBox(ctx, 540, 920, "RÈGLE APPLIQUÉE", "50% Besoins · 30% Envies · 20% Épargne", "#B9837A");
      drawStatBox(ctx, 540, 1120, "ÉPARGNE MENSUELLE", m ? fcfa(Math.round(m.revenuEstime * m.partEpargne)) : "", "#2e7d32");
    }
  } else if (p.studio === "event") {
    const dateStr = p.date ? new Date(p.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "Date à confirmer";
    drawStatBox(ctx, 540, 720, "INVITATION OFFICIELLE", dateStr, "#2B1F22");
    drawStatBox(ctx, 540, 920, "AMBIANCE & THÈME", p.modules.theme?.name || p.vibe, "#B9837A");
    drawStatBox(ctx, 540, 1120, "CONFIRMATION RSVP", "Lien disponible dans la description", "#2e7d32");
  } else if (p.studio === "brand") {
    const s = p.modules.strategy;
    drawStatBox(ctx, 540, 720, "POSITIONNEMENT", s?.positionnement ? `« ${s.positionnement.slice(0, 40)}… »` : "Nouvelle Marque", "#2B1F22");
    drawStatBox(ctx, 540, 920, "PALETTE DE COULEURS", palette.name, "#B9837A");
    drawStatBox(ctx, 540, 1120, "CATÉGORIE", p.type.toUpperCase(), "#5c6b54");
  } else {
    drawStatBox(ctx, 540, 720, "UNIVERS CRÉATIF", p.vibe, "#2B1F22");
    drawStatBox(ctx, 540, 920, "STYLE & ÉNERGIE", p.styleDNA || "Sur mesure", "#B9837A");
    drawStatBox(ctx, 540, 1120, "PALETTE", palette.name, "#5c6b54");
  }

  // 7. Bas de page / Footer élégant
  ctx.fillStyle = "rgba(43, 31, 34, 0.75)";
  ctx.font = "500 24px 'Inter', sans-serif";
  ctx.fillText("Partagé depuis mon espace Wura", 540, 1680);

  ctx.fillStyle = "#B9837A";
  ctx.font = "italic 26px Georgia, serif";
  ctx.fillText(window.location.host || "Wura - Maison de Création", 540, 1730);

  // Téléchargement automatique
  canvas.toBlob((blob) => {
    if (!blob) {
      toast("Erreur lors de l'export de l'image");
      return;
    }
    const filename = `story-${p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;

    // Si support de l'API de partage avec fichiers (mobile)
    if (navigator.canShare && navigator.canShare({ files: [new File([blob], filename, { type: "image/png" })] })) {
      navigator.share({
        title: p.title,
        text: `Voici mon projet ${p.title} sur Wura.`,
        files: [new File([blob], filename, { type: "image/png" })],
      }).catch(() => {});
      return;
    }

    // Téléchargement direct classique
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    toast("Visuel Story 9:16 téléchargé avec succès.");
  }, "image/png");
}

function drawStatBox(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, val: string, color: string): void {
  ctx.fillStyle = "rgba(185, 131, 122, 0.8)";
  ctx.font = "bold 20px 'Inter', sans-serif";
  ctx.letterSpacing = "2px";
  ctx.fillText(label, x, y - 30);

  ctx.fillStyle = color;
  ctx.font = "bold 36px Georgia, serif";
  const displayVal = val.length > 32 ? val.slice(0, 30) + "…" : val;
  ctx.fillText(displayVal, x, y + 16);
}

/** Modal Partage & WhatsApp global. */
export function ShareModal(p: Project): string {
  const msg = buildWhatsAppMessage(p);
  return `
    <div class="modal-overlay" id="share-modal-overlay">
      <div class="modal-card" style="max-width:540px;text-align:left">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h2 style="font-size:22px;margin:0;color:var(--bois-fonce)">Partager sur WhatsApp</h2>
          <button class="btn-close" data-act="close-share-modal" style="background:none;border:none;font-size:24px;cursor:pointer">×</button>
        </div>
        <p class="note" style="margin-bottom:16px">Fais voyager ton projet sur WhatsApp, en story Instagram ou invite une collaboratrice à travailler avec toi.</p>

        <div style="display:flex;flex-direction:column;gap:12px">
          <button class="btn" data-act="native-share" style="padding:13px;font-size:15px;display:flex;align-items:center;justify-content:center;gap:10px;background:var(--prune);color:#fff;border-radius:14px;box-shadow:0 4px 14px rgba(43,31,34,0.18)">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            Partager via mon téléphone (WhatsApp, Insta, SMS...)
          </button>

          <button class="btn" data-act="open-wa-direct" style="background:#25D366;color:#fff;border:none;padding:12px;font-size:15px;display:flex;align-items:center;justify-content:center;gap:10px;border-radius:14px">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.12.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29"/></svg>
            Envoyer directement sur WhatsApp
          </button>

          <button class="btn ghost" data-act="copy-wa-text" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:11px;border-radius:14px">
            Copier le texte préparé
          </button>

          <button class="btn ghost" data-act="export-story-916" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:11px;border-radius:14px">
            Générer le visuel Story (format 9:16)
          </button>

          <button class="btn ghost" data-act="invite-collaborator" style="display:flex;align-items:center;justify-content:center;gap:10px;padding:11px;border-radius:14px">
            Inviter une collaboratrice
          </button>
        </div>

        <div style="margin-top:16px;background:var(--fond-carte, #FAF7F5);border:1px solid var(--trait);border-radius:12px;padding:12px">
          <span class="note" style="display:block;margin-bottom:6px">Aperçu du texte préparé :</span>
          <p style="font-size:12.5px;color:var(--gris);white-space:pre-wrap;margin:0;line-height:1.45">${esc(msg)}</p>
        </div>
      </div>
    </div>
  `;
}
