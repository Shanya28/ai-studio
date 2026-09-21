/* ---------- PAGE INTROUVABLE ----------
   Catch-all de render.ts : tout hash bien formé (#/xxx) mais qui ne correspond à aucune vue
   connue atterrit ici, plutôt que de retomber silencieusement sur le tableau de bord sans
   rien dire (ancien comportement : Project() sans projet courant renvoyait Dashboard()). */
export function NotFound(): string {
  return `<div class="public"><div class="pub-inner">
    <div class="pub-foot" style="text-align:center;padding:60px 24px">
      <h3 style="font-size:26px">Page introuvable</h3>
      <p style="margin-top:10px">Ce lien ne mène nulle part, ou plus nulle part.</p>
      <button class="btn" style="margin-top:22px" data-go="landing">Retour à l'accueil</button>
    </div></div></div>`;
}
