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
      "Créer un projet Event avec date, lieu, invités et budget : textes et photos arrivent",
      "Ouvrir le lien d'invitation dans un autre navigateur et répondre comme une invitée",
      "Créer un projet Brand, choisir une palette, ouvrir et copier le lien de la vitrine",
      "Créer un projet Carrière (candidature), remplir ses coordonnées, télécharger le CV en PDF",
      "Créer un projet Beauty avec le focus ongles et une photo de sa main",
      "Créer un projet Money (budget ou rentabilité) : les calculs tiennent",
      "Envoyer un retour « Mon avis » avec une capture, puis le voir dans l'espace de gestion",
      "Se déconnecter, faire « Mot de passe oublié » et se reconnecter avec le nouveau",
      "Refaire une création sur un Android d'entrée de gamme en données mobiles : noter les lenteurs"
    ]
  },
  {
    "code": "B1",
    "title": "Brand, vendeuse active",
    "mission": "Crée dans Wura le projet de ta marque actuelle, comme si tu la relançais.",
    "steps": [
      "Ouvrir le studio Marque et décrire sa marque avec ses mots",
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
    "title": "Brand, marque à lancer",
    "mission": "Tu as une idée de marque mais rien de prêt. Monte-la dans Wura de A à Z.",
    "steps": [
      "Décrire son idée même floue",
      "Parcourir Marque, Produits, Boutique, Lancement",
      "Régénérer une partie qui ne lui plaît pas, ou utiliser Ajuster",
      "Partager le lien de la vitrine à 2 amies"
    ]
  },
  {
    "code": "B3",
    "title": "Brand, peu à l'aise avec le numérique",
    "mission": "Crée la marque de ton activité. Séance en direct, sans aucune aide.",
    "steps": [
      "S'inscrire seule (code reçu par email)",
      "Créer le projet Brand",
      "Trouver les prix et la vitrine"
    ]
  },
  {
    "code": "E1",
    "title": "Event, une vraie fête",
    "mission": "Prépare ta vraie fête avec Wura et envoie l'invitation à tes vrais invités.",
    "steps": [
      "Créer le projet avec la date, le lieu, le nombre d'invités, le budget",
      "Lire le budget, le planning, la liste de courses",
      "Télécharger l'invitation ou l'image pour le statut",
      "Partager le lien d'invitation",
      "Suivre les réponses des invités"
    ]
  },
  {
    "code": "E2",
    "title": "Event, cérémonie",
    "mission": "Organise la dot, le mariage ou le baptême de ta famille dans Wura.",
    "steps": [
      "Choisir le type de cérémonie et ses temps (veillée, mairie, église...)",
      "Régler le pagne : porteuses, prix de la pièce",
      "Noter des cotisations réelles",
      "Attribuer des rôles",
      "Relancer une personne par WhatsApp"
    ]
  },
  {
    "code": "E3",
    "title": "Event + Money, petit budget",
    "mission": "Prépare une fête avec un budget serré, puis fais ton budget du mois dans Money.",
    "steps": [
      "Créer un projet Event avec un petit budget",
      "Créer un projet Money : budget 50/30/20 ou challenge d'épargne",
      "Comparer : le budget de la fête tient-il dans son mois ?"
    ]
  },
  {
    "code": "C1",
    "title": "Carrière, candidature",
    "mission": "Prépare ta vraie candidature pour une offre que tu vises.",
    "steps": [
      "Créer un projet Carrière, entrée candidature, avec le poste et l'entreprise",
      "Relire le CV et la lettre",
      "Remplir ses coordonnées au-dessus du CV",
      "Télécharger en PDF"
    ]
  },
  {
    "code": "C2",
    "title": "Carrière, entretien",
    "mission": "Prépare ton vrai entretien avec Wura.",
    "steps": [
      "Créer un projet Carrière, entrée entretien, avec la date",
      "Lire les questions probables et les exercices",
      "Suivre le planning de révision pendant quelques jours",
      "Lire Jour J"
    ]
  },
  {
    "code": "BE",
    "title": "Beauty, ongles",
    "mission": "Trouve ta prochaine pose d'ongles avec Wura.",
    "steps": [
      "Créer un projet Beauty avec le focus ongles",
      "Choisir la forme de ses ongles, écrire son envie",
      "Ajouter une photo de sa main",
      "Regarder les looks et les photos",
      "Montrer un concept à sa nail tech"
    ]
  },
  {
    "code": "M1",
    "title": "Money, petit business",
    "mission": "Calcule si ton activité est rentable.",
    "steps": [
      "Créer un projet Money, entrée rentabilité",
      "Entrer ses vrais prix et coûts",
      "Lire le point mort et les leviers"
    ]
  },
  {
    "code": "TF",
    "title": "Testeur frontend",
    "mission": "Chercher tout ce qui casse dans l'interface, pas donner un avis sur le design.",
    "steps": [
      "Parcourir tous les écrans sur 2 téléphones et 2 navigateurs (Chrome Android, Safari iPhone)",
      "Garder la console ouverte : noter chaque erreur, y compris les refus de la politique de sécurité (« Refused to... »)",
      "Ouvrir un lien d'invitation et un lien de mot de passe oublié dans un onglet où l'appli est déjà ouverte",
      "Couper le réseau sur un projet déjà ouvert : que reste-t-il lisible ?",
      "Mesurer le premier chargement et le poids des pages (Lighthouse, onglet Réseau)",
      "Télécharger le PDF du CV, l'invitation et l'image de statut",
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
      "Envoyer une photo trop lourde, qui n'est pas une image, ou mal formée (photo de main, capture d'écran)",
      "Le formulaire public de réponse à une invitation : écraser la réponse d'un autre invité, envoyer du HTML",
      "Vérifier que chaque message d'erreur est clair et ne montre rien de technique à une cliente"
    ]
  }
];

/** Code tapé à la main : majuscules, espaces retirés. */
export const missionOf = (code: unknown): Mission | null =>
  typeof code === "string" ? MISSIONS.find((m) => m.code === code.trim().toUpperCase()) ?? null : null;
