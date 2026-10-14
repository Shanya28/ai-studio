import { state, toast, renderFn } from "../state";

let deferredPrompt: any = null;

export function initPwa(): void {
  window.addEventListener("beforeinstallprompt", (e: any) => {
    e.preventDefault();
    deferredPrompt = e;
    state.canInstallPwa = true;
    renderFn();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    state.canInstallPwa = false;
    state.pwaInstalled = true;
    toast("Wura est maintenant installé sur ton téléphone.");
    renderFn();
  });
}

export function isIos(): boolean {
  try {
    return typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any)?.MSStream;
  } catch {
    return false;
  }
}

export function isStandalone(): boolean {
  try {
    return Boolean(window?.matchMedia?.("(display-mode: standalone)")?.matches || (window?.navigator as any)?.standalone === true);
  } catch {
    return false;
  }
}

export async function promptPwaInstall(): Promise<void> {
  if (deferredPrompt) {
    try {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        toast("Installation en cours…");
      }
      deferredPrompt = null;
      state.canInstallPwa = false;
      renderFn();
      return;
    } catch {
      // Fallback
    }
  }

  if (isIos()) {
    state.pwaIosModalOpen = true;
    renderFn();
    return;
  }

  toast("Pour installer l'app, ouvre le menu de ton navigateur et choisis « Ajouter à l'écran d'accueil »");
}

export function PwaIosModal(): string {
  if (!state.pwaIosModalOpen) return "";
  return `
    <div class="modal-overlay" id="pwa-ios-modal">
      <div class="modal-card" style="max-width:420px;text-align:center">
        <h3 style="font-size:20px;margin:0 0 10px;font-family:Fraunces,serif">Installer sur ton iPhone</h3>
        <p style="font-size:14px;color:var(--gris);line-height:1.5;margin-bottom:16px">
          Pour avoir Wura sur ton écran d'accueil comme une vraie application :
        </p>
        <ol style="text-align:left;font-size:14px;line-height:1.6;margin:0 0 20px 20px;padding:0;color:var(--encre)">
          <li>Touche le bouton <b>Partager</b> <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg> en bas de ton écran Safari.</li>
          <li>Fais défiler vers le bas et touche <b>« Sur l'écran d'accueil »</b>.</li>
          <li>Touche <b>Ajouter</b> en haut à droite.</li>
        </ol>
        <button class="btn sm" data-act="close-pwa-modal" style="width:100%">J'ai compris</button>
      </div>
    </div>
  `;
}
