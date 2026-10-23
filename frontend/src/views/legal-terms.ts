import { LegalShell } from "./legal";

export function Terms(): string {
  return LegalShell("cgu", "Conditions générales d'utilisation", `
  <h2>1. Qui édite ce site</h2>
  <p>Wura est édité à titre individuel par <strong>Shanya Oniloude</strong>, basée à Cotonou, Bénin. Il ne s'agit pas encore d'une société enregistrée : c'est une personne physique qui exploite le service.
  Contact : <a href="mailto:shanyaoniloude@gmail.com">shanyaoniloude@gmail.com</a>. Le site est hébergé par Vercel Inc. (pages) et Render Services Inc. (serveur), sociétés américaines, et la base de données par Neon Inc., à Francfort.</p>

  <h2>2. Ce que fait le service</h2>
  <p>Wura aide à transformer une idée écrite en langage courant en un projet concret, dans cinq studios : Event (événements et cérémonies), Brand (marques), Beauty (routines et looks beauté), Carrière (CV, lettre de motivation, préparation d'entretien et étude de cas, pour tous les métiers) et Money (budget personnel 50/30/20, rentabilité micro-business et challenge d'épargne). Carrière Studio aide à préparer une candidature à partir de ce que tu écris, sans rien inventer sur toi ; il ne garantit aucun résultat de recrutement. Le contenu créatif (textes, structure, visuels) est produit par des modèles d'intelligence artificielle tiers (Google Gemini, via l'API Gemini, pour le texte et les photos) à partir de ce que tu écris ; les calculs (budgets, quantités, plannings) sont eux toujours effectués par un code déterministe, jamais devinés par le modèle.</p>
  <p><strong>Beauty Studio donne des conseils d'organisation et d'inspiration, pas un diagnostic médical ou dermatologique.</strong> Pour toute question de peau, de santé ou d'allergie, consulte une professionnelle de santé.</p>

  <h2>3. Compte et âge minimum</h2>
  <ul>
    <li>Créer un compte nécessite un email valide et un mot de passe d'au moins huit caractères. Le service est réservé aux personnes d'au moins 16 ans.</li>
    <li>Tu es responsable de la confidentialité de ton mot de passe et de toute activité effectuée depuis ton compte.</li>
    <li>Les informations que tu fournis (email, prénom) doivent être exactes.</li>
  </ul>

  <h2>4. Contenu généré et son exactitude</h2>
  <p>Les suggestions produites (idées de noms, textes d'invitation, conseils, répartitions de budget, plannings) sont des propositions, pas des garanties. Vérifie toujours les informations importantes (montants, horaires, allergies, engagements pris avec des prestataires) avant de t'en servir concrètement.</p>

  <h2>5. Propriété du contenu</h2>
  <p>Ce que tu écris (le texte de ton idée, ta liste d'invitées, tes notes) reste à toi. Wura ne revendique aucun droit de propriété sur le contenu de tes projets et ne le vend ni ne le partage à des fins commerciales avec des tiers, en dehors des fournisseurs strictement nécessaires au fonctionnement du service décrits dans la <a href="#/confidentialite" data-go="confidentialite">politique de confidentialité</a>.
  Selon les conditions actuellement en vigueur chez Google pour l'API Gemini en mode payant (distincte de ses produits grand public et de son palier gratuit), le contenu envoyé n'est pas utilisé pour améliorer ses produits ; ces conditions peuvent évoluer, et il revient à ce fournisseur de les tenir à jour.</p>

  <h2>6. Projets débloqués, offre Créatrice et paiement</h2>
  <p>Pendant la phase de lancement, l'accès à l'ensemble des studios est offert et illimité. Lorsque la tarification normale sera active, Beauty Studio et le premier projet Event restent gratuits ; les autres projets Event et Brand se débloquent à l'unité au tarif affiché sur la page Tarifs, ou via l'offre Créatrice (abonnement mensuel ou annuel). Les transactions s'appuient sur notre passerelle de paiement intégrée (KKiaPay, Mobile Money MTN, Moov, Wave et cartes bancaires). Voir aussi la <a href="#/remboursement" data-go="remboursement">politique de remboursement</a>.</p>

  <h2>7. Suspension et résiliation</h2>
  <p>Tu peux supprimer tes projets, et ton compte entier, à tout moment depuis l'application (Profil → Zone dangereuse). Wura se réserve le droit de suspendre un compte en cas d'usage frauduleux, abusif, ou de contenu manifestement illégal.</p>

  <h2>8. Disponibilité et responsabilité</h2>
  <p>Le service est fourni « en l'état », sans garantie de disponibilité continue : c'est un service édité par une seule personne, pas une entreprise avec astreinte 24/7. Dans la limite de ce que permet la loi, la responsabilité de l'éditrice ne peut être engagée pour les décisions prises sur la base du contenu généré, ni pour une indisponibilité temporaire du service.</p>

  <h2>9. Droit applicable</h2>
  <p>Ces conditions sont soumises au droit béninois. Si tu résides dans l'Union européenne ou dans un pays qui te garantit des droits impératifs de protection des consommatrices ou des données personnelles, ces droits s'appliquent en plus, quelle que soit cette clause.</p>

  <h2>10. Modifications</h2>
  <p>Cette page peut évoluer avec le service. La date en haut indique la dernière mise à jour ; en cas de changement important, un message te sera adressé par email.</p>
  `);
}
