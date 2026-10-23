import { LegalShell } from "./legal";

export function Cookies(): string {
  return LegalShell("cookies", "Cookies et stockage local", `
  <h2>En résumé</h2>
  <p><strong>Ce site ne pose aucun cookie.</strong> Il n'y a donc pas de bandeau de consentement cookies : il n'y a rien à consentir. Voici exactement ce qui est stocké sur ton appareil, et pourquoi. Seule exception, et seulement si tu la choisis : la connexion avec Google (plus bas).</p>

  <h2>Le jeton de connexion</h2>
  <p>Quand tu te connectes, un jeton (JWT) est gardé dans le <em>stockage local</em> de ton navigateur, sous la clé <code>wura_token</code>. Il sert uniquement à te garder connectée d'une page à l'autre, sans avoir à retaper ton mot de passe. Il n'est lu que par ce site, n'est jamais transmis à un tiers, et disparaît quand tu te déconnectes ou effaces les données du site dans ton navigateur.</p>
  <p>Ce stockage n'est pas un cookie au sens technique du terme (il n'est jamais envoyé automatiquement au serveur à chaque requête comme le serait un cookie), et il est strictement nécessaire au fonctionnement du service que tu utilises activement : c'est la même catégorie que la loi exempte de consentement pour les cookies eux-mêmes.</p>

  <h2>Les coordonnées de ton CV</h2>
  <p>Dans Carrière Studio, le nom, le téléphone, l'email et la ville que tu tapes au-dessus de ton CV sont gardés dans le <em>stockage local</em> de ton navigateur, sous la clé <code>cv-contact</code>, pour que tu n'aies pas à les retaper. Ils ne sont jamais envoyés à notre serveur ni au modèle d'IA : ils servent seulement à afficher ton CV, ta lettre et leur PDF sur cet appareil. Ils sont effacés quand tu te déconnectes, comme les projets et photos que l'appli garde pour s'ouvrir sans réseau.</p>
  <p>Si tu arrives par le lien de parrainage d'une amie, son code est gardé sous la clé <code>wura_ref</code> le temps de ton inscription, pour qu'elle soit comptée comme ta marraine, puis effacé.</p>

  <h2>Polices de caractères</h2>
  <p>Les polices utilisées sur ce site (Fraunces, Instrument Sans) sont hébergées directement sur nos serveurs, pas chargées depuis Google Fonts. Aucune donnée (comme ton adresse IP) n'est donc transmise à Google au simple chargement d'une page.</p>

  <h2>Connexion avec Google</h2>
  <p>Sur l'écran de connexion, et seulement là, le bouton « Continuer avec Google » est fourni par Google (accounts.google.com). Pour l'afficher et te connecter, Google peut lire ou poser ses propres cookies, selon ses règles à lui. Aucune autre page de Wura ne charge quoi que ce soit de Google. Si tu préfères, inscris-toi avec ton email et un mot de passe.</p>

  <h2>Pas de suivi, pas de publicité</h2>
  <p>Aucun outil d'analyse d'audience (type Google Analytics), aucun pixel publicitaire, aucun outil de retargeting n'est présent sur ce site à la date de cette page.</p>

  <h2>Si ça change</h2>
  <p>Si un jour un outil de mesure d'audience ou publicitaire est ajouté, cette page sera mise à jour et un bandeau de consentement sera ajouté avant son activation, pas après.</p>

  <h2>Vérifier par toi-même</h2>
  <p>Dans les outils de développement de ton navigateur (F12), onglet « Application » ou « Stockage » : l'espace Cookies pour ce site est vide. Le stockage local ne contient que ton jeton de session <code>wura_token</code>, tes choix d'interface (thème visuel, sons) et les coordonnées de ton CV si tu en prépares un.</p>
  `);
}
