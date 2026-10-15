import { toast } from "../state";

export function isSpeechSupported(): boolean {
  return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
}

let activeRecognition: any = null;

export function toggleVoiceInput(targetInputId: string, buttonElement?: HTMLElement): void {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    toast("La saisie vocale n'est pas supportée sur ce navigateur. Tu peux taper ton idée au clavier.");
    return;
  }

  const input = document.getElementById(targetInputId) as HTMLInputElement | HTMLTextAreaElement | null;
  if (!input) return;

  // Si déjà en cours d'enregistrement, on arrête
  if (activeRecognition) {
    activeRecognition.stop();
    activeRecognition = null;
    if (buttonElement) buttonElement.classList.remove("recording");
    toast("Saisie vocale terminée");
    return;
  }

  try {
    const recognition = new SpeechRecognition();
    recognition.lang = "fr-FR";
    recognition.continuous = false;
    recognition.interimResults = true;

    if (buttonElement) buttonElement.classList.add("recording");
    toast("Je t'écoute… Parle naturellement");

    const originalText = input.value ? input.value + " " : "";

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      input.value = originalText + transcript;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };

    recognition.onerror = (event: any) => {
      if (buttonElement) buttonElement.classList.remove("recording");
      activeRecognition = null;
      if (event.error === "not-allowed") {
        toast("Microphone non autorisé. Active le micro dans les réglages de ton navigateur.");
      } else if (event.error !== "no-speech") {
        toast("Erreur micro, réessaie ou écris au clavier.");
      }
    };

    recognition.onend = () => {
      if (buttonElement) buttonElement.classList.remove("recording");
      activeRecognition = null;
    };

    activeRecognition = recognition;
    recognition.start();
  } catch {
    toast("Impossible de démarrer le micro.");
  }
}
