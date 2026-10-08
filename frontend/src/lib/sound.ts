/** Moteur audio feutré et ultra-léger basé sur la Web Audio API native.
    Zéro fichier audio mp3 lourd à télécharger, compatible smartphone et ordinateur. */

let ctx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isSoundEnabled(): boolean {
  try {
    return localStorage.getItem("ai_studio_sound") !== "muted";
  } catch {
    return true;
  }
}

export function toggleSound(): boolean {
  const next = !isSoundEnabled();
  try {
    localStorage.setItem("ai_studio_sound", next ? "on" : "muted");
  } catch {}
  if (next) playSuccess();
  return next;
}

/** Carillon magique ascendant ("Sparkle") à la génération d'un projet */
export function playSparkle(): void {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.50]; // Do, Mi, Sol, Si, Do aigu
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    const startTime = ac.currentTime + i * 0.07;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.12, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.38);
  });
}

/** Clochette douce de validation (marimba / accord majeur) */
export function playSuccess(): void {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  const notes = [587.33, 880]; // Ré5, La5
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    const startTime = ac.currentTime + i * 0.08;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.14, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.38);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.4);
  });
}

/** Micro-clic feutré pour interaction tactile */
export function playTap(): void {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, ac.currentTime);
    gain.gain.setValueAtTime(0.05, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.05);
  } catch {}
}

/** Bip sonore harmonieux de fin de minuteur (pitch 2 min) */
export function playTimerEnd(): void {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  [659.25, 880, 1046.5].forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    const startTime = ac.currentTime + i * 0.14;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.18, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.6);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.65);
  });
}
