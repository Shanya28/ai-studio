import { env } from "./env.js";

/** Réglages modifiables depuis l'espace de gestion (admin.routes.ts), gardés en base (table
    settings) et appliqués sur env au démarrage et à chaque changement. Sans réglage en base,
    c'est la variable de Render qui vaut. Un seul processus sert l'appli : pas de cache à
    synchroniser entre plusieurs serveurs. */
export const SETTING_KEYS = ["feedback", "aiDailyBudgetUsd", "aiMonthlyBudgetUsd", "aiUserBudgetUsd", "aiUserBudgetSince"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export function applySettings(values: Record<string, string>): void {
  if (values.feedback === "on" || values.feedback === "off") env.feedbackOpen = values.feedback === "on";
  const budget = Number(values.aiDailyBudgetUsd);
  if (values.aiDailyBudgetUsd !== undefined && Number.isFinite(budget) && budget >= 0) env.aiDailyBudgetUsd = budget;
  const monthly = Number(values.aiMonthlyBudgetUsd);
  if (values.aiMonthlyBudgetUsd !== undefined && Number.isFinite(monthly) && monthly >= 0) env.aiMonthlyBudgetUsd = monthly;
  const perUser = Number(values.aiUserBudgetUsd);
  if (values.aiUserBudgetUsd !== undefined && Number.isFinite(perUser) && perUser >= 0) env.aiUserBudgetUsd = perUser;
  if (values.aiUserBudgetSince !== undefined && (values.aiUserBudgetSince === "" || /^\d{4}-\d{2}-\d{2}$/.test(values.aiUserBudgetSince)))
    env.aiUserBudgetSince = values.aiUserBudgetSince;
}
