import { env } from "../env.js";
import type { PaymentRow } from "../store/index.js";

/** API d'administration KKiaPay, celle qu'appelle `k.verify(transactionId)` de leur SDK Node.
    Bac à sable hors production, comme le widget (kkiapaySandbox, billing.routes.ts). */
const KKIAPAY_API = env.nodeEnv === "production" ? "https://api.kkiapay.me" : "https://api-sandbox.kkiapay.me";

export type KkiapayCheck = { ok: true } | { ok: false; reason: string };

/**
 * Seule source de vérité d'un paiement KKiaPay : la transaction relue chez KKiaPay avec la clé
 * secrète, jamais ce que disent le navigateur ou le corps d'un webhook (n'importe qui peut
 * envoyer « SUCCESS »). Refuse tout sans clé secrète : aucun « mode bac à sable » qui
 * validerait sans vérifier. La transaction doit être réussie et d'un montant au moins égal au
 * prix du paiement ; qu'elle ne serve qu'une fois est garanti par claimWebhookEvent
 * (settlement.ts), qui la revendique sous son transactionId.
 */
export async function verifyKkiapayTransaction(transactionId: string, payment: PaymentRow): Promise<KkiapayCheck> {
  if (!env.kkiapaySecret) return { ok: false, reason: "KKiaPay n'est pas configuré (KKIAPAY_SECRET manquant)" };
  let data: any;
  try {
    const res = await fetch(`${KKIAPAY_API}/api/v1/transactions/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-api-key": env.kkiapayPublicKey,
        "x-private-key": env.kkiapayPrivateKey,
        "x-secret-key": env.kkiapaySecret,
      },
      body: JSON.stringify({ transactionId }),
    });
    if (!res.ok) return { ok: false, reason: `KKiaPay a répondu ${res.status}` };
    data = await res.json();
  } catch (err) {
    console.error("Vérification KKiaPay en échec :", err);
    return { ok: false, reason: "KKiaPay injoignable" };
  }
  if (data?.status !== "SUCCESS") return { ok: false, reason: "Transaction non réussie" };
  if (typeof data.amount !== "number" || data.amount < payment.amountFcfa)
    return { ok: false, reason: "Montant de la transaction insuffisant" };
  return { ok: true };
}
