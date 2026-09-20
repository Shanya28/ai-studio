import { LegalShell } from "./legal";

export function Refund(): string {
  return LegalShell("remboursement", "Politique de remboursement", `
  <h2>État actuel : aucun paiement réel</h2>
  <p><strong>À la date de cette page, le système de paiement du site tourne en mode test : aucune somme n'est réellement débitée.</strong> Cette politique décrit ce qui s'appliquera dès qu'un prestataire de paiement réel sera activé, pour que les règles soient claires avant, pas après.</p>

  <h2>Ce qui coûte des crédits aujourd'hui</h2>
  <p>Un compte reçoit des crédits offerts à l'inscription. Parmi les actions du site, seule la régénération d'un module déjà créé (par exemple redemander un moodboard) consomme un crédit ; la création initiale d'un projet est gratuite. <strong>Si une régénération échoue côté serveur, le crédit dépensé est automatiquement remboursé</strong>, sans démarche de ta part : c'est déjà le comportement du système, pas une promesse à venir.</p>

  <h2>Rétractation (Union européenne)</h2>
  <p>Si tu résides dans l'Union européenne, la loi te donne normalement 14 jours pour te rétracter d'un achat de contenu numérique. Comme les crédits ou l'accès premium sont utilisables immédiatement après l'achat, la loi permet de lever ce droit de rétractation à la seule condition d'avoir ton accord explicite et éclairé au moment de l'achat, donné séparément (pas caché dans des conditions générales). Le jour où un paiement réel sera activé, cet accord te sera demandé explicitement avant toute confirmation d'achat.</p>

  <h2>Demander un remboursement en attendant</h2>
  <p>Tant qu'aucun paiement réel n'existe, il n'y a rien à rembourser. Une fois les paiements réels actifs, toute demande de remboursement (erreur de facturation, double prélèvement, problème technique) pourra être adressée à <a href="mailto:shanyaoniloude@gmail.com">shanyaoniloude@gmail.com</a>, avec un traitement sous 14 jours ouvrés.</p>

  <h2>Abonnements</h2>
  <p>Un abonnement annulé reste actif jusqu'à la fin de la période déjà payée, sans reconduction ensuite. Aucun remboursement au prorata n'est prévu pour une période déjà entamée, sauf erreur technique de notre part.</p>
  `);
}
