import { api, ApiError, setAuthToken, authToken, forgetDeviceData, userFriendlyMessage } from "./lib/api";
import type { GuestStatus, PaletteKey, Project, ProfileTab, StudioId } from "./types";
import { invitationCard, logoCard } from "./lib/cards";
import { photoUrl, inlinePhoto, type PhotoField } from "./lib/photo";
import { readPhotoFile, readAvatarFile } from "./lib/photoInput";
import { invitationView } from "./lib/invitation";
import { state, $, cur, go, esc, toast, zonesOf, replaceProject, removeProject, renderFn, loadBillingState, loadAdminPending, loadAdminFeedback, loadAdminAccounts, loadAdminService, resetDraft, referralLink } from "./state";
import { runFx } from "./fx";
import { submitAuth, submitForgotPassword, submitVerifyEmail, resendVerificationCode } from "./views/auth";
import { submitCreate, submitIdea } from "./views/create";
import { submitCreateBeauty, stepsFor } from "./views/createBeautyWizard";
import { submitPublicRsvp } from "./views/public";
import { submitInviteRsvp } from "./views/invite";
import { submitResetPassword } from "./views/reset-password";
import type { PaymentMethod, BoardNote } from "./types";
import { PALETTES, DEFAULT_CEREMONY_TEMPS, fcfa } from "./lib/palettes";
import { exportToWord } from "./lib/wordExport";
import { cvContact, saveCvContact, type CvContact } from "./panels/tech";
import { copyWhatsAppText, openWhatsAppDirect, exportStoryImage, buildWhatsAppMessage } from "./lib/shareHub";
import { promptPwaInstall } from "./lib/pwa";
import { toggleVoiceInput } from "./lib/voiceInput";
import { toggleTheme, setTheme, getThemeDef, isDarkTheme, type ThemeId } from "./lib/theme";
import { exportProjectPdf } from "./lib/pdfExport";
import { exportQuotePdf, formatQuoteWhatsApp, defaultQuoteConfig, type QuoteConfig } from "./lib/quotePdf";
import { playSuccess, playTimerEnd, toggleSound } from "./lib/sound";
import { haptic } from "./lib/haptics";
import { openKkiapayPayment } from "./lib/kkiapay";
import { resetFeedback, submitFeedback, SCREENSHOT_MAX, setMissionCode, clearMissionCode, toggleMissionStep } from "./views/feedback";
import { exportFeedbackCsv } from "./lib/feedbackCsv";

// Doit rester cohérent avec .board-note (styles.css) : la note a une taille fixe en px alors
// que sa position (left/top) est un %, donc borner le % qu'on peut lui donner dépend de la
// largeur/hauteur réelle du conteneur, pas d'une constante à l'aveugle (voir board-add-note
// et le drag plus bas).
const NOTE_W = 170, NOTE_H = 130;

let pitchTimerInterval: any = null;
let pitchSecondsLeft = 120;
let pitchTimerRunning = false;

function formatPitchTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export async function sendAI(): Promise<void> {
  const inp = $("#ai-in") as HTMLInputElement | null; if (!inp) return;
  const txt = inp.value.trim(); if (!txt) return;
  const p = cur(); if (!p) return;
  state.askOpen = false; renderFn();
  try {
    const out = await api<{ reply: string; focus: string | null; project: Project }>(`/projects/${p.id}/ask`, { method: "POST", body: { message: txt } });
    replaceProject(out.project);
    if (out.focus && zonesOf(out.project).some(z => z[0] === out.focus)) state.tab = out.focus;
    renderFn(); toast(out.reply);
  } catch (err: any) { toast(err.message); renderFn(); }
}

document.addEventListener("click", async e => {
  const target = e.target as HTMLElement;
  const p = cur(), el = (t: string) => target.closest(t) as HTMLElement | null;
  if (target.id === "theme-modal-overlay") {
    state.themeModalOpen = false;
    return renderFn();
  }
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
  if (target.id === "studio-info-overlay" || target.classList?.contains("studio-info-backdrop")) {
    haptic(10);
    state.studioInfoModal = null;
    return renderFn();
  }
  if (target.id === "share-modal-overlay") {
    state.shareModalProject = null;
    return renderFn();
  }
  let n: HTMLElement | null;

  if ((n = el("[data-act='open-studio-info']"))) {
    haptic(15);
    const sId = n.dataset.studio as StudioId;
    if (sId) {
      state.studioInfoModal = sId;
      return renderFn();
    }
  }
  if ((n = el("[data-act='close-studio-info']"))) {
    haptic(10);
    state.studioInfoModal = null;
    return renderFn();
  }
  if ((n = el("[data-act='start-studio']"))) {
    haptic([20, 40, 20]);
    const studio = n.dataset.studio as any;
    const example = n.dataset.example;
    state.studioInfoModal = null;
    if (!authToken()) {
      state.authNext = "create";
      state.auth.mode = "register";
      state.auth.error = null;
      state.draft.studio = studio;
      if (example) state.draft.text = example;
      toast("Inscris-toi en 30 secondes pour créer ton projet");
      return go("auth");
    }
    state.draft = {
      ...state.draft, studio, type: null, text: example || "", title: "",
      beautyStep: 0, beautyFocus: ["peau"], peauChoisie: null, cheveuxType: null, objectifsChoisis: null,
      tempsMatin: null, tempsSoir: null, tempsCheveux: null, onglesForme: null, onglesEnvie: "", onglesPhoto: null, beautyDelegated: [],
      techPoste: "", techEntreprise: "", techTemps: null, techCapture: null, ceremonyTemps: [], date: "",
      budget: studio === "beauty" ? 25000 : state.draft.budget,
    };
    return go("create");
  }
  if ((n = el("[data-act='toggle-project-checklist']"))) {
    state.projectChecklistExpanded = !state.projectChecklistExpanded;
    return renderFn();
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
    if (dest === "create") resetDraft();
    return go(dest, dest === "project" ? state.tab : undefined);
  }
  if ((n = el("[data-open]"))) {
    haptic(10);
    state.current = n.dataset.open!;
    return go("project", n.dataset.tab || "apercu");
  }
  if ((n = el("[data-studio]"))) {
    const studio = n.dataset.studio as any;
    state.draft = {
      ...state.draft, studio, type: null, text: "", title: "",
      beautyStep: 0, beautyFocus: ["peau"], peauChoisie: null, cheveuxType: null, objectifsChoisis: null,
      tempsMatin: null, tempsSoir: null, tempsCheveux: null, onglesForme: null, onglesEnvie: "", onglesPhoto: null, beautyDelegated: [],
      techPoste: "", techEntreprise: "", techTemps: null, techCapture: null, ceremonyTemps: [], date: "",
      budget: studio === "beauty" ? 25000 : state.draft.budget,
    };
    return go("create");
  }
  if ((n = el("[data-hero]"))) { state.hero = n.dataset.hero as any; state.heroLock = true; return renderFn(); }
  if ((n = el("[data-pm]"))) { state.checkout.method = n.dataset.pm as PaymentMethod; return renderFn(); }
  if ((n = el("[data-type]"))) { state.draft.type = n.dataset.type!; state.draft.ceremonyTemps = []; return renderFn(); }
  if ((n = el("[data-ctemps]"))) {
    // Première touche : on part des temps par défaut de la cérémonie, déjà cochés à l'écran.
    const d = state.draft, id = n.dataset.ctemps!;
    const cur = d.ceremonyTemps.length ? d.ceremonyTemps : DEFAULT_CEREMONY_TEMPS[d.type ?? ""] ?? [];
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
    if (!next.length) return toast("Garde au moins un temps");
    d.ceremonyTemps = next; return renderFn();
  }
  if ((n = el("[data-format-lieu]"))) {
    const id = n.dataset.formatLieu!;
    state.draft.eventFormatLieu = state.draft.eventFormatLieu === id ? null : id;
    return renderFn();
  }
  if ((n = el("[data-share-msg]"))) {
    const id = n.dataset.shareMsg!;
    const text = document.getElementById(id)?.innerText || "";
    if (text) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    }
    return;
  }
  if ((n = el("[data-insp-filter]"))) {
    state.inspirationsFilter = n.dataset.inspFilter!;
    return renderFn();
  }
  if ((n = el("[data-help-cat]"))) {
    state.helpCategory = n.dataset.helpCat!;
    return renderFn();
  }
  if ((n = el("[data-faq-toggle]"))) {
    const fid = n.dataset.faqToggle!;
    state.openFaqId = state.openFaqId === fid ? null : fid;
    return renderFn();
  }
  if (target.id === "help-clear-search" || target.id === "help-reset-all") {
    state.helpSearch = "";
    state.helpCategory = "all";
    return renderFn();
  }
  if ((n = el("[data-use-template]"))) {
    state.draft.text = n.dataset.useTemplate!;
    go("create");
    toast("Modèle inspirant prêt ! Rends-le réel en un clic");
    return;
  }
  if ((n = el("[data-dna]"))) { state.draft.styleDNA = state.draft.styleDNA === n.dataset.dna ? null : n.dataset.dna!; return renderFn(); }
  if ((n = el("[data-wiz]"))) {
    const field = n.dataset.wiz! as keyof typeof state.draft, val = n.dataset.wizValue!;
    const delegatedFields = new Set(state.draft.beautyDelegated);
    if (field === "budget") {
      (state.draft as any).budget = Number(val);
    } else if (val === "tu-decides") {
      (state.draft as any)[field] = null;
      delegatedFields.add(field as string);
    } else {
      (state.draft as any)[field] = val === "je-ne-sais-pas" ? null : val;
      delegatedFields.delete(field as string);
    }
    state.draft.beautyDelegated = [...delegatedFields];
    return renderFn();
  }
  if ((n = el("[data-wiz-multi-field]"))) {
    const field = n.dataset.wizMultiField! as "objectifsChoisis" | "beautyFocus", v = n.dataset.wizMultiValue!;
    const cur = (state.draft[field] ?? []) as string[];
    const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
    // beautyFocus ne doit jamais rester vide, sinon aucun module ne serait généré : si tout
    // est décoché, on retombe sur "peau" plutôt que de bloquer le clic (moins déroutant
    // qu'une case qui refuse de se décocher).
    (state.draft as any)[field] = field === "beautyFocus" && next.length === 0 ? ["peau"] : next;
    if (field === "objectifsChoisis") state.draft.beautyDelegated = state.draft.beautyDelegated.filter(f => f !== "objectifsChoisis");
    return renderFn();
  }
  if ((n = el("[data-draft-palette]"))) { state.draft.palette = n.dataset.draftPalette as PaletteKey; return renderFn(); }
  if ((n = el("[data-draft-vibe]"))) { state.draft.vibe = n.dataset.draftVibe!; return renderFn(); }
  if ((n = el("[data-draft-dna]"))) { state.draft.styleDNA = state.draft.styleDNA === n.dataset.draftDna ? null : n.dataset.draftDna!; return renderFn(); }
  if ((n = el("[data-add]"))) {
    const ta = $("#brief") as HTMLTextAreaElement; ta.value = (ta.value.trim() + " " + n.dataset.add).trim(); state.draft.text = ta.value; ta.focus(); return;
  }
  if (el("#go-generate")) return state.draft.studio === "beauty" ? submitCreateBeauty() : submitCreate();
  if (el("#mir-submit")) return submitIdea();
  if ((n = el("[data-mir-fill]"))) {
    const ta = $("#mir-input") as HTMLTextAreaElement | null;
    if (ta) {
      ta.value = n.dataset.mirFill!;
      ta.style.height = "auto";
      ta.style.height = Math.max(82, ta.scrollHeight) + "px";
      ta.focus();
    }
    return;
  }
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
  // Onglets & Préférences Profil
  if ((n = el("[data-profile-tab]"))) {
    state.profileTab = n.dataset.profileTab as ProfileTab;
    return renderFn();
  }
  if ((n = el("[data-set-avatar]"))) {
    state.draft.avatarIcon = n.dataset.setAvatar!;
    return renderFn();
  }
  if ((n = el("[data-set-ai-tone]"))) {
    state.draft.aiTone = n.dataset.setAiTone!;
    return renderFn();
  }
  if ((n = el("[data-set-fav-studio]"))) {
    const sId = n.dataset.setFavStudio as StudioId;
    state.draft.favoriteStudio = state.draft.favoriteStudio === sId ? null : sId;
    return renderFn();
  }
  if ((n = el("[data-set-beauty-skin]"))) {
    state.draft.beautySkin = n.dataset.setBeautySkin!;
    return renderFn();
  }
  if ((n = el("[data-set-beauty-hair]"))) {
    state.draft.beautyHair = n.dataset.setBeautyHair!;
    return renderFn();
  }
  if ((n = el("[data-set-momo-provider]"))) {
    state.draft.momoProvider = n.dataset.setMomoProvider!;
    return renderFn();
  }

  // Sauvegarde Identité & Contact
  if (el("#pf-save-identite") || el("#pf-save")) {
    const name = ($("#pf-name") as HTMLInputElement)?.value.trim() || state.draft.host || state.user?.name || "";
    const brand = ($("#pf-brand") as HTMLInputElement)?.value.trim() || "";
    const phone = ($("#pf-phone") as HTMLInputElement)?.value.trim() || "";
    const city = ($("#pf-city") as HTMLInputElement)?.value.trim() || "";

    state.draft.host = name;
    state.draft.brandName = brand;
    state.draft.contactPhone = phone || null;
    state.draft.city = city;

    try {
      const current = (state.user?.prefs ?? {}) as Record<string, any>;
      const merged = {
        ...current,
        host: name,
        brandName: brand,
        contactPhone: phone || null,
        city,
        avatarIcon: state.draft.avatarIcon || "initials",
        palette: state.draft.palette,
        vibe: state.draft.vibe,
        styleDNA: state.draft.styleDNA,
        budget: state.draft.budget,
        guests: state.draft.guests,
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

  // Sauvegarde ADN Créatif & IA
  if (el("#pf-save-dna")) {
    try {
      const current = (state.user?.prefs ?? {}) as Record<string, any>;
      const merged = {
        ...current,
        palette: state.draft.palette,
        vibe: state.draft.vibe,
        styleDNA: state.draft.styleDNA,
        aiTone: state.draft.aiTone || "chaleureux",
        beautySkin: state.draft.beautySkin || "Normale",
        beautyHair: state.draft.beautyHair || "Crépus 4C",
        favoriteStudio: state.draft.favoriteStudio || null,
      };
      await api("/auth/me/prefs", { method: "PUT", body: merged });
      if (state.user) state.user.prefs = merged;
      toast("Signature créative enregistrée");
    } catch (err: any) { toast(err.message); }
    return renderFn();
  }

  // Sauvegarde Préférences & MoMo
  if (el("#pf-save-prefs")) {
    const curInp = ($("#pf-currency") as HTMLSelectElement)?.value || state.draft.currency || "FCFA";
    const momoNum = ($("#pf-momo-number") as HTMLInputElement)?.value.trim() || "";
    const toneInp = ($("#pf-ai-tone") as HTMLSelectElement)?.value;
    if (toneInp) state.draft.aiTone = toneInp;
    const budgetInp = parseInt(($("#pf-budget") as HTMLInputElement)?.value || "", 10);
    const guestsInp = parseInt(($("#pf-guests") as HTMLInputElement)?.value || "", 10);

    state.draft.currency = curInp;
    state.draft.momoNumber = momoNum;
    if (!isNaN(budgetInp) && budgetInp > 0) state.draft.budget = budgetInp;
    if (!isNaN(guestsInp) && guestsInp > 0) state.draft.guests = guestsInp;

    try {
      const current = (state.user?.prefs ?? {}) as Record<string, any>;
      const merged = {
        ...current,
        currency: state.draft.currency,
        momoNumber: state.draft.momoNumber,
        momoProvider: state.draft.momoProvider || "mtn",
        aiTone: state.draft.aiTone || "chaleureux",
        budget: state.draft.budget,
        guests: state.draft.guests,
      };
      await api("/auth/me/prefs", { method: "PUT", body: merged });
      if (state.user) state.user.prefs = merged;
      toast("Préférences enregistrées");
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
  if ((n = el("[data-tech-temps]"))) { state.draft.techTemps = state.draft.techTemps === n.dataset.techTemps ? null : n.dataset.techTemps!; return renderFn(); }
  if ((n = el("[data-photo-clear]"))) {
    const field = (n.dataset.photoField || "onglesPhoto") as PhotoField;
    if (n.dataset.photoClear === "draft") { state.draft[field] = null; return renderFn(); }
    if (!p) return;
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { [field]: null } })); toast("Photo retirée"); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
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
  if ((n = el("[data-invtpl]"))) {
    if (!p) return;
    try { replaceProject(await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: [{ op: "setInvitationTemplate", value: n.dataset.invtpl }] } })); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-rsvp]"))) {
    if (!p) return;
    const ix = Number(n.dataset.rsvp), order: GuestStatus[] = ["Vient", "Peut-être", "Ne vient pas"];
    const guestList = p.guestList.map((g, i) => i === ix ? { ...g, status: order[(order.indexOf(g.status) + 1) % 3]! } : g);
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { guestList } })); }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-rsvp-answer]"))) {
    if (!p) return;
    const nm = ($("#rsvp-name") as HTMLInputElement).value.trim();
    if (!nm) return toast("Écris ton prénom d'abord");
    const email = ($("#rsvp-email") as HTMLInputElement | null)?.value.trim();
    const website = ($("#rsvp-website") as HTMLInputElement | null)?.value.trim();
    try { await submitPublicRsvp(p, nm, n.dataset.rsvpAnswer as GuestStatus, email, website); state.rsvpDone = true; }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-pub-rsvp]"))) {
    const slug = state.publicInviteSlug; if (!slug) return;
    const nm = ($("#pub-rsvp-name") as HTMLInputElement).value.trim();
    if (!nm) return toast("Écris ton prénom d'abord");
    const email = ($("#pub-rsvp-email") as HTMLInputElement | null)?.value.trim();
    const website = ($("#pub-rsvp-website") as HTMLInputElement | null)?.value.trim();
    const count = Number(($("#pub-rsvp-count") as HTMLSelectElement | null)?.value) || 1;
    try { await submitInviteRsvp(slug, nm, n.dataset.pubRsvp as GuestStatus, email, website, count); state.publicRsvpDone = true; }
    catch (err: any) { toast(err.message); }
    return renderFn();
  }
  if ((n = el("[data-copy]"))) {
    // innerText garde les retours à la ligne entre paragraphes (lettre, étude de cas).
    const src = document.getElementById(n.dataset.copy!)!;
    navigator.clipboard?.writeText(src.innerText || src.textContent || "");
    return toast(n.dataset.copyToast || "Copié, colle-le dans WhatsApp");
  }
  if ((n = el("[data-print]"))) { printDoc(n.dataset.print!); return; }
  if ((n = el("[data-export-word]"))) {
    exportToWord(n.dataset.exportWord!, n.dataset.wordFilename || "document");
    return toast("Fichier Word (.doc) prêt et téléchargé !");
  }
  if ((n = el("[data-ai]"))) { const f = $("#ai-in") as HTMLInputElement | null; if (f) f.value = n.dataset.ai!; return sendAI(); }
  if ((n = el("[data-cotis-del]"))) {
    if (!p?.ceremony) return;
    const id = n.dataset.cotisDel;
    return patchCeremony(p, { cotisations: p.ceremony.cotisations.filter(c => c.id !== id) }, "Ligne retirée");
  }
  if ((n = el("[data-prod-del]"))) {
    if (!p || p.studio !== "brand") return;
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
    if (a === "back-studio") { resetDraft(); return renderFn(); }
    if (a === "open-beauty-wizard") { (state.draft as any).beautyWizardMode = true; return renderFn(); }
    if (a === "close-beauty-wizard") { (state.draft as any).beautyWizardMode = false; return renderFn(); }
    if (a === "beauty-wizard-next") { state.draft.beautyStep = Math.min(stepsFor(state.draft.beautyFocus).length - 1, state.draft.beautyStep + 1); return renderFn(); }
    if (a === "beauty-wizard-back") {
      if (state.draft.beautyStep === 0) { (state.draft as any).beautyWizardMode = false; return renderFn(); }
      state.draft.beautyStep = Math.max(0, state.draft.beautyStep - 1);
      return renderFn();
    }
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
    if (a === "preview") { state.rsvpDone = false; return go("public"); }
    if (a === "share-whatsapp" || a === "share-link") {
      if (!p) return;
      const slug = (p.link || "").replace(/^i\//, "");
      const url = `${location.origin}${location.pathname}#/i/${slug}`;
      const text = `Coucou ! Tu es invitée à : ${p.title}\nDécouvre ton invitation et confirme ta présence ici : ${url}`;
      if (a === "share-link" && (navigator as any).share) {
        (navigator as any).share({ title: p.title, text: `Tu es invitée à : ${p.title}`, url }).catch(() => {});
        return;
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return;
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
        const slug = (pr.link || "").replace(/^i\//, "");
        const url = slug ? `${location.origin}${location.pathname}#/i/${slug}` : `${location.origin}${location.pathname}#/project/${pr.id}/apercu`;
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          navigator.share({ title: pr.title, text, url }).catch(() => {});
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
      const waMsg = `Coucou ! Je monte mes projets sur Wura (événements, marque, budget, beauté, carrière). C'est pratique et rapide, et ton premier projet est gratuit.\n\nInscris-toi avec mon lien : ${refLink}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(waMsg)}`, "_blank");
      return;
    }
    if (a === "voice-input") {
      const targetId = n.dataset.target || "mir-input";
      toggleVoiceInput(targetId, n);
      return;
    }
    if (a === "toggle-sound") {
      const on = toggleSound();
      toast(on ? "Sons activés" : "Sons coupés");
      return renderFn();
    }
    if (a === "pitch-timer-toggle") {
      const btn = document.getElementById("btn-pitch-start");
      const display = document.getElementById("pitch-timer-display");
      const bar = document.getElementById("pitch-timer-bar");
      if (pitchTimerRunning) {
        clearInterval(pitchTimerInterval);
        pitchTimerRunning = false;
        if (btn) btn.textContent = "Reprendre";
      } else {
        if (pitchSecondsLeft <= 0) pitchSecondsLeft = 120;
        pitchTimerRunning = true;
        if (btn) btn.textContent = "Pause";
        pitchTimerInterval = setInterval(() => {
          pitchSecondsLeft--;
          if (display) display.textContent = formatPitchTime(pitchSecondsLeft);
          if (bar) bar.style.width = `${(pitchSecondsLeft / 120) * 100}%`;
          if (pitchSecondsLeft <= 0) {
            clearInterval(pitchTimerInterval);
            pitchTimerRunning = false;
            if (btn) btn.textContent = "Démarrer l'oral";
            playTimerEnd();
            toast("Temps écoulé (2 minutes). Entraîne-toi à nouveau pour perfectionner ton débit.");
          }
        }, 1000);
      }
      return;
    }
    if (a === "pitch-timer-reset") {
      clearInterval(pitchTimerInterval);
      pitchTimerRunning = false;
      pitchSecondsLeft = 120;
      const btn = document.getElementById("btn-pitch-start");
      const display = document.getElementById("pitch-timer-display");
      const bar = document.getElementById("pitch-timer-bar");
      if (btn) btn.textContent = "Démarrer l'oral";
      if (display) display.textContent = "02:00";
      if (bar) bar.style.width = "100%";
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
    if (a === "open-theme-picker" || a === "toggle-theme") {
      state.themeModalOpen = true;
      return renderFn();
    }
    if (a === "close-theme-modal") {
      state.themeModalOpen = false;
      return renderFn();
    }
    if (a === "select-theme") {
      const themeId = (n.dataset.themeId as ThemeId) || "rose";
      setTheme(themeId);
      const def = getThemeDef(themeId);
      toast(`Thème « ${def.name} » activé`);
      return renderFn();
    }
    if (a === "quick-toggle-theme") {
      const isDark = toggleTheme();
      toast(isDark ? "Mode Nuit Velours activé" : "Mode Clair activé");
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
            overrides: {
              title: cloneTitle,
              studio: p.studio,
              type: p.type,
              palette: p.palette,
              vibe: p.vibe,
              budget: p.budget,
              guests: p.guests,
              date: p.date,
              time: p.time,
              place: p.place,
            },
          },
        });
        state.projects.unshift(clone);
        state.current = clone.id;
        go("project", "apercu");
        toast("Projet dupliqué avec succès");
      } catch (err: any) {
        toast(err.message || "Impossible de dupliquer le projet");
      }
      return;
    }
    if (a === "copy-link") {
      const slug = (p!.link || "").replace(/^i\//, "");
      navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/i/${slug}`);
      return toast("Lien copié dans le presse-papier");
    }
    if (a === "simulate") {
      if (!p) return;
      const names = ["Awa", "Grâce", "Ines", "Mariam", "Laure"].filter(x => !p.guestList.some(g => g.name === x)).slice(0, 3);
      try {
        for (let i = 0; i < names.length; i++) await submitPublicRsvp(p, names[i]!, i === 2 ? "Peut-être" : "Vient");
        toast("3 réponses reçues via le lien");
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "add-guest") {
      if (!p) return;
      const v = ($("#g-name") as HTMLInputElement).value.trim(); if (!v) return;
      const email = ($("#g-email") as HTMLInputElement | null)?.value.trim() || null;
      const guestList = [...p.guestList, { name: v, status: "Peut-être" as GuestStatus, via: "manuel" as const, email }];
      try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { guestList } })); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "schedule-reminder") {
      if (!p) return;
      const v = ($("#reminder-at") as HTMLInputElement).value; if (!v) return toast("Choisis une date d'abord");
      try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { reminderScheduledAt: new Date(v).toISOString() } })); toast("Rappel programmé"); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "cancel-reminder") {
      if (!p) return;
      try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { reminderScheduledAt: null } })); toast("Rappel annulé"); }
      catch (err: any) { toast(err.message); }
      return renderFn();
    }
    if (a === "download-inv") {
      if (!p) return;
      const b = new Blob([invitationCard({ invitation: invitationView(p) }, 700, undefined, await inlinePhoto(photoUrl(p, "invitation")))], { type: "image/svg+xml" });
      const u = URL.createObjectURL(b), l = document.createElement("a");
      l.href = u; l.download = `invitation-${(p.link || "projet").split("/").pop()}.svg`; l.click(); URL.revokeObjectURL(u);
      return toast("Invitation téléchargée");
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
    if (a === "export-brandkit") {
      if (!p) return;
      const P = PALETTES[p.palette];
      const strat = p.modules.strategy, visual = p.modules.visual;
      const prods = p.modules.products?.products || [];
      const text = `BRAND KIT : ${p.title}
======================================
Positionnement : ${strat?.positionnement || ""}
Cible : ${strat?.cible || ""}
Promesse : ${strat?.promesse || ""}
Différence : ${strat?.differenciation || ""}
Valeurs : ${(strat?.valeurs || []).join(", ")}
Personnalité : ${(strat?.personnalite || []).join(", ")}

CHARTE VISUELLE
---------------
Palette : ${P.name}
Codes couleurs : ${P.c.join("  |  ")}
Gabarit logo : ${visual?.logo || "wordmark"}
Typographies conseillées : ${(visual?.typo || []).join("  +  ")}
Direction artistique : ${visual?.direction || ""}

COLLECTION DE LANCEMENT
-----------------------
${prods.map((x: any) => `· ${x.name} : ${fcfa(x.price)}`).join("\n") || "Non définie"}
`;
      navigator.clipboard?.writeText(text);
      return toast("Charte Brand Kit copiée dans le presse-papier");
    }
    if (a === "add-product") {
      if (!p || p.studio !== "brand") return;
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
    if (a === "share-beauty-planning" || a === "copy-beauty-planning") {
      if (!p) return;
      const everyDay = p.modules.everyDay;
      const thisWeek = p.modules.thisWeek as any[];
      const selfCare = p.modules.selfCare;
      const daysWithTasks = (thisWeek ?? []).filter((d: any) => d.tasks?.length > 0);

      let text = `Mon planning beauté - ${p.title}\n\n`;
      if (everyDay?.matin?.length) {
        text += `CHAQUE MATIN :\n${everyDay.matin.map((t: any) => `- ${t.label} (${Math.round(t.minutes)} min)`).join("\n")}\n\n`;
      }
      if (everyDay?.soir?.length) {
        text += `CHAQUE SOIR :\n${everyDay.soir.map((t: any) => `- ${t.label} (${Math.round(t.minutes)} min)`).join("\n")}\n\n`;
      }
      if (daysWithTasks.length) {
        text += `CETTE SEMAINE :\n${daysWithTasks.map((d: any) => `${d.day} : ${d.tasks.map((t: any) => `${t.label} (${Math.round(t.minutes)} min)`).join(", ")}`).join("\n")}\n\n`;
      }
      if (selfCare?.rituals?.length) {
        text += `RITUELS BIEN-ÊTRE :\n${selfCare.rituals.map((r: any, i: number) => `${i + 1}. ${r.step}`).join("\n")}\n`;
      }

      if (a === "copy-beauty-planning") {
        navigator.clipboard?.writeText(text);
        return toast("Planning copié dans le presse-papier");
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return;
    }
    if (a === "share-beauty-shopping" || a === "copy-beauty-shopping") {
      if (!p) return;
      const shopping = p.modules.shopping;
      if (!shopping) return toast("Liste shopping indisponible");

      let text = `Ma liste shopping beauté - ${p.title}\nBudget estimé : ${fcfa(shopping.total)}\n\n`;
      for (const g of (shopping.groups || [])) {
        text += `${g.group.toUpperCase()} :\n`;
        for (const item of (g.items || [])) {
          const avg = Math.round((item.priceMinFcfa + item.priceMaxFcfa) / 2);
          text += `- ${item.brand} : ${item.product} (~ ${fcfa(avg)})\n  Où trouver : ${item.whereToFind}\n`;
        }
        text += `\n`;
      }

      if (a === "copy-beauty-shopping") {
        navigator.clipboard?.writeText(text);
        return toast("Liste shopping copiée dans le presse-papier");
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return;
    }
    if (a === "share-tech-planning" || a === "copy-tech-planning") {
      if (!p) return;
      const plan = p.modules.revisionPlan as any;
      if (!plan?.days?.length) return toast("Planning indisponible");

      const dayFmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" });
      let text = `Mon planning de révision entretien - ${p.title}\nDurée : ${plan.days.length} jours · ${plan.minutesPerDay} min par jour\n\n`;
      for (const d of plan.days) {
        text += `${dayFmt(d.date)} :\n${d.tasks.map((t: any) => `- ${t.skill} (${t.minutes} min)`).join("\n")}\n\n`;
      }

      if (a === "copy-tech-planning") {
        navigator.clipboard?.writeText(text);
        return toast("Planning copié dans le presse-papier");
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return;
    }
    if (a === "copy-tech-questions") {
      if (!p) return;
      const qs = (p.modules.questions?.questions ?? []) as any[];
      if (!qs.length) return toast("Questions indisponibles");
      const text = `Questions d'entretien - ${p.title}\n\n` + qs.map((q, i) => `${i + 1}. [${q.kind}] ${q.question}\n   Piste : ${q.piste}`).join("\n\n");
      navigator.clipboard?.writeText(text);
      return toast("Questions d'entretien copiées");
    }
    if (a === "export") return toast("Export prêt : PDF et PNG dans la version complète");
    if (a === "copy-playlist") {
      const pl = p?.modules?.playlist;
      if (pl) navigator.clipboard?.writeText(pl.blocks.map((x: any) => `${x.moment} : ${x.mood}`).join("\n"));
      return toast("Playlist copiée");
    }
    if (a === "toggle-period") { state.checkout.period = n.dataset.period as any; return renderFn(); }
    if (a === "choose-plan") {
      state.checkout = {
        kind: "subscription", planCode: "creator", period: (n.dataset.period as any) || state.checkout.period,
        projectId: null, projectTitle: null, projectStudio: null,
        method: null, paymentId: null, amountFcfa: null, redirectUrl: null, instructions: null, status: null,
        busy: false, error: null,
      };
      return go("checkout");
    }
    if (a === "cotis-add") {
      if (!p?.ceremony) return;
      const name = ($("#cotis-name") as HTMLInputElement | null)?.value.trim() || "";
      if (!name) return toast("Écris le nom de la personne");
      const num = (id: string) => Math.max(0, Number(($(id) as HTMLInputElement | null)?.value) || 0);
      const phone = ($("#cotis-phone") as HTMLInputElement | null)?.value.trim() || null;
      const cotisations = [...p.ceremony.cotisations, { id: Math.random().toString(36).slice(2, 10), name, promised: num("#cotis-promised"), given: num("#cotis-given"), phone }];
      return patchCeremony(p, { cotisations }, "Cotisation ajoutée");
    }
    if (a === "unlock-project") {
      if (!p) return;
      state.checkout = {
        kind: "project", planCode: null, period: state.checkout.period,
        projectId: p.id, projectTitle: p.title, projectStudio: p.studio,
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
        if (out.focus && zonesOf(out.project).some(z => z[0] === out.focus)) state.tab = out.focus;
        toast(out.reply);
      } catch (err: any) { toast(err.message); }
      return renderFn();
    }
  }
});

/** Cérémonie : chaque clé envoyée remplace la précédente en entier, le serveur normalise et
    recalcule (backend/src/domain/ceremony.ts). */
async function patchCeremony(p: Project, ceremony: Record<string, unknown>, ok?: string): Promise<void> {
  try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { ceremony } })); if (ok) toast(ok); }
  catch (err: any) { toast(err.message); }
  renderFn();
}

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
  // Photo de main pour le nail art : réduite ici (lib/photoInput.ts) avant de partir, sinon
  // une photo de téléphone dépasse les bornes du fournisseur d'images et serait refusée.
  const ph = target.closest("[data-photo-input]") as HTMLInputElement | null;
  if (ph) {
    const file = ph.files?.[0];
    ph.value = ""; // sinon rechoisir le même fichier ne déclenche aucun change
    if (!file) return;
    let uri: string;
    try { uri = await readPhotoFile(file); }
    catch (err: any) { return toast(err.message || "Photo illisible"); }
    const field = (ph.dataset.photoField || "onglesPhoto") as PhotoField;
    if (ph.dataset.photoInput === "draft") { state.draft[field] = uri; return renderFn(); }
    if (!p) return;
    try {
      replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { [field]: uri } }));
      toast(field === "techCapture" ? "Capture enregistrée, régénère la photo pour la voir sur un écran" : "Photo enregistrée, régénère un nail art pour le voir sur ta main");
    } catch (err: any) { toast(err.message); }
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
  const s = target.closest("[data-spend]") as HTMLInputElement | null;
  if (s && p) {
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { spent: { [s.dataset.spend!]: parseFloat(s.value) || 0 } } })); renderFn(); }
    catch (err: any) { toast(err.message); }
    return;
  }
  const fld = target.closest("[data-field]") as HTMLInputElement | null;
  if (fld && p) {
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { [fld.dataset.field!]: fld.value } })); renderFn(); toast("Enregistré"); }
    catch (err: any) { toast(err.message); renderFn(); }
    return;
  }
  const inv = target.closest("[data-inv]") as HTMLInputElement | null;
  if (inv && p) {
    const field = inv.dataset.inv!, val = inv.value;
    try {
      const body = field === "title" ? { title: val } : { invitation: { [field]: val } };
      replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body })); renderFn();
    } catch (err: any) { toast(err.message); }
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
  const cer = p?.ceremony;
  const td = target.closest("[data-temps-date],[data-temps-time]") as HTMLInputElement | null;
  if (td && p && cer) {
    const kind = td.dataset.tempsDate ?? td.dataset.tempsTime!, field = td.dataset.tempsDate ? "date" : "time";
    const temps = cer.temps.map(t => t.kind === kind ? { ...t, [field]: td.value || null } : t);
    return patchCeremony(p, { temps }, "Enregistré");
  }
  const pg = target.closest("[data-pagne]") as HTMLInputElement | null;
  if (pg && p && cer) {
    const n = Math.round(Number(pg.value));
    return patchCeremony(p, { pagne: { ...cer.pagne, [pg.dataset.pagne!]: pg.value.trim() && n > 0 ? n : null } });
  }
  const ct = target.closest("[data-cotis]") as HTMLInputElement | null;
  if (ct && p && cer) {
    const id = ct.dataset.cotis!, field = ct.dataset.cotisField as "promised" | "given" | "phone";
    const value = field === "phone" ? (ct.value.trim() || null) : Math.max(0, Number(ct.value) || 0);
    const cotisations = cer.cotisations.map(c => c.id === id ? { ...c, [field]: value } : c);
    return patchCeremony(p, { cotisations });
  }
  const as = target.closest("[data-assign]") as HTMLInputElement | null;
  if (as && p && cer) {
    const assignees = { ...cer.assignees };
    if (as.value.trim()) assignees[as.dataset.assign!] = as.value.trim(); else delete assignees[as.dataset.assign!];
    return patchCeremony(p, { assignees }, as.value.trim() ? `Tâches attribuées à ${as.value.trim()}` : "Rôle libéré");
  }
  const cf = target.closest("[data-ceremony-field]") as HTMLInputElement | null;
  if (cf && p && cer) {
    const field = cf.dataset.ceremonyField as "tresorierNom" | "tresorierMomo";
    return patchCeremony(p, { [field]: cf.value.trim() || null }, "Enregistré");
  }
  const ge = target.closest("[data-guest-email]") as HTMLInputElement | null;
  if (ge && p) {
    const ix = Number(ge.dataset.guestEmail);
    const guestList = p.guestList.map((g, i) => i === ix ? { ...g, email: ge.value.trim() || null } : g);
    try { replaceProject(await api<Project>(`/projects/${p.id}`, { method: "PATCH", body: { guestList } })); renderFn(); }
    catch (err: any) { toast(err.message); renderFn(); }
  }
  const pf = target.closest("[data-prod-field]") as HTMLInputElement | null;
  if (pf && p && p.studio === "brand") {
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
    ta.style.height = "auto";
    ta.style.height = Math.max(82, ta.scrollHeight) + "px";
    return;
  }
  const inv = target.closest("[data-inv]") as HTMLInputElement | null;
  if (inv) {
    const stage = $("#inv-stage"); if (!stage) return;
    const p = cur(); if (!p) return;
    const iv = invitationView(p), field = inv.dataset.inv!, val = inv.value;
    const overlay = field === "title" ? { ...iv, line2: val } : { ...iv, [field]: val };
    stage.innerHTML = invitationCard({ invitation: overlay }, 340, undefined, photoUrl(p, "invitation"));
    return;
  }
  const slider = target.closest("#sim-qty-slider") as HTMLInputElement | null;
  if (slider) {
    const qty = Number(slider.value);
    const price = Number(slider.dataset.price || 0);
    const unitMargin = Number(slider.dataset.unitMargin || 0);
    const fixedCosts = Number(slider.dataset.fixedCosts || 0);
    const ca = qty * price;
    const net = (qty * unitMargin) - fixedCosts;
    const qtyEl = document.getElementById("sim-qty-val");
    const caEl = document.getElementById("sim-ca-val");
    const netEl = document.getElementById("sim-net-val");
    if (qtyEl) qtyEl.textContent = `${qty} ventes`;
    if (caEl) caEl.textContent = fcfa(ca);
    if (netEl) {
      netEl.textContent = (net >= 0 ? "+" : "") + fcfa(net);
      netEl.style.color = net >= 0 ? "var(--vert, #2e7d32)" : "#d32f2f";
    }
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
  if ((target as HTMLElement).id === "help-search") {
    const val = (target as HTMLInputElement).value.toLowerCase().trim();
    state.helpSearch = (target as HTMLInputElement).value;
    const items = document.querySelectorAll<HTMLElement>(".faq-item");
    let matchCount = 0;
    items.forEach(item => {
      const text = (item.dataset.searchContent || item.textContent || "").toLowerCase();
      const matches = !val || text.includes(val);
      item.style.display = matches ? "" : "none";
      if (matches) matchCount++;
    });
    const guides = document.querySelectorAll<HTMLElement>(".help-guide-card");
    guides.forEach(g => {
      const text = (g.dataset.searchContent || g.textContent || "").toLowerCase();
      const matches = !val || text.includes(val);
      g.style.display = matches ? "" : "none";
    });
    const countEl = document.getElementById("help-results-count");
    if (countEl) {
      countEl.textContent = val ? `${matchCount} réponse(s) trouvée(s)` : "";
    }
    return;
  }
  if ((target as HTMLElement).id === "brief") state.draft.text = (target as HTMLTextAreaElement).value;
  if ((target as HTMLElement).id === "f-budget-custom") state.draft.budget = Number((target as HTMLInputElement).value) || 0;
  if ((target as HTMLElement).id === "f-ongles-envie") state.draft.onglesEnvie = (target as HTMLTextAreaElement).value;
  // Champs du brouillon gardés à chaque frappe : un clic sur une puce redessine l'écran, ce
  // qui est tapé ne doit pas disparaître avec.
  // Coordonnées du CV : gardées dans ce navigateur et réécrites en place dans le CV et la
  // lettre, sans redessiner l'écran (le champ garde le focus).
  const cc = target.closest("[data-cv-contact]") as HTMLInputElement | null;
  if (cc) {
    const key = cc.dataset.cvContact as keyof CvContact;
    saveCvContact({ ...cvContact(), [key]: cc.value });
    document.querySelectorAll<HTMLElement>(`[data-cv-show="${key}"]`).forEach(s => {
      s.textContent = cc.value || s.dataset.ph || "";
      s.classList.toggle("is-ph", !cc.value);
    });
    return;
  }
  const df = target.closest("[data-draft]") as HTMLInputElement | null;
  if (df && (df.dataset.draft === "techPoste" || df.dataset.draft === "techEntreprise" || df.dataset.draft === "date" || df.dataset.draft === "title")) state.draft[df.dataset.draft] = df.value;
});

/** Un document (CV, lettre) seul sur la page imprimée : le navigateur propose ensuite
    « Enregistrer en PDF », sur ordinateur comme sur Android. Copie posée hors de l'appli
    pour que la feuille de style d'impression masque tout le reste. */
function printDoc(id: string): void {
  const src = document.getElementById(id);
  if (!src) return;
  // Un PDF qui porterait « Ton téléphone » partirait tel quel chez un recruteur.
  const missing = [...new Set([...src.querySelectorAll<HTMLElement>(".is-ph")].map(s => (s.dataset.ph || "").replace(/^(Ton|Ta) /, "")))];
  if (missing.length) { toast(`Il manque : ${missing.join(", ")}. Ajoute-le dans Tes coordonnées.`); return; }
  const root = document.createElement("div");
  root.id = "print-root";
  root.innerHTML = src.outerHTML;
  document.body.appendChild(root);
  document.body.classList.add("printing");
  const done = () => { root.remove(); document.body.classList.remove("printing"); };
  window.addEventListener("afterprint", done, { once: true });
  window.print();
}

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
  if (e.key === "Escape" && (state.themeModalOpen || state.quoteModalOpen || state.studioInfoModal || state.shareModalProject || state.feedback.open)) {
    state.feedback.open = false;
    state.themeModalOpen = false;
    state.quoteModalOpen = false;
    state.quoteModalProject = null;
    state.studioInfoModal = null;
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
  if (e.key === "Enter" && target.id === "g-name") { e.preventDefault(); (document.querySelector('[data-act="add-guest"]') as HTMLElement | null)?.click(); }
  if (e.key === "Enter" && target.id === "rsvp-name") { e.preventDefault(); (document.querySelector('[data-rsvp-answer="Vient"]') as HTMLElement | null)?.click(); }
  if (e.key === "Enter" && target.id === "pub-rsvp-name") { e.preventDefault(); (document.querySelector('[data-pub-rsvp="Vient"]') as HTMLElement | null)?.click(); }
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
