import sys
src = open("plan_test.py").read()
exec(src.split("s = []")[0])
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm

def msg(title, when, text, note=None):
    blk = [Paragraph(title, h), Paragraph(when, lab), box(text, CREME)]
    if note: blk.append(Paragraph(note, small))
    return KeepTogether(blk)

s = [Paragraph("Wura · messages aux testeurs", title),
     Paragraph("Prêts à copier-coller. Remplace ce qui est entre crochets. Mis à jour le 23 octobre 2026.", sub)]

s.append(msg("1. Recrutement", "AVANT J1",
  "Coucou [prénom], je lance Wura, une appli qui aide à monter ses projets : une marque, une fête, une cérémonie, un CV, un budget. "
  "Je cherche quelques personnes pour la tester pendant 2 semaines avant l'ouverture. Comme tu [vends tes créations / as une fête bientôt / "
  "prépares une dot / cherches un emploi / fais tes ongles souvent / as un petit business], je pense que ça peut vraiment t'aider. "
  "C'est gratuit, ça prend environ 30 minutes au début, et tu me dis franchement ce qui ne va pas. Partante ?"))

s.append(msg("2. Lancement", "J1, À CELLES QUI ONT DIT OUI",
  "Merci d'avoir accepté ! Ton code de testeuse est <b>[CODE]</b>.<br/><br/>"
  "1. Va sur wurastudio.app et crée ton compte. Un code de confirmation t'arrive par email (regarde aussi les spams).<br/>"
  "2. Touche <b>« Mon avis »</b> en bas à droite et tape ton code : ta mission s'affiche, et tu coches les étapes au fur et à mesure.<br/>"
  "3. Si quelque chose bloque, te semble bizarre ou te plaît, dis-le-moi avec ce même bouton, même si ça te semble bête.<br/><br/>"
  "Fais-le sur ton téléphone, comme pour de vrai. Le tout premier chargement peut prendre une minute, c'est normal. "
  "Sois honnête : une critique m'aide plus qu'un compliment. Fin du test le [date J14].",
  "Codes : B1, B2, B3 (Brand) · E1, E2, E3 (Event) · C1, C2 (Carrière) · BE (Beauty) · M1 (Money) · OP (toi, parcours complet)."))

s.append(msg("3. Testeurs techniques", "J1, AVEC LEUR PDF (technique-frontend.pdf ou technique-backend.pdf)",
  "Salut [prénom], merci de m'aider. Ton code est <b>[TF ou TB]</b>. Tout est dans le PDF joint : ce qu'il faut tester, les règles et le format de rapport. "
  "En résumé : tu testes le vrai site wurastudio.app avec tes propres comptes, pas de test de charge ni de scan automatique, et si tu trouves une faille, "
  "tu me la dis à moi seule, en privé. Ce message vaut autorisation de tester dans ces limites jusqu'au [date J14]. "
  "Les bugs, tu peux les envoyer avec le bouton « Mon avis » une fois connecté."))

s.append(msg("4. Relance douce", "J5, SEULEMENT À CELLES QUI N'ONT RIEN COCHÉ (page Missions : « 0 sur X »)",
  "Coucou [prénom], tu as pu jeter un œil à Wura ? Si quelque chose t'a bloquée, même dès l'inscription, dis-le-moi, "
  "c'est exactement ce que je cherche à savoir."))

s.append(msg("5. Proposition d'appel", "J7, À CELLES TOUJOURS BLOQUÉES",
  "Tu aurais 10 minutes cette semaine pour un petit appel ? Tu me montres où tu en es, et je regarde avec toi ce qui coince."))

s.append(msg("6. Questionnaire de fin, première partie", "J14 · DEMANDE-LEUR DE RÉPONDRE EN VOCAL",
  "Le test se termine aujourd'hui, merci énormément ! Dernière chose, tu peux me répondre en vocal :<br/>"
  "1. En une phrase, Wura sert à quoi ?<br/>"
  "2. Qu'est-ce qui t'a bloquée ou énervée ?<br/>"
  "3. Qu'est-ce qui t'a le plus plu ?<br/>"
  "4. Note ton projet de 1 à 5. Qu'est-ce que tu as gardé ou utilisé pour de vrai ?<br/>"
  "5. Tu as partagé quelque chose (lien, invitation, PDF) ? Sinon, pourquoi ?<br/>"
  "6. Combien tu paierais pour ce projet ?"))

s.append(msg("7. Questionnaire de fin, seconde partie", "APRÈS SA RÉPONSE À LA QUESTION 6",
  "7. Le prix prévu est de [1 500 / 3 000] FCFA. Tu paierais ? Pourquoi ?<br/>"
  "8. Tu paierais plutôt par MoMo, par carte ou en main propre ?<br/>"
  "9. C'était lent ? Ça a consommé beaucoup de forfait ?<br/>"
  "10. Une seule chose à changer : laquelle ?",
  "Envoyer la question 7 à part évite que le prix influence sa réponse à la question 6."))

s.append(msg("8. Remerciement", "APRÈS SES RÉPONSES",
  "Merci pour ton temps et ta franchise, ça va vraiment changer l'appli. [Ton petit geste : crédit téléphone / accès gratuit à l'ouverture.] "
  "Je te tiens au courant du lancement !"))

s += [Spacer(1, 8), box("<b>Le jour de la fin</b> : espace de gestion, <b>Service, Réglages</b>, fermer « Mon avis ». "
                        "Puis <b>Retours, Exporter en tableur</b> pour ta synthèse.")]

def deco(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(ROSE); c.rect(0, A4[1] - 4 * mm, A4[0], 4 * mm, fill=1, stroke=0)
    c.setFont("Sans", 8); c.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Wura · messages aux testeurs · {d.page}")
    c.restoreState()
SimpleDocTemplate(sys.argv[1], pagesize=A4, leftMargin=20*mm, rightMargin=20*mm, topMargin=16*mm, bottomMargin=16*mm,
                  title="Wura · messages aux testeurs", author="Wura").build(s, onFirstPage=deco, onLaterPages=deco)
