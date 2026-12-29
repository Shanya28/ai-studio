import { api, ApiError, setAuthToken, authToken, forgetDeviceData, userFriendlyMessage } from "./lib/api";
import { toggleSide } from "./views/side";
import type { PaletteKey, Project } from "./types";
import { logoCard } from "./lib/cards";
import { photoUrl, inlinePhoto } from "./lib/photo";
import { readPhotoFile, readAvatarFile } from "./lib/photoInput";
import { state, $, cur, go, toast, replaceProject, removeProject, renderFn, loadBillingState, loadAdminPending, loadAdminFeedback, loadAdminAccounts, loadAdminService, resetDraft, referralLink, publicLink } from "./state";
import { runFx } from "./fx";
import { submitAuth, submitForgotPassword, submitVerifyEmail, resendVerificationCode } from "./views/auth";
import { camColors } from "./views/dashboard";
import { submitIdea } from "./views/create";
import { submitResetPassword } from "./views/reset-password";
import type { PaymentMethod, BoardNote } from "./types";
import { PALETTES } from "./lib/palettes";
import { ZONES } from "./lib/zones";
import { copyWhatsAppText, openWhatsAppDirect, exportStoryImage, buildWhatsAppMessage } from "./lib/shareHub";
import { promptPwaInstall } from "./lib/pwa";
import { toggleVoiceInput } from "./lib/voiceInput";
import { toggleTheme, isDarkTheme } from "./lib/theme";
import { exportProjectPdf } from "./lib/pdfExport";
import { exportQuotePdf, formatQuoteWhatsApp, defaultQuoteConfig, type QuoteConfig } from "./lib/quotePdf";
import { playSuccess } from "./lib/sound";
import { haptic } from "./lib/haptics";
import { STEPS, guideIndex, setGuide } from "./lib/guide";
import { openKkiapayPayment } from "./lib/kkiapay";
import { resetFeedback, submitFeedback, SCREENSHOT_MAX, setMissionCode, clearMissionCode, toggleMissionStep } from "./views/feedback";
import { exportFeedbackCsv } from "./lib/feedbackCsv";

// Doit rester cohérent avec .board-note (styles.css) : la note a une taille fixe en px alors
// que sa position (left/top) est un %, donc borner le % qu'on peut lui donner dépend de la
// largeur/hauteur réelle du conteneur, pas d'une constante à l'aveugle (voir board-add-note
// et le drag plus bas).
const NOTE_W = 170, NOTE_H = 130;

export async function sendAI(): Promise<void> {
  const inp = $("#ai-in") as HTMLInputElement | null; if (!inp) return;
  const txt = inp.value.trim(); if (!txt) return;
  const p = cur(); if (!p) return;
  state.askOpen = false; renderFn();
  try {
    const out = await api<{ reply: string; focus: string | null; project: Project }>(`/projects/${p.id}/ask`, { method: "POST", body: { message: txt } });
    replaceProject(out.project);
    if (out.focus && ZONES.some(z => z[0] === out.focus)) state.tab = out.focus;
    renderFn(); toast(out.reply);
  } catch (err: any) { toast(err.message); renderFn(); }
}

document.addEventListener("click", async e => {
  const target = e.target as HTMLElement;
  const p = cur(), el = (t: string) => target.closest(t) as HTMLElement | null;
  if (target.id === "feedback-overlay" && !state.feedback.busy) {
    state.feedback.open = false;
    return renderFn();
  }
  const fbKind = el("[data-fb-kind]");
  if (fbKind) {
    state.feedback.kind = fbKind.dataset.fbKind as typeof state.feedback.kind;
    state.feedback.error = null;
    return renderFn();
  }
  const fbFilter = el("[data-fb-filter]");
  if (fbFilter) {
    state.adminFeedbackFilter = fbFilter.dataset.fbFilter === "tous" ? "tous" : "nouveau";
    return renderFn();
  }
  const prodPhotoDel = el("[data-prod-photo-del]");
  if (prodPhotoDel && p) {
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { productPhoto: { name: prodPhotoDel.dataset.prodPhotoDel, photo: null } } })); }
    catch (err: any) { toast(userFriendlyMessage(err)); }
    return renderFn();
  }
  const admResend = el("[data-adm-resend]");
  if (admResend) {
    try { await api(`/admin/comptes/${admResend.dataset.admResend}/renvoyer-code`, { method: "POST" }); toast("Nouveau code envoyé"); }
    catch (err: any) { toast(err.message); }
    return;
  }
  const admDel = el("[data-adm-del]");
  if (admDel) { state.adminDelete = { id: admDel.dataset.admDel!, email: "", error: null }; return renderFn(); }
  if (el("[data-adm-del-cancel]")) { state.adminDelete = null; return renderFn(); }
  const admDelOk = el("[data-adm-del-confirm]");
  if (admDelOk && state.adminDelete) {
    try {
      await api(`/admin/comptes/${admDelOk.dataset.admDelConfirm}`, { method: "DELETE", body: { email: state.adminDelete.email } });
      state.adminDelete = null; toast("Compte supprimé");
      await loadAdminAccounts();
    } catch (err: any) { if (state.adminDelete) state.adminDelete.error = err.message; renderFn(); }
    return;
  }
  const admDays = el("[data-adm-days]");
  if (admDays) return loadAdminService(Number(admDays.dataset.admDays));
  const fbStatus = el("[data-fb-status]");
  if (fbStatus) {
    try {
      await api(`/admin/retours/${fbStatus.dataset.fbStatus}/statut`, { method: "POST", body: { status: fbStatus.dataset.status } });
      await loadAdminFeedback();
    } catch (err: any) { toast(err.message); }
    return;
  }
  if (target.id === "quote-modal-overlay") {
    state.quoteModalOpen = false;
    state.quoteModalProject = null;
    return renderFn();
  }
  if (target.id === "share-modal-overlay") {
    state.shareModalProject = null;
    return renderFn();
  }
  let n: HTMLElement | null;

  if (el("[data-act='start-brand']")) {
    haptic([20, 40, 20]);
    resetDraft();
    if (!authToken()) { state.auth.mode = "register"; state.auth.error = null; }
    return go("dashboard");
  }
  if ((n = el("[data-act='delete-avatar-photo']"))) {
    state.draft.avatarPhoto = null;
    if (state.user) {
      const curPrefs = { ...((state.user.prefs ?? {}) as Record<string, any>) };
      delete curPrefs.avatarPhoto;
      try {
        await api("/auth/me/prefs", { method: "PUT", body: curPrefs });
        state.user.prefs = curPrefs;
        toast("Photo de profil retirée");
      } catch (err: any) { toast(err.message); }
    }
    return renderFn();
  }

  if ((n = el("[data-go]"))) {
    haptic(10);
    e.preventDefault();
    const dest = n.dataset.go!;
    if (n.dataset.authMode) {
      state.auth.mode = n.dataset.authMode as any;
      state.auth.error = null;
    }
    return go(dest, dest === "project" ? state.tab : undefined);
  }
  if ((n = el("[data-open]"))) {
    haptic(10);
    state.current = n.dataset.open!;
    return go("project", n.dataset.tab || ZONES[0]![0]);
  }
  if ((n = el("[data-pm]"))) { state.checkout.method = n.dataset.pm as PaymentMethod; return renderFn(); }
  if ((n = el("[data-share-msg]"))) {
    const id = n.dataset.shareMsg!;
    const text = document.getElementById(id)?.innerText || "";
    if (text) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    }
    return;
  }
  if ((n = el("[data-use-template]"))) {
    // Revient à l'Accueil avec le texte de l'idée déjà écrit. Rien n'est créé avant « Créer ».
    resetDraft();
    state.draft.text = n.dataset.useTemplate!;
    go("dashboard");
    toast("Idée reprise : ajuste le texte, puis touche Créer");
    return;
  }
  // Page Créer : couleurs et style changent sur place, sans redessiner la page (le fond glisse
  // d'une couleur à l'autre et le texte en cours n'est pas touché).
  if ((n = el("[data-cam-pal],[data-cam-vibe]"))) {
    haptic(10);
    if (n.dataset.camPal !== undefined) {
      state.draft.pickPalette = (n.dataset.camPal || null) as PaletteKey | null;
      const cam = document.querySelector<HTMLElement>(".cam"), [a, b] = camColors(state.draft.pickPalette);
      cam?.style.setProperty("--cam-a", a); cam?.style.setProperty("--cam-b", b);
    } else state.draft.pickVibe = n.dataset.camVibe || null;
    n.parentElement?.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
    n.classList.add("on");
    n.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    return;
  }
  if ((n = el("[data-cam-tool]"))) {
    haptic(10);
    state.camTool = n.dataset.camTool as typeof state.camTool;
    return renderFn();
  }
  if (el("#mir-submit")) return submitIdea();
  if (el("#au-submit")) return submitAuth();
  if (el("#au-verify-submit")) return submitVerifyEmail();
  if (el("#au-resend-code")) return resendVerificationCode();
  if (el("#au-forgot-submit")) return submitForgotPassword();
  if (el("#rp-submit")) return submitResetPassword();
  if (el("#au-mode-switch")) { state.auth = { ...state.auth, mode: state.auth.mode === "login" ? "register" : "login", error: null }; return renderFn(); }
  if ((n = el("#au-switch"))) {
    state.auth = { ...state.auth, mode: n.dataset.mode as any, error: null, forgotSent: false };
    return renderFn();
  }
  if (el("#au-pass-toggle")) {
    const inp = $("#au-pass") as HTMLInputElement;
    inp.type = inp.type === "password" ? "text" : "password";
    return;
  }
  // Sauvegarde Identité & Contact
  if (el("#pf-save-identite") || el("#pf-save")) {
    const name = ($("#pf-name") as HTMLInputElement)?.value.trim() || state.draft.host || state.user?.name || "";
    const phone = ($("#pf-phone") as HTMLInputElement)?.value.trim() || "";

    state.draft.host = name;
    state.draft.contactPhone = phone || null;

    try {
      const current = (state.user?.prefs ?? {}) as Record<string, any>;
      const merged = {
        ...current,
        host: name,
        contactPhone: phone || null,
        avatarIcon: state.draft.avatarIcon || "initials",
        palette: state.draft.palette,
        vibe: state.draft.vibe,
        styleDNA: state.draft.styleDNA,
      };
      await api("/auth/me/prefs", { method: "PUT", body: merged });
      if (state.user) {
        state.user.prefs = merged;
        state.user.name = name;
      }
      toast("Identité enregistrée");
    } catch (err: any) { toast(err.message); }
    return renderFn();
  }

  // Changement de mot de passe
  if (el("#pf-change-pwd-btn")) {
    const oldPwd = ($("#pf-old-pwd") as HTMLInputElement)?.value || "";
    const newPwd = ($("#pf-new-pwd") as HTMLInputElement)?.value || "";
    const confirmPwd = ($("#pf-confirm-pwd") as HTMLInputElement)?.value || "";

    if (!oldPwd) {
      state.changePasswordState = { oldPassword: "", newPassword: "", confirmPassword: "", busy: false, error: "Veuillez saisir votre mot de passe actuel.", success: null };
      return renderFn();
    }
    if (newPwd.length < 8) {
      state.changePasswordState = { oldPassword: "", newPassword: "", confirmPassword: "", busy: false, error: "Le nouveau mot de passe doit comporter au moins 8 caractères.", success: null };
      return renderFn();
    }
    if (newPwd !== confirmPwd) {
      state.changePasswordState = { oldPassword: "", newPassword: "", confirmPassword: "", busy: false, error: "Les deux nouveaux mots de passe ne correspondent pas.", success: null };
      return renderFn();
    }

    state.changePasswordState = { oldPassword: oldPwd, newPassword: newPwd, confirmPassword: confirmPwd, busy: true, error: null, success: null };
    renderFn();

    try {
      // Le serveur ferme toutes les sessions ouvertes avant le changement : on garde celle-ci
      // ouverte avec le jeton neuf qu'il renvoie.
      const out = await api<{ token?: string }>("/auth/me/password", { method: "PUT", body: { oldPassword: oldPwd, newPassword: newPwd } });
      if (out.token) setAuthToken(out.token);
      state.changePasswordState = { oldPassword: "", newPassword: "", confirmPassword: "", busy: false, error: null, success: "Mot de passe mis à jour avec succès." };
      toast("Mot de passe mis à jour");
    } catch (err: any) {
      state.changePasswordState = { oldPassword: "", newPassword: "", confirmPassword: "", busy: false, error: err.message || "Erreur de mise à jour", success: null };
    }
    return renderFn();
  }


  if ((n = el("[data-fx]"))) { return runFx(p, n.dataset.fx!); }
  if ((n = el("[data-regen-image]"))) {
    // Une seule photo refaite, sans toucher aux textes (backend : regenerate "image:<clé>").
    if (!p || state.fxBusy) return;
    const key = n.dataset.regenImage!;
    state.fxBusy = `image:${key}`; renderFn();
    try {
      const wasPresent = !!p.modules.images?.[key];
      const updated = await api<Project>(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: `image:${key}` } });
      replaceProject(updated);
      if (updated.modules.images?.[key]) {
        toast(wasPresent ? "Nouvelle photo générée" : "Photo générée avec succès");
      } else {
        toast("La génération a échoué (quota de l'API Gemini dépassé ou désactivée)");
      }
    } catch (err: any) {
      toast(err instanceof ApiError && err.status === 402 ? "Débloque ce projet pour continuer" : err.message || "Une erreur est survenue");
    } finally { state.fxBusy = null; renderFn(); }
    return;
  }
  if ((n = el("[data-tab]"))) { state.tab = n.dataset.tab!; state.flash = null; return renderFn(); }
  if ((n = el("[data-pal]"))) {
    if (!p) return;
    try { replaceProject(await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: [{ op: "setPalette", value: n.dataset.pal as PaletteKey }] } })); toast("Palette mise à jour partout"); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-copy]"))) {
    // innerText garde les retours à la ligne entre paragraphes (lettre, étude de cas).
    const src = document.getElementById(n.dataset.copy!)!;
    navigator.clipboard?.writeText(src.innerText || src.textContent || "");
    return toast(n.dataset.copyToast || "Copié, colle-le dans WhatsApp");
  }
  if ((n = el("[data-ai]"))) { const f = $("#ai-in") as HTMLInputElement | null; if (f) f.value = n.dataset.ai!; return sendAI(); }
  if ((n = el("[data-prod-del]"))) {
    if (!p) return;
    const ix = Number(n.dataset.prodDel);
    const list = (p.modules.products?.products || []).filter((_: any, i: number) => i !== ix);
    if (!list.length) return toast("Garde au moins une pièce dans ta collection");
    try {
      replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { brandProducts: list } }));
      toast("Pièce retirée");
    } catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-next-create]"))) {
    if (!p) return;
    try {
      replaceProject(await api<Project>(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: n.dataset.nextCreate } }));
    } catch (err: any) {
      toast(err instanceof ApiError && err.status === 402 ? "Débloque ce projet pour continuer" : err.message);
    }
    return renderFn();
  }
  if ((n = el("[data-restore]"))) {
    if (!p) return;
    try { replaceProject(await api<Project>(`/projects/${p.id}/restore`, { method: "POST", body: { versionId: n.dataset.restore } })); toast("Version restaurée"); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-note-del]"))) {
    if (!p) return;
    const notes = p.notes.filter(x => x.id !== n!.dataset.noteDel);
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { notes } })); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-admin-confirm]"))) {
    try {
      await api(`/admin/paiements/${n.dataset.adminConfirm}/confirmer`, { method: "POST", body: { outcome: n.dataset.outcome } });
      await loadAdminPending();
    } catch (err: any) { toast(err.message); }
    return;
  }
  if ((n = el("[data-act]"))) {
    const a = n.dataset.act;
    if (a === "clear-proj-search") {
      const input = document.getElementById("proj-search-input") as HTMLInputElement | null;
      if (input) {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      }
      return;
    }
    if (a === "logout") {
      e.preventDefault();
      forgetDeviceData();
      state.user = null; state.projects = []; state.projectsLoaded = false; state.current = null;
      return go("landing");
    }
    if (a === "account-delete-start") { state.accountDelete = { password: "", confirming: true, busy: false, error: null }; return renderFn(); }
    if (a === "account-delete-cancel") { state.accountDelete = { password: "", confirming: false, busy: false, error: null }; return renderFn(); }
    if (a === "account-delete-confirm") {
      const password = ($("#ad-pass") as HTMLInputElement).value;
      if (!password) { state.accountDelete.error = "Entre ton mot de passe."; return renderFn(); }
      state.accountDelete.busy = true; state.accountDelete.error = null; renderFn();
      try {
        await api("/auth/me", { method: "DELETE", body: { password } });
        forgetDeviceData();
        state.user = null; state.projects = []; state.projectsLoaded = false; state.current = null;
        state.accountDelete = { password: "", confirming: false, busy: false, error: null };
        toast("Compte supprimé");
        return go("landing");
      } catch (err: any) {
        state.accountDelete.busy = false; state.accountDelete.error = err.message || "Une erreur est survenue";
        return renderFn();
      }
    }
    if (a === "ai-send") return sendAI();
    if (a === "toggle-ask") { state.askOpen = !state.askOpen; renderFn(); if (state.askOpen) ($("#ai-in") as HTMLInputElement | null)?.focus(); return; }
    if (a === "pick-name") {
      if (!p) return;
      try { replaceProject(await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: [{ op: "setTitle", value: n.dataset.name }] } })); toast("Marque renommée : " + n.dataset.name); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "pick-logo") {
      if (!p) return;
      try { replaceProject(await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: [{ op: "setLogo", value: n.dataset.logo }] } })); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    // Parcours guidé d'un projet (lib/guide.ts).
    if (a === "guide-next" || a === "guide-prev" || a === "guide-all" || a === "guide-resume" || a === "guide-go") {
      if (!p) return;
      const total = STEPS.length, i = guideIndex(p) ?? 0;
      if (a === "guide-resume") { state.tab = ""; return setGuide(p, 0); }
      if (a === "guide-all") { state.tab = ZONES[0]![0]; return setGuide(p, -1); }
      if (a === "guide-prev") return setGuide(p, Math.max(0, i - 1));
      if (a === "guide-go") {
        const to = Number(n.dataset.i);
        return Number.isInteger(to) && to >= 0 && to < total ? setGuide(p, to) : undefined;
      }
      if (i + 1 >= total) {
        state.tab = ZONES[0]![0];
        toast("C'est fait. Tout ton projet t'attend dans les onglets.");
        return setGuide(p, total);
      }
      haptic(10);
      return setGuide(p, i + 1);
    }
    if (a === "open-share-hub") {
      haptic(15);
      const projId = n.dataset.projId;
      const targetProj = projId ? state.projects.find(x => x.id === projId) : p;
      state.shareModalProject = targetProj || p || null;
      return renderFn();
    }
    if (a === "close-share-modal") {
      haptic(10);
      state.shareModalProject = null;
      return renderFn();
    }
    if (a === "native-share") {
      haptic(15);
      const pr = state.shareModalProject || p;
      if (pr) {
        const text = buildWhatsAppMessage(pr);
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          navigator.share({ title: pr.title, text }).catch(() => {});
        } else {
          openWhatsAppDirect(pr);
        }
      }
      return;
    }
    if (a === "copy-wa-text") {
      haptic(15);
      if (state.shareModalProject) await copyWhatsAppText(state.shareModalProject);
      return;
    }
    if (a === "open-wa-direct") {
      haptic(15);
      if (state.shareModalProject) openWhatsAppDirect(state.shareModalProject);
      return;
    }
    if (a === "export-story-916") {
      haptic(20);
      const pr = state.shareModalProject || p;
      if (pr) await exportStoryImage(pr);
      return;
    }
    if (a === "delete-project") {
      const projId = n.dataset.projId;
      const projTitle = n.dataset.projTitle || "ce projet";
      if (!projId) return;
      if (!confirm(`Es-tu sûre de vouloir supprimer « ${projTitle} » ? Cette action est irréversible.`)) return;
      const ok = await removeProject(projId);
      if (ok) toast("Projet supprimé définitivement.");
      return;
    }
    if (a === "delete-current-project") {
      const pr = cur();
      if (!pr) return;
      if (!confirm(`Es-tu sûre de vouloir supprimer définitivement le projet « ${pr.title} » ? Cette action est irréversible.`)) return;
      const ok = await removeProject(pr.id);
      if (ok) toast("Projet supprimé définitivement.");
      return;
    }
    if (a === "go-back") {
      const fallback = n.dataset.backTo || "dashboard";
      if (window.history.length > 1) {
        window.history.back();
      } else {
        go(fallback);
      }
      return;
    }
    if (a === "install-pwa") {
      await promptPwaInstall();
      return;
    }
    if (a === "close-pwa-modal") {
      state.pwaIosModalOpen = false;
      return renderFn();
    }
    if (a === "copy-ref-link") {
      const input = document.getElementById("ref-link-input") as HTMLInputElement | null;
      if (input && navigator.clipboard) {
        await navigator.clipboard.writeText(input.value);
        toast("Lien de parrainage copié dans le presse-papier.");
      }
      return;
    }
    if (a === "share-ref-wa") {
      if (!state.referral) return toast("Ton lien se prépare, réessaie dans un instant.");
      const refLink = referralLink(state.referral.code);
      const waMsg = `Coucou ! Je crée ma marque avec Wura : le nom, le logo, les prix, les photos et une boutique à partager sur WhatsApp.\n\nInscris-toi avec mon lien : ${refLink}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(waMsg)}`, "_blank");
      return;
    }
    if (a === "tt-down") return document.getElementById("tt-suite")?.scrollIntoView({ behavior: "smooth" });
    if (a === "cam-ok") return (document.activeElement as HTMLElement | null)?.blur();
    if (a === "voice-input") {
      const targetId = n.dataset.target || "mir-input";
      toggleVoiceInput(targetId, n);
      return;
    }
    if (a === "feedback-open" || a === "feedback-again") { resetFeedback(true); return renderFn(); }
    if (a === "feedback-close") { state.feedback.open = false; return renderFn(); }
    if (a === "feedback-shot-clear") { state.feedback.screenshot = null; return renderFn(); }
    if (a === "feedback-send") return submitFeedback();
    if (a === "mission-code") return setMissionCode();
    if (a === "adm-feedback-toggle" || a === "adm-budget-save" || a === "adm-budget-month-save" || a === "adm-budget-user-save") {
      const num = (sel: string) => Number(($(sel) as HTMLInputElement | null)?.value);
      const body = a === "adm-feedback-toggle" ? { feedbackOpen: !state.adminSettings?.feedbackOpen }
        : a === "adm-budget-user-save" ? { aiUserBudgetUsd: num("#adm-budget-user"), aiUserBudgetSince: ($("#adm-budget-since") as HTMLInputElement | null)?.value ?? "" }
        : a === "adm-budget-save" ? { aiDailyBudgetUsd: Number(($("#adm-budget") as HTMLInputElement | null)?.value) }
        : { aiMonthlyBudgetUsd: Number(($("#adm-budget-month") as HTMLInputElement | null)?.value) };
      try { state.adminSettings = await api("/admin/reglages", { method: "PUT", body }); toast("Réglage enregistré"); await loadAdminService(); }
      catch (err: any) { toast(err.message); }
      return;
    }
    if (a === "adm-export-csv") return exportFeedbackCsv();
    if (a === "mission-clear") return clearMissionCode();
    if (a === "toggle-side") return toggleSide();
    if (a === "toggle-theme") {
      toggleTheme();
      return renderFn();
    }
    if (a === "export-pdf") {
      if (p) exportProjectPdf(p);
      return;
    }
    if (a === "open-quote-modal") {
      state.quoteModalOpen = true;
      state.quoteModalProject = p || null;
      return renderFn();
    }
    if (a === "close-quote-modal") {
      state.quoteModalOpen = false;
      state.quoteModalProject = null;
      return renderFn();
    }
    if (a === "set-quote-kind") {
      const kind = (n.dataset.kind as any) || "quote";
      const targetProj = state.quoteModalProject || p;
      if (targetProj) {
        const cfg = defaultQuoteConfig(targetProj, kind);
        const adv = $("#quote-advance-pct") as HTMLSelectElement | null;
        if (adv) adv.value = String(cfg.advancePct);
        const notes = $("#quote-notes") as HTMLTextAreaElement | null;
        if (notes) notes.value = cfg.notes;
        document.querySelectorAll("[data-act='set-quote-kind']").forEach(btn => {
          if ((btn as HTMLElement).dataset.kind === kind) {
            btn.classList.remove("ghost");
          } else {
            btn.classList.add("ghost");
          }
        });
      }
      return;
    }
    if (a === "print-quote-pdf" || a === "share-quote-wa") {
      const targetProj = state.quoteModalProject || p;
      if (!targetProj) return toast("Aucun projet sélectionné");

      const kindBtn = document.querySelector("[data-act='set-quote-kind']:not(.ghost)") as HTMLElement | null;
      const kind = ((kindBtn?.dataset.kind) as "quote" | "receipt") || "quote";
      const clientName = ($("#quote-client-name") as HTMLInputElement | null)?.value.trim() || "Mme Client(e)";
      const clientPhone = ($("#quote-client-phone") as HTMLInputElement | null)?.value.trim() || "";
      const advancePct = Number(($("#quote-advance-pct") as HTMLSelectElement | null)?.value || (kind === "receipt" ? 100 : 50));
      const momoNumber = ($("#quote-momo-phone") as HTMLInputElement | null)?.value.trim() || (targetProj.contactPhone || "");
      const notes = ($("#quote-notes") as HTMLTextAreaElement | null)?.value.trim() || "";

      const nameInps = Array.from(document.querySelectorAll(".quote-item-name")) as HTMLInputElement[];
      const qtyInps = Array.from(document.querySelectorAll(".quote-item-qty")) as HTMLInputElement[];
      const priceInps = Array.from(document.querySelectorAll(".quote-item-price")) as HTMLInputElement[];

      const items = nameInps.map((nameInp, i) => ({
        name: nameInp.value.trim() || "Prestation",
        qty: Math.max(1, Number(qtyInps[i]?.value) || 1),
        price: Math.max(0, Number(priceInps[i]?.value) || 0),
      })).filter(it => it.price > 0 || it.name);

      const cfg: QuoteConfig = {
        kind,
        ref: `${kind === "quote" ? "DEV" : "REC"}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toISOString().split("T")[0]!,
        clientName,
        clientPhone,
        clientCity: targetProj.place || "Cotonou",
        items: items.length > 0 ? items : [{ name: "Création / Prestation", qty: 1, price: 15000 }],
        advancePct,
        momoNumber,
        momoName: targetProj.title,
        notes,
      };

      if (a === "print-quote-pdf") {
        state.quoteModalOpen = false;
        renderFn();
        exportQuotePdf(targetProj, cfg);
        toast("PDF officiel généré et prêt à imprimer");
        return;
      }

      if (a === "share-quote-wa") {
        const waText = formatQuoteWhatsApp(targetProj, cfg);
        if (navigator.clipboard) await navigator.clipboard.writeText(waText);
        toast("Récapitulatif WhatsApp copié !");
        const clientWa = clientPhone.replace(/[^0-9]/g, "");
        const waUrl = clientWa.length >= 8
          ? `https://wa.me/${clientWa}?text=${encodeURIComponent(waText)}`
          : `https://wa.me/?text=${encodeURIComponent(waText)}`;
        window.open(waUrl, "_blank");
        return;
      }
    }
    if (a === "share-storefront") {
      // Vitrine publique : le partage du téléphone (WhatsApp, Instagram...) s'il existe, sinon
      // le lien copié. Une annulation du partage n'est pas une erreur.
      const url = n.dataset.url || location.href, title = n.dataset.title || "Boutique";
      if ((navigator as any).share) {
        try { await (navigator as any).share({ title, text: `Découvre ${title}`, url }); } catch {}
        return;
      }
      try { await navigator.clipboard.writeText(url); toast("Lien de la boutique copié"); } catch { toast(url); }
      return;
    }
    if (a === "copy-link-in-bio") {
      const url = n.dataset.url || "";
      if (!url) return toast("Le lien de ta boutique n'est pas encore prêt. Rouvre le projet dans un instant.");
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      return toast("Lien de ta boutique copié ! Colle-le dans ta bio.");
    }
    if (a === "save-contact-phone") {
      if (!p) return;
      const inp = $("#brand-contact-phone") as HTMLInputElement | null;
      const contactPhone = inp?.value.trim() || null;
      try {
        replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { contactPhone } }));
        toast("Numéro WhatsApp commercial enregistré !");
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "duplicate-project") {
      if (!p) return;
      toast("Duplication de ton projet en cours…");
      try {
        const cloneTitle = `${p.title} (Copie)`;
        const clone = await api<Project>("/projects", {
          method: "POST",
          body: {
            text: `Duplication du projet : ${p.title}`,
            overrides: { title: cloneTitle, type: p.type, palette: p.palette, vibe: p.vibe, styleDNA: p.styleDNA, place: p.place, contactPhone: p.contactPhone },
          },
        });
        state.projects.unshift(clone);
        state.current = clone.id;
        go("project", ZONES[0]![0]);
        toast("Projet dupliqué avec succès");
      } catch (err: any) {
        toast(err.message || "Impossible de dupliquer le projet");
      }
      return;
    }
    if (a === "copy-link") {
      const url = publicLink(p!);
      if (!url) return toast("Le lien de ta page n'est pas encore prêt. Rouvre le projet dans un instant.");
      navigator.clipboard?.writeText(url);
      return toast("Lien copié dans le presse-papier");
    }
    if (a === "download-logo") {
      if (!p) return;
      const P = PALETTES[p.palette];
      const visual = p.modules.visual;
      const svg = logoCard(p.title, P.c, visual?.logo || "wordmark", 600, await inlinePhoto(photoUrl(p, "brand")));
      const b = new Blob([svg], { type: "image/svg+xml" });
      const u = URL.createObjectURL(b), l = document.createElement("a");
      l.href = u; l.download = `logo-${p.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}.svg`; l.click(); URL.revokeObjectURL(u);
      return toast("Logo téléchargé (SVG)");
    }
    if (a === "add-product") {
      if (!p) return;
      const nameInp = $("#new-prod-name") as HTMLInputElement | null;
      const priceInp = $("#new-prod-price") as HTMLInputElement | null;
      const name = nameInp?.value.trim();
      const price = Number(priceInp?.value);
      if (!name) return toast("Écris le nom de la pièce");
      if (!price || price < 100) return toast("Renseigne un prix valide en FCFA");
      const list = [...(p.modules.products?.products || []), { name, price, note: "" }];
      try {
        replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { brandProducts: list } }));
        if (nameInp) nameInp.value = "";
        if (priceInp) priceInp.value = "";
        toast("Pièce ajoutée à la collection");
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "toggle-period") { state.checkout.period = n.dataset.period as any; return renderFn(); }
    if (a === "choose-plan") {
      state.checkout = {
        kind: "subscription", planCode: "creator", period: (n.dataset.period as any) || state.checkout.period,
        projectId: null, projectTitle: null,
        method: null, paymentId: null, amountFcfa: null, redirectUrl: null, instructions: null, status: null,
        busy: false, error: null,
      };
      return go("checkout");
    }
    if (a === "unlock-project") {
      if (!p) return;
      state.checkout = {
        kind: "project", planCode: null, period: state.checkout.period,
        projectId: p.id, projectTitle: p.title,
        method: null, paymentId: null, amountFcfa: p.access?.priceFcfa ?? null, redirectUrl: null, instructions: null, status: null,
        busy: false, error: null,
      };
      return go("checkout");
    }
    if (a === "start-checkout") {
      if (!state.checkout.method) return toast("Choisis un moyen de paiement");
      state.checkout.busy = true; renderFn();
      try {
        const out = await api<{ paymentId: string; amountFcfa: number; status: string; redirectUrl: string | null; instructions: string | null }>(
          "/billing/checkout", {
            method: "POST",
            body: state.checkout.kind === "subscription"
              ? { kind: "subscription", planCode: state.checkout.planCode, period: state.checkout.period, method: state.checkout.method }
              : { kind: "project", projectId: state.checkout.projectId, method: state.checkout.method },
          });
        state.checkout = { ...state.checkout, ...out, busy: false };

        if (state.pricingConfig?.paymentProvider === "kkiapay") {
          const cfg = state.pricingConfig;
          openKkiapayPayment({
            amountFcfa: out.amountFcfa,
            paymentId: out.paymentId,
            apiKey: cfg.kkiapayPublicKey || "test_pub_key",
            sandbox: !!cfg.kkiapaySandbox,
            email: state.user?.email,
            name: state.user?.name,
            reason: state.checkout.kind === "subscription" ? "Abonnement Wura Créatrice" : `Déblocage Wura « ${state.checkout.projectTitle || "Projet"} »`,
            onSuccess: async (transactionId: string) => {
              toast("Paiement reçu ! Validation en cours…");
              try {
                await api("/billing/kkiapay/verify", {
                  method: "POST",
                  body: { paymentId: out.paymentId, transactionId },
                });
                await loadBillingState();
                if (state.checkout.kind === "project" && state.checkout.projectId) {
                  replaceProject(await api<Project>(`/projects/${state.checkout.projectId}`));
                }
                playSuccess();
                go("checkout-success");
              } catch (err: any) {
                toast(err.message || "Erreur de validation");
                renderFn();
              }
            },
            onFailed: (err: any) => {
              state.checkout.busy = false;
              toast(err?.message || "Paiement KKiaPay annulé ou interrompu");
              renderFn();
            },
          });
          return;
        }

        if (out.redirectUrl) window.location.href = out.redirectUrl; else renderFn();
      } catch (err: any) { state.checkout.busy = false; toast(err.message); renderFn(); }
      return;
    }
    if (a === "momo-mark-sent") {
      const reference = ($("#momo-ref") as HTMLInputElement | null)?.value.trim() || undefined;
      state.checkout.busy = true; renderFn();
      try {
        await api("/billing/momo/mark-sent", { method: "POST", body: { paymentId: state.checkout.paymentId, reference } });
        state.checkout.status = "processing"; state.checkout.busy = false;
      } catch (err: any) { state.checkout.busy = false; toast(err.message); }
      return renderFn();
    }
    if (a === "dev-resolve") {
      try {
        const out = await api<{ status: string }>("/billing/_dev/resolve", {
          method: "POST", body: { paymentId: state.checkout.paymentId, outcome: n.dataset.outcome },
        });
        await loadBillingState();
        // Un projet débloqué revient complet : on le recharge avant de l'afficher, la copie en
        // mémoire est la version expurgée reçue avant paiement.
        if (state.checkout.kind === "project" && state.checkout.projectId)
          replaceProject(await api<Project>(`/projects/${state.checkout.projectId}`));
        return go(out.status === "successful" ? "checkout-success" : "checkout-failure");
      } catch (err: any) { toast(err.message); return renderFn(); }
    }
    if (a === "retry-checkout") { return go("checkout"); }
    if (a === "change-method") { state.checkout.method = null; return go("checkout"); }
    if (a === "board-add-note") {
      if (!p) return;
      const c = PALETTES[p.palette].c;
      const boardRect = document.getElementById("board-notes")?.getBoundingClientRect();
      // x/y sont un % du conteneur, mais .board-note a une largeur fixe (170px, voir styles.css) :
      // sur un conteneur étroit (téléphone), un % de gauche trop grand pousse la note hors du
      // conteneur, donc hors de la page (débordement horizontal). On plafonne au % qui laisse
      // toujours la note entière dans le conteneur, quelle que soit sa largeur réelle.
      const maxX = boardRect ? Math.max(0, 100 - (NOTE_W / boardRect.width) * 100) : 68;
      const maxY = boardRect ? Math.max(0, 100 - (NOTE_H / boardRect.height) * 100) : 58;
      const note: BoardNote = {
        id: Math.random().toString(36).slice(2, 10), text: "",
        x: Math.min(maxX, 8 + Math.random() * 60), y: Math.min(maxY, 8 + Math.random() * 50),
        color: [c[0], c[1], isDarkTheme() ? "#241A1E" : "#FAF5F2"][p.notes.length % 3]!,
      };
      try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { notes: [...p.notes, note] } })); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "board-create") {
      if (!p) return;
      try {
        const out = await api<{ reply: string; focus: string | null; project: Project }>(`/projects/${p.id}/ask`, {
          method: "POST", body: { message: "Propose de nouvelles créations qui prolongent ce qui existe déjà sur ce projet, cohérentes avec le reste." },
        });
        replaceProject(out.project);
        if (out.focus && ZONES.some(z => z[0] === out.focus)) state.tab = out.focus;
        toast(out.reply);
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
  }
});

document.addEventListener("change", async e => {
  const p = cur();
  const target = e.target as HTMLElement;
  // Vraie photo d'un produit de la vitrine : réduite comme les autres photos envoyées.
  const prodPhoto = target.closest("[data-prod-photo]") as HTMLInputElement | null;
  if (prodPhoto && p) {
    const file = prodPhoto.files?.[0];
    prodPhoto.value = "";
    if (!file) return;
    try {
      const uri = await readPhotoFile(file);
      replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { productPhoto: { name: prodPhoto.dataset.prodPhoto, photo: uri } } }));
      toast("Photo ajoutée à ta vitrine");
    } catch (err: any) { toast(userFriendlyMessage(err)); }
    return renderFn();
  }
  const missionStep = target.closest("[data-mission-step]") as HTMLInputElement | null;
  if (missionStep) return toggleMissionStep(Number(missionStep.dataset.missionStep), missionStep.checked);
  if (target.id === "fb-step") {
    const v = (target as HTMLSelectElement).value;
    state.feedback.step = v ? Number(v) : null;
    return;
  }
  if (target.id === "fb-shot") {
    const input = target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try { state.feedback.screenshot = await readPhotoFile(file, SCREENSHOT_MAX); state.feedback.error = null; }
    catch (err: any) { state.feedback.error = err.message || "Capture illisible"; }
    return renderFn();
  }
  // Upload photo de profil
  const avatarInput = target.closest("#pf-avatar-input") as HTMLInputElement | null;
  if (avatarInput) {
    const file = avatarInput.files?.[0];
    avatarInput.value = "";
    if (!file) return;
    try {
      const uri = await readAvatarFile(file);
      if (state.user) {
        const curPrefs = (state.user.prefs ?? {}) as Record<string, any>;
        const merged = { ...curPrefs, avatarPhoto: uri };
        await api("/auth/me/prefs", { method: "PUT", body: merged });
        state.user.prefs = merged;
      }
      // Affichée seulement une fois enregistrée : sinon elle apparaissait, puis disparaissait
      // au prochain chargement si le serveur l'avait refusée.
      state.draft.avatarPhoto = uri;
      toast("Photo de profil mise à jour");
    } catch (err: any) {
      toast(userFriendlyMessage(err) || "Photo illisible");
    }
    return renderFn();
  }
  const c = target.closest("[data-check]") as HTMLInputElement | null;
  if (c && p) {
    const key = c.dataset.check!, val = c.checked;
    p.checked[key] = val; renderFn();
    if (val) playSuccess();
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { checked: { [key]: val } } })); renderFn(); }
    catch (err: any) { toast(err.message); }
    return;
  }
  const fld = target.closest("[data-field]") as HTMLInputElement | null;
  if (fld && p) {
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { [fld.dataset.field!]: fld.value } })); renderFn(); toast("Enregistré"); }
    catch (err: any) { toast(err.message); renderFn(); }
    return;
  }
  const note = target.closest("[data-note-text]") as HTMLTextAreaElement | null;
  if (note && p) {
    const id = note.dataset.noteText!;
    const notes = p.notes.map(x => x.id === id ? { ...x, text: note.value } : x);
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { notes } })); }
    catch (err: any) { toast(err.message); }
    return;
  }
  const pf = target.closest("[data-prod-field]") as HTMLInputElement | null;
  if (pf && p) {
    const ix = Number(pf.dataset.prodIdx);
    const field = pf.dataset.prodField as "name" | "price";
    const list = [...(p.modules.products?.products || [])];
    if (list[ix]) {
      if (field === "name") {
        const val = pf.value.trim();
        if (!val) return toast("Le nom ne peut pas être vide");
        list[ix] = { ...list[ix], name: val };
      } else {
        const val = Number(pf.value);
        if (!val || val < 100) return toast("Prix invalide en FCFA");
        list[ix] = { ...list[ix], price: Math.round(val / 100) * 100 };
      }
      try {
        replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { brandProducts: list } }));
        toast("Enregistré");
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
  }
});

document.addEventListener("input", e => {
  const target = e.target as HTMLElement;
  if (target.id === "fb-message") { state.feedback.message = (target as HTMLTextAreaElement).value; return; }
  if (target.id === "fb-code") { state.feedback.code = (target as HTMLInputElement).value; return; }
  if (target.id === "adm-del-email" && state.adminDelete) { state.adminDelete.email = (target as HTMLInputElement).value; return; }
  if (target.id === "mir-input") {
    const ta = target as HTMLTextAreaElement;
    // Gardé à chaque frappe : un nouveau rendu ne doit pas effacer ce qui est tapé.
    state.draft.text = ta.value;
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
    return;
  }
  if ((target as HTMLElement).id === "proj-search-input") {
    const val = (target as HTMLInputElement).value.toLowerCase().trim();
    const clearBtn = document.getElementById("proj-search-clear");
    const feedbackEl = document.getElementById("proj-search-feedback");
    const emptyEl = document.getElementById("proj-search-empty");
    if (clearBtn) clearBtn.style.display = val ? "block" : "none";

    const cards = document.querySelectorAll<HTMLElement>(".editorial-proj-grid .editorial-proj-card");
    let matchCount = 0;
    cards.forEach(card => {
      const text = (card.dataset.searchContent || card.textContent || "").toLowerCase();
      const matches = !val || text.includes(val);
      card.style.display = matches ? "" : "none";
      if (matches) matchCount++;
    });

    if (emptyEl) emptyEl.style.display = (cards.length > 0 && matchCount === 0) ? "block" : "none";
    if (feedbackEl) {
      if (val) {
        feedbackEl.style.display = "block";
        feedbackEl.textContent = `${matchCount} création${matchCount > 1 ? "s" : ""} trouvée${matchCount > 1 ? "s" : ""}`;
      } else {
        feedbackEl.style.display = "none";
      }
    }
    return;
  }
  if ((target as HTMLElement).id === "f-title") state.draft.title = (target as HTMLInputElement).value;
});

/* ---------- CREATIVE BOARD : notes déplaçables ---------- */
let dragNote: { id: string; el: HTMLElement; board: HTMLElement } | null = null;
document.addEventListener("pointerdown", e => {
  const handle = (e.target as HTMLElement).closest("[data-note-drag]") as HTMLElement | null;
  if (!handle) return;
  const card = handle.closest(".board-note") as HTMLElement | null;
  const board = document.getElementById("board-notes");
  if (!card || !board) return;
  handle.setPointerCapture(e.pointerId);
  dragNote = { id: handle.dataset.noteDrag!, el: card, board };
  card.classList.add("dragging");
});
document.addEventListener("pointermove", e => {
  if (!dragNote) return;
  const r = dragNote.board.getBoundingClientRect();
  const maxX = Math.max(0, 100 - (NOTE_W / r.width) * 100), maxY = Math.max(0, 100 - (NOTE_H / r.height) * 100);
  const x = Math.min(maxX, Math.max(0, ((e.clientX - r.left) / r.width) * 100 - 6));
  const y = Math.min(maxY, Math.max(0, ((e.clientY - r.top) / r.height) * 100 - 4));
  dragNote.el.style.left = `${x}%`; dragNote.el.style.top = `${y}%`;
});
document.addEventListener("pointerup", async () => {
  if (!dragNote) return;
  const { id, el } = dragNote; dragNote = null; el.classList.remove("dragging");
  const p = cur(); if (!p) return;
  const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
  const notes = p.notes.map(n => n.id === id ? { ...n, x, y } : n);
  try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { notes } })); }
  catch (err: any) { toast(err.message); renderFn(); }
});

document.addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.target as HTMLElement).id === "fb-code") { e.preventDefault(); setMissionCode(); return; }
  if (e.key === "Escape" && (state.quoteModalOpen || state.shareModalProject || state.feedback.open)) {
    state.feedback.open = false;
    state.quoteModalOpen = false;
    state.quoteModalProject = null;
    state.shareModalProject = null;
    return renderFn();
  }
  const target = e.target as HTMLElement;
  if (e.key === "Escape" && target.id === "proj-search-input") {
    (target as HTMLInputElement).value = "";
    target.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  if (e.key === "Enter" && target.id === "ai-in") { e.preventDefault(); sendAI(); }
  if (e.key === "Enter" && ["au-email", "au-pass", "au-name"].includes(target.id)) {
    e.preventDefault();
    (document.getElementById("au-submit") ?? document.getElementById("au-forgot-submit") as HTMLElement | null)?.click();
  }
  if (e.key === "Enter" && target.id === "au-verify-code") {
    e.preventDefault();
    (document.getElementById("au-verify-submit") as HTMLElement | null)?.click();
  }
  if (e.key === "Enter" && target.id === "rp-pass") { e.preventDefault(); (document.getElementById("rp-submit") as HTMLElement | null)?.click(); }
});

/* « Mon avis » s'efface quand on fait défiler vers le bas (on lit, il ne doit rien cacher) et
   revient dès qu'on remonte ou qu'on s'arrête en haut de page. Sur la classe du body : le
   bouton est recréé à chaque rendu. */
let lastScrollY = 0;
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  document.body.classList.toggle("fb-down", y > lastScrollY && y > 80);
  lastScrollY = y;
}, { passive: true });
