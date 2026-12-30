/* ---------- MISSIONS DE TEST ----------
   Une par personne de la période de test (plan de test de l'opératrice). La testeuse tape son
   code dans « Mon avis » (views/feedback.ts) et voit sa mission et ses étapes à cocher ; le code
   part avec chaque retour, et l'admin suit l'avancement (views/admin-feedback.ts). Rien de ce
   que l'opératrice observe en secret n'est ici : seulement ce que la testeuse doit faire. */

export interface Mission { code: string; title: string; mission: string; steps: string[] }

export const MISSIONS: Mission[] = [
  {
    "code": "OP",
    "title": "Opératrice, parcours complet avant les testeuses",
    "mission": "Vérifie tout ce que les testeuses vont toucher, avec ton compte cliente, sur ton téléphone.",
    "steps": [
      "S'inscrire avec une nouvelle adresse : le code arrive (regarder aussi les spams), le compte se confirme",
      "Créer une marque : textes et photos arrivent",
      "Suivre les étapes jusqu'au bout, choisir un nom, un logo et une palette",
      "Ajouter son numéro WhatsApp et la vraie photo d'une pièce",
      "Copier le lien de la boutique, l'ouvrir dans un autre navigateur, ajouter deux pièces et toucher Commander",
      "Faire un devis et télécharger la fiche PDF",
      "Envoyer un retour « Mon avis » avec une capture, puis le voir dans l'espace de gestion",
      "Se déconnecter, faire « Mot de passe oublié » et se reconnecter avec le nouveau",
      "Refaire une création sur un Android d'entrée de gamme en données mobiles : noter les lenteurs"
    ]
  },
  {
    "code": "B1",
    "title": "Marque, vendeuse active",
    "mission": "Crée dans Wura le projet de ta marque actuelle, comme si tu la relançais.",
    "steps": [
      "Dans Créer, décrire sa marque avec ses mots",
      "Choisir une palette",
      "Lire l'onglet Marque : noms, slogan, logo",
      "Regarder les photos : packaging (Produits), publication Instagram (Lancement)",
      "Remplir les prix de sa collection dans Produits",
      "Ajouter la vraie photo d'au moins une pièce (onglet Produits)",
      "Ouvrir Boutique et copier le lien"
    ]
  },
  {
    "code": "B2",
    "title": "Marque, à lancer",
    "mission": "Tu as une idée de marque mais rien de prêt. Monte-la dans Wura de A à Z.",
    "steps": [
      "Décrire son idée même floue",
      "Parcourir Marque, Produits, Boutique, Lancement",
      "Régénérer une partie qui ne lui plaît pas, ou utiliser Ajuster",
      "Partager le lien de la boutique à 2 amies"
    ]
  },
  {
    "code": "B3",
    "title": "Marque, peu à l'aise avec le numérique",
    "mission": "Crée la marque de ton activité. Séance en direct, sans aucune aide.",
    "steps": [
      "S'inscrire seule (code reçu par email)",
      "Créer sa marque",
      "Trouver les prix et la boutique"
    ]
  },
  {
    "code": "TF",
    "title": "Testeur frontend",
    "mission": "Chercher tout ce qui casse dans l'interface, pas donner un avis sur le design.",
    "steps": [
      "Parcourir tous les écrans sur 2 téléphones et 2 navigateurs (Chrome Android, Safari iPhone)",
      "Garder la console ouverte : noter chaque erreur, y compris les refus de la politique de sécurité (« Refused to... »)",
      "Ouvrir un lien de boutique et un lien de mot de passe oublié dans un onglet où l'appli est déjà ouverte",
      "Couper le réseau sur un projet déjà ouvert : que reste-t-il lisible ?",
      "Mesurer le premier chargement et le poids des pages (Lighthouse, onglet Réseau)",
      "Télécharger la fiche PDF, le logo, un devis et l'image de statut",
      "Zoom à 200 %, et un passage avec le lecteur d'écran du téléphone"
    ]
  },
  {
    "code": "TB",
    "title": "Testeur backend et sécurité",
    "mission": "Chercher si les données d'une cliente peuvent être lues ou modifiées par quelqu'un d'autre.",
    "steps": [
      "Avec deux comptes : lire, modifier ou supprimer le projet de l'autre via l'API",
      "Lire le contenu complet d'un projet verrouillé (payant) sans l'avoir débloqué",
      "Obtenir une session sans avoir confirmé son email ; réutiliser un vieux jeton après changement de mot de passe",
      "Ouvrir l'espace admin (#/admin-paiements et les routes /admin) sans en avoir le droit",
      "Envoyer une photo de produit trop lourde, qui n'est pas une image, ou mal formée",
      "La boutique publique : y lire autre chose que ce qui est affiché, faire passer du HTML dans un nom de produit",
      "Vérifier que chaque message d'erreur est clair et ne montre rien de technique à une cliente"
    ]
  }
];

/** Code tapé à la main : majuscules, espaces retirés. */
export const missionOf = (code: unknown): Mission | null =>
  typeof code === "string" ? MISSIONS.find((m) => m.code === code.trim().toUpperCase()) ?? null : null;
