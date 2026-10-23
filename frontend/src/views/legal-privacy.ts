import { LegalShell } from "./legal";

export function Privacy(): string {
  return LegalShell("confidentialite", "Politique de confidentialité", `
  <p>Cette page décrit précisément quelles données Wura traite, pourquoi, et avec qui elles sont partagées. Elle correspond à ce que le code fait réellement, pas à un modèle générique.</p>

  <h2>1. Qui est responsable de tes données</h2>
  <p><strong>Shanya Oniloude</strong>, à titre individuel, Cotonou, Bénin · <a href="mailto:shanyaoniloude@gmail.com">shanyaoniloude@gmail.com</a>. C'est la personne à contacter pour toute question sur tes données ou pour exercer tes droits.</p>

  <h2>2. Données collectées et pourquoi</h2>
  <table>
    <thead><tr><th>Donnée</th><th>Pourquoi</th></tr></thead>
    <tbody>
      <tr><td>Email, mot de passe</td><td>Créer et sécuriser ton compte. Le mot de passe est haché (bcrypt) : personne, pas même l'éditrice, ne peut voir le mot de passe en clair.</td></tr>
      <tr><td>Prénom (optionnel)</td><td>Personnaliser l'interface et les invitations générées.</td></tr>
      <tr><td>Texte libre décrivant ton projet, préférences (style, peau, cheveux, objectifs, temps disponible)</td><td>Générer le contenu de ton projet. Ce texte est envoyé au modèle Google Gemini pour produire les modules de ton projet.</td></tr>
      <tr><td>Photo de ta main (facultative, Beauty Studio, nail art)</td><td>Montrer chaque nail art sur tes ongles à toi. Réduite dans ton navigateur avant l'envoi, stockée dans ton projet, transmise à Google (Gemini) seulement au moment de générer une photo d'ongles. Jamais affichée sur une page publique. Tu peux la retirer à tout moment depuis ton projet.</td></tr>
      <tr><td>Capture d'écran de ton projet (facultative, Carrière Studio, étude de cas)</td><td>La poser sur un écran d'ordinateur pour la photo de ton étude de cas. Réduite dans ton navigateur avant l'envoi, stockée dans ton projet, transmise à Google (Gemini) seulement au moment de générer cette photo. Tu peux la retirer à tout moment depuis ton projet.</td></tr>
      <tr><td>Date, heure, lieu d'un événement</td><td>Calculer le planning et générer l'invitation. Transmis à Google (Gemini) pour la génération de contenu lié à l'événement.</td></tr>
      <tr><td>Liste d'invitées (nom, statut de réponse, email si renseigné)</td><td>Gérer les réponses à ton événement et, si tu programmes un rappel, l'envoyer par email aux invitées qui ont laissé le leur (elles peuvent aussi le laisser elles-mêmes en répondant à l'invitation). <strong>Jamais transmise à Google</strong> : elle reste sur nos serveurs, l'email des invitées ne part que vers Resend au moment de l'envoi du rappel.</td></tr>
      <tr><td>Notes du tableau créatif</td><td>Fonctionnalité de notes libres dans un projet.</td></tr>
      <tr><td>Métadonnées d'usage IA (durée, nombre de jetons, coût par appel)</td><td>Suivi technique et des coûts. Ne contient pas le contenu de tes prompts.</td></tr>
      <tr><td>Montant, méthode de paiement (catégorie : carte, MTN MoMo, Moov Money), référence du paiement</td><td>Facturer les projets débloqués et l'offre Créatrice. <strong>Jamais ton numéro de carte ou de compte Mobile Money</strong> : ces numéros ne transitent pas par nos serveurs, ils sont saisis directement chez le prestataire de paiement au moment où il sera activé.</td></tr>
    </tbody>
  </table>

  <h2>3. À qui ces données sont transmises</h2>
  <ul>
    <li><strong>Google</strong> (API Gemini, États-Unis) : reçoit le texte libre de ton projet, tes préférences de style/beauté, la date/heure/lieu d'un événement, le poste, l'entreprise et la date d'un entretien (Carrière Studio), pour générer le contenu de tes modules ; puis, pour chaque photo du projet (moodboard, invitation, packaging, produit, nail art, look...), un prompt dérivé des textes déjà générés et de la palette, et la photo de ta main si tu en as donné une (photos d'ongles seulement) ou la capture d'écran de ton projet (photo d'étude de cas seulement). Ne reçoit jamais tes données de compte ni ta liste d'invitées. En mode payant, celui qu'utilise Wura, Google s'engage à ne pas utiliser ce contenu pour améliorer ses produits. Les photos générées portent un filigrane invisible (SynthID) qui les signale comme produites par une IA.</li>
    <li><strong>Google</strong> (connexion, États-Unis), seulement si tu choisis « Continuer avec Google » : Google nous confirme ton adresse email et ton prénom. Nous ne recevons jamais ton mot de passe Google, ni rien d'autre de ton compte Google.</li>
    <li><strong>Resend</strong> (États-Unis) : envoie les emails transactionnels (réinitialisation de mot de passe, rappels d'événement programmés). Reçoit uniquement l'adresse email destinataire et le texte du message, jamais ton mot de passe.</li>
    <li><strong>Vercel Inc.</strong> (États-Unis) : héberge les pages du site (wurastudio.app). Ne reçoit que les informations techniques de chaque visite (adresse IP, navigateur), pas tes projets.</li>
    <li><strong>Render Services Inc.</strong> (États-Unis) : héberge le serveur de Wura (api.wurastudio.app).</li>
    <li><strong>Neon Inc.</strong> (États-Unis, données stockées à Francfort, Allemagne) : héberge la base de données où sont gardés ton compte, tes projets, leurs photos et tes listes d'invitées.</li>
    <li>Aucune vente de données, aucun partage à des fins publicitaires, aucun tiers d'analyse ou de tracking.</li>
  </ul>
  <p>Google, Resend, Vercel, Render et Neon sont des sociétés américaines : ces transferts hors du Bénin et de l'Union européenne s'appuient sur les garanties contractuelles proposées par ces fournisseurs, pas sur un accord spécifique négocié par Wura.</p>

  <h2>4. Cookies et stockage local</h2>
  <p>Le site n'utilise aucun cookie. Le seul stockage sur ton appareil est ton jeton de connexion, gardé dans le stockage local de ton navigateur pour rester connectée. Détails sur <a href="#/cookies" data-go="cookies">la page cookies</a>.</p>

  <h2>5. Durée de conservation</h2>
  <p>Tes données sont conservées tant que ton compte existe. Tu peux supprimer un projet à tout moment, et supprimer ton compte entier toi-même depuis Profil (« Zone dangereuse ») : tout ce qui t'est lié est effacé immédiatement.</p>

  <h2>6. Tes droits</h2>
  <p>Selon ta situation, tu disposes d'un droit d'accès, de rectification, d'effacement, de portabilité, de limitation et d'opposition sur tes données. Pour les exercer, écris à <a href="mailto:shanyaoniloude@gmail.com">shanyaoniloude@gmail.com</a> ; réponse sous 30 jours.
  Si tu résides au Bénin, tu peux aussi saisir l'Autorité de Protection des Données Personnelles (APDP). Si tu résides dans l'Union européenne, tu peux saisir l'autorité de protection des données de ton pays de résidence.</p>

  <h2>7. Sécurité</h2>
  <p>Les mots de passe sont hachés, jamais stockés en clair. Les échanges entre ton navigateur et le serveur passent par une connexion chiffrée (HTTPS). Aucun système n'est infaillible : en cas d'incident de sécurité affectant tes données, tu seras prévenue dans les meilleurs délais.</p>

  <h2>8. Âge minimum</h2>
  <p>Le service est réservé aux personnes d'au moins 16 ans, en cohérence avec les <a href="#/cgu" data-go="cgu">conditions d'utilisation</a>.</p>

  <h2>9. Modifications</h2>
  <p>Cette politique peut évoluer, notamment quand un prestataire de paiement réel sera activé. La date en haut de page indique la dernière mise à jour.</p>
  `);
}
