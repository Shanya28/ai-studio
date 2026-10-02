/**
 * Export propre au format Microsoft Word (.doc) lisible par Word, WPS Office et Google Docs.
 */
export function exportToWord(elementId: string, defaultFilename: string): void {
  const el = document.getElementById(elementId);
  if (!el) return;
  const clone = el.cloneNode(true) as HTMLElement;

  // Remplacer les champs éditables ou placeholders par leur texte visible
  clone.querySelectorAll("[data-cv-show]").forEach((node) => {
    const text = node.textContent?.trim() || "";
    const span = document.createElement("span");
    span.textContent = text;
    node.replaceWith(span);
  });

  const content = clone.innerHTML;
  const wordHtml = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${defaultFilename}</title>
<style>
  @page { size: A4; margin: 2cm; }
  body {
    font-family: Calibri, 'Segoe UI', Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.4;
    color: #111827;
  }
  .doc-page { max-width: 100%; border: none; box-shadow: none; padding: 0; }
  h2.word-name { font-size: 20pt; font-weight: bold; margin: 0 0 2pt 0; text-transform: uppercase; color: #1E293B; }
  .word-job-title { font-size: 13pt; font-weight: 600; color: #475569; text-transform: uppercase; margin-bottom: 4pt; }
  .word-contact-bar { font-size: 10pt; color: #475569; margin-bottom: 12pt; border-bottom: 1pt solid #CBD5E1; padding-bottom: 6pt; }
  h4.word-sec-title {
    font-size: 11.5pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #1E293B;
    border-bottom: 1.5pt solid #1E293B;
    padding-bottom: 2pt;
    margin-top: 14pt;
    margin-bottom: 6pt;
  }
  .doc-item { margin-bottom: 8pt; }
  .doc-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 11pt; }
  .doc-structure { font-style: italic; color: #475569; font-size: 10.5pt; margin-bottom: 2pt; }
  ul { margin: 3pt 0 6pt 18pt; padding: 0; }
  li { margin-bottom: 2.5pt; line-height: 1.35; }
  p { margin: 0 0 6pt 0; line-height: 1.45; text-align: justify; }
  
  /* Lettre Bénin */
  .lettre-top-grid { display: flex; justify-content: space-between; margin-bottom: 16pt; }
  .lettre-from { font-size: 10.5pt; line-height: 1.35; }
  .lettre-to { text-align: right; font-size: 10.5pt; line-height: 1.35; font-weight: 500; }
  .lettre-date { text-align: right; font-size: 10.5pt; margin-top: 8pt; margin-bottom: 14pt; }
  .lettre-objet { font-weight: bold; text-decoration: underline; margin: 12pt 0; font-size: 11.5pt; }
  .lettre-salutation { font-weight: 600; margin-bottom: 8pt; }
  .lettre-p { text-indent: 24pt; text-align: justify; margin-bottom: 8pt; line-height: 1.5; }
  .lettre-formule { text-indent: 24pt; text-align: justify; margin-top: 10pt; margin-bottom: 16pt; line-height: 1.5; }
  .lettre-sign-block { text-align: right; margin-top: 24pt; }
  .lettre-sign-title { font-style: italic; margin-bottom: 30pt; }
  .lettre-sign-name { font-weight: bold; }
  .lettre-pj { font-size: 9.5pt; font-weight: bold; margin-top: 20pt; }
</style>
</head>
<body>
${content}
</body>
</html>`;

  const blob = new Blob(["\ufeff", wordHtml], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const cleanName = defaultFilename.replace(/[^a-zA-Z0-9_-]/g, "_");
  a.download = `${cleanName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
