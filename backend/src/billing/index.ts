import { paymentMode } from "../env.js";
import { sandboxProvider } from "./sandbox-provider.js";
import { kkiapayProvider } from "./kkiapay-provider.js";
import { momoManualProvider } from "./momo-manual-provider.js";
import type { PaymentService } from "./payment-service.js";

export { paymentMode as paymentProvider } from "../env.js";
export const paymentService: PaymentService =
  paymentMode === "kkiapay" ? kkiapayProvider : paymentMode === "momo_manual" ? momoManualProvider : sandboxProvider;

export * from "./payment-service.js";
export { InsufficientCreditsError, getBalance, grantCredits, spendCredits, refundCredits } from "./credit-service.js";
export { getStatus as getSubscriptionStatus, isPremium, activateFromPayment } from "./subscription-service.js";
export { settlePayment } from "./settlement.js";
