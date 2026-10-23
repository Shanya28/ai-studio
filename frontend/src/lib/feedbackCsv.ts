import { state } from "../state";
import { FEEDBACK_KINDS } from "../views/feedback";
import { missionOf } from "./missions";

/** Tous les retours en CSV pour la synthèse de fin de test : point-virgule et BOM UTF-8, ce
    qu'Excel et Google Sheets en français ouvrent sans réglage. Les captures n'y sont pas
    (trop lourdes pour un tableur) : une colonne dit seulement s'il y en avait une. */
export function exportFeedbackCsv(): void {
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Date", "Email", "Type", "Mission", "Étape", "Écran", "Studio", "Message", "Capture", "Statut", "Téléphone"];
  const lines = state.adminFeedback.map((f) => [
    new Date(f.createdAt).toLocaleString("fr-FR"), f.userEmail, FEEDBACK_KINDS.find((k) => k.id === f.kind)?.label ?? f.kind,
    f.mission ? `${f.mission} · ${missionOf(f.mission)?.title ?? ""}` : "", f.step ?? "", f.view, f.studio ?? "", f.message,
    f.screenshot ? "oui" : "non", f.status === "traite" ? "Traité" : "À lire", f.device,
  ].map(cell).join(";"));
  const blob = new Blob(["\ufeff" + [head.map(cell).join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `wura-retours-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
