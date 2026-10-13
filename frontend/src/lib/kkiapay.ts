/**
 * Intégration du Widget KKiaPay officiel (Mobile Money MTN, Moov, Wave & Cartes).
 * Déclenche la fenêtre de paiement officielle KKiaPay dans le navigateur.
 */

declare global {
  interface Window {
    openKkiapayWidget?: (options: {
      amount: number;
      key: string;
      sandbox?: boolean;
      data?: string;
      email?: string;
      phone?: string;
      name?: string;
      reason?: string;
      callback?: string;
      theme?: string;
    }) => void;
    addSuccessListener?: (callback: (response: { transactionId: string }) => void) => void;
    addFailedListener?: (callback: (error: any) => void) => void;
  }
}

let listenersConfigured = false;
let currentSuccessCb: ((transactionId: string) => void) | null = null;
let currentFailCb: ((error: any) => void) | null = null;

export function setupKkiapayListeners(): void {
  if (listenersConfigured || typeof window === "undefined") return;

  if (typeof window.addSuccessListener === "function") {
    window.addSuccessListener((response) => {
      if (currentSuccessCb && response?.transactionId) {
        currentSuccessCb(response.transactionId);
      }
    });
  }

  if (typeof window.addFailedListener === "function") {
    window.addFailedListener((error) => {
      if (currentFailCb) {
        currentFailCb(error);
      }
    });
  }

  listenersConfigured = true;
}

export function openKkiapayPayment(options: {
  amountFcfa: number;
  paymentId: string;
  apiKey: string;
  sandbox: boolean;
  email?: string;
  phone?: string;
  name?: string;
  reason?: string;
  onSuccess: (transactionId: string) => void;
  onFailed: (err: any) => void;
}): void {
  setupKkiapayListeners();
  currentSuccessCb = options.onSuccess;
  currentFailCb = options.onFailed;

  if (typeof window.openKkiapayWidget !== "function") {
    options.onFailed(new Error("Le widget KKiaPay n'a pas pu se charger. Vérifie ta connexion internet."));
    return;
  }

  window.openKkiapayWidget({
    amount: options.amountFcfa,
    key: options.apiKey,
    sandbox: options.sandbox,
    data: JSON.stringify({ paymentId: options.paymentId }),
    email: options.email,
    phone: options.phone,
    name: options.name,
    reason: options.reason || "Paiement Wura",
    theme: "#B9837A",
  });
}
