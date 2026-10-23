import sys
src = open("plan_test.py").read()
exec(src.split("s = []")[0])
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm

s = [Paragraph("Wura · aide-mémoire", title),
     Paragraph("Tests, espace admin, ce qu'il ne faut pas oublier. Mis à jour le 23 octobre 2026.", sub)]

s += [Paragraph("Ton compte admin", h),
      box("Ton compte admin sert <b>seulement à gérer</b> : en te connectant avec, tu arrives sur l'espace de gestion, sans les studios. "
          "Le serveur le reconnaît à son adresse, la variable <b>ADMIN_EMAILS</b> sur Render (par défaut <b>shanyaoniloude@gmail.com</b>). "
          "Le mot de passe est celui que tu choisis en t'inscrivant avec cette adresse : personne d'autre ne le connaît, il n'est enregistré "
          "nulle part en clair. Oublié ? « Mot de passe oublié » sur la page de connexion."),
      Spacer(1, 4),
      *bullets(["L'adresse doit être <b>confirmée</b> (code reçu par email) : sans ça, pas d'accès à la gestion.",
                "Pour essayer Wura comme une cliente, utilise <b>un autre compte</b>, avec une autre adresse (par exemple annashanya749@gmail.com).",
                "Changer ou ajouter une adresse admin : Render, Environment, <b>ADMIN_EMAILS</b> (plusieurs séparées par une virgule).",
                "Ne note jamais ton mot de passe dans ce document ni dans un message."])]

s += [Paragraph("Les 4 pages de gestion", h),
      table([["Page", "Ce que tu y vois et fais"],
             ["Aperçu", "En un coup d'oeil : retours à lire, missions commencées, paiements à confirmer, nombre de comptes, projets par studio, dépense Gemini du jour (et le plafond) et du mois."],
             ["Retours", "Les retours « Mon avis » : type, mission et étape, message, capture, écran, téléphone. Tu les coches « Traité »."],
             ["Missions", "Les 12 codes : qui a pris lequel, combien d'étapes cochées, et ceux pas encore utilisés."],
             ["Paiements", "Plus tard, avec MoMo manuel : vérifier dans ton appli MoMo que l'argent est arrivé, puis confirmer ou rejeter."]],
            [30 * mm, 140 * mm]),
      Spacer(1, 4),
      Paragraph("L'espace de gestion <b>ne montre pas</b> le contenu des projets des utilisatrices : il reste privé, même pour toi.", p)]

s += [Paragraph("Les codes de mission", h),
      table([["Code", "Mission", "Code", "Mission"],
             ["B1", "Brand, vendeuse active", "E3", "Event + Money, petit budget"],
             ["B2", "Brand, marque à lancer", "C1", "Carrière, candidature"],
             ["B3", "Brand, peu à l'aise avec le numérique", "C2", "Carrière, entretien"],
             ["E1", "Event, une vraie fête", "BE", "Beauty, ongles"],
             ["E2", "Event, cérémonie", "M1", "Money, petit business"],
             ["TF", "Testeur frontend", "TB", "Testeur backend et sécurité"],
             ["<b>OP</b>", "<b>Toi : parcours complet avant les testeuses (10 étapes), avec ton compte cliente</b>", "", ""]],
            [14 * mm, 71 * mm, 14 * mm, 71 * mm]),
      Paragraph("Message à envoyer", h3),
      box("Ton code de testeuse est <b>[CODE]</b>. Va sur wurastudio.app, crée ton compte, touche « Mon avis » en bas à droite et tape ton code : "
          "ta mission s'affiche, tu coches les étapes au fur et à mesure. Si quelque chose bloque ou te plaît, dis-le-moi par le même bouton. Merci !", CREME),
      Paragraph("Aux testeurs techniques (TF, TB), envoie aussi leur PDF : il contient les règles (pas de test de charge, seulement leurs comptes, failles en privé).", small)]

s += [KeepTogether([Paragraph("À ne pas oublier", h),
      table([["Quand", "Quoi"],
             ["Avant d'inviter", "Créer ton compte admin (shanyaoniloude@gmail.com) et un compte cliente avec une autre adresse. Avec le compte cliente : parcours complet sur ton téléphone, et un retour « Mon avis » pour voir qu'il arrive dans la gestion."],
             ["Pendant le test", "Ouvrir les Retours de test chaque jour. Relancer celles qui n'ont rien coché après 5 jours."],
             ["Fin du test", "Render : ajouter <b>FEEDBACK=off</b>. Le bouton disparaît, les retours restent lisibles."],
             ["Fin du test", "Me demander le coût réel de chaque projet (journal des appels Gemini) pour fixer les prix."],
             ["Avant le 1er janvier 2027", "Fin de la période gratuite : décider de la prolonger ou non, et brancher un paiement (MoMo manuel ou KKiaPay)."],
             ["D'ici le 31 octobre", "Service, Réglages : plafond pour tout le monde par mois à <b>3 $</b> (ta mission OP), par jour à 0."],
             ["Le 1er novembre", "Service, Réglages : enveloppe par personne <b>1,20 $ depuis le 01/11/2026</b>, plafond du mois <b>13 $</b>, plafond du jour 0. Ton budget : 10 000 FCFA, sans les crédits AI Pro."],
             ["Chaque soir du test", "Aperçu : dépense du mois. Comptes : ce que chaque testeuse a dépensé."]],
            [42 * mm, 128 * mm])]),
      Spacer(1, 6),
      Paragraph("Documents, dans le dossier <b>docs</b> du projet : <b>tests/plan-de-test.pdf</b> (pour toi seule), fiches à envoyer dans "
                "<b>tests/missions</b>, messages dans <b>tests/messages-testeurs.pdf</b>, démarches légales dans <b>legal/etre-en-regle.pdf</b>.", small)]

def deco(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(ROSE); c.rect(0, A4[1] - 4 * mm, A4[0], 4 * mm, fill=1, stroke=0)
    c.setFont("Sans", 8); c.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Wura · aide-mémoire · {d.page}")
    c.restoreState()
SimpleDocTemplate(sys.argv[1], pagesize=A4, leftMargin=20*mm, rightMargin=20*mm, topMargin=16*mm, bottomMargin=16*mm,
                  title="Wura · aide-mémoire", author="Wura").build(s, onFirstPage=deco, onLaterPages=deco)
