import sys, os, re
src = open("plan_test.py").read()
# Réutilise polices, couleurs, styles, fiches et helpers du plan, sans construire le plan lui-même.
head = src.split("s = []")[0]
fiches_src = src[src.index("fiches = ["):src.index("s += [PageBreak(), Paragraph(\"Les fiches de mission\", h),")]
exec(head); exec(fiches_src)
def steps(items):
    data = [[Paragraph(f"<b>{i}.</b>", cell), Paragraph(t, cell)] for i, t in enumerate(items, 1)]
    t = Table(data, colWidths=[7 * mm, W - 7 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 2),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 2), ("LEFTPADDING", (0, 0), (-1, -1), 1)]))
    return t
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm

out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def deco(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(ROSE); c.rect(0, A4[1] - 4 * mm, A4[0], 4 * mm, fill=1, stroke=0)
    c.setFont("Sans", 8); c.drawRightString(A4[0] - 20 * mm, 10 * mm, "Wura · test")
    c.restoreState()
def build(fname, story, t):
    SimpleDocTemplate(os.path.join(out, fname), pagesize=A4, leftMargin=20*mm, rightMargin=20*mm, topMargin=18*mm,
                      bottomMargin=18*mm, title=t, author="Wura").build(story, onFirstPage=deco, onLaterPages=deco)

INTRO = ("Merci d'avoir accepté de tester Wura. Ta mission est juste en dessous. Fais-la sur ton propre téléphone, comme tu le ferais "
         "pour de vrai, quand tu veux pendant les 2 prochaines semaines.")
CONSEILS = ["Le site : <b>wurastudio.app</b>. Crée ton compte avec ton email, un code de confirmation t'y attend (regarde aussi les spams).",
            "Le tout premier chargement peut prendre une minute : c'est normal, attends un peu.",
            "Si quelque chose bloque, t'énerve, te semble bizarre ou te plaît : touche le bouton <b>« Mon avis »</b> en bas à droite de l'écran. "
            "Choisis ce qui se passe, écris quelques mots, indique l'étape de ta mission et ajoute une capture si tu veux. Même si ça te semble bête.",
            "Tu n'as rien d'autre à préciser : l'écran où tu étais et ton téléphone sont joints tout seuls.",
            "Sois honnête. Une critique m'aide beaucoup plus qu'un compliment.",
            "Il n'y a pas de bonne ou de mauvaise façon de faire : si tu ne trouves pas quelque chose, c'est l'appli qui est à revoir, pas toi."]
CODES = ["B1","B2","B3","E1","E2","E3","C1","C2","BE","M1"]
for (name, mission, etapes, _obs, _savoir), code in zip(fiches, CODES):
    num, studio = name.split(" · ", 1)
    st = [Paragraph("Ta mission Wura", title), Paragraph(f"Testeuse n° {num} · {studio.split(',')[0]}", sub),
          Paragraph(INTRO, p), Spacer(1, 4), box(f"<b>Ton code de testeuse : {code}</b><br/>Sur wurastudio.app, touche « Mon avis » en bas à droite, "
          f"tape <b>{code}</b> : ta mission et ses étapes s'affichent, et tu les coches au fur et à mesure."),
          Spacer(1, 6), box(f"<b>Ta mission</b> : {mission}", CREME),
          Paragraph("Les étapes", h), steps(etapes), Paragraph("Bon à savoir", h), *bullets(CONSEILS),
          Spacer(1, 8), Paragraph("Dans 2 semaines, je te poserai quelques questions sur ce que tu as vécu. Merci encore !", p)]
    slug = re.sub(r"[^a-z]+", "-", studio.split(",")[0].lower().replace("è", "e")).strip("-")
    build(f"testeuse-{int(num):02d}-{slug}.pdf", st, f"Mission Wura n° {num}")

REGLES = ["Tu testes le vrai site (wurastudio.app, API sur api.wurastudio.app), avec tes propres comptes. Crée-en deux pour vérifier qu'un compte ne voit rien de l'autre.",
          "Pas de test de charge, pas de robot qui envoie des milliers de requêtes, pas d'outil de scan automatique : chaque génération coûte de l'argent, "
          "et au-delà d'un plafond quotidien plus aucune photo ne sort pour personne.",
          "Ne touche à aucune donnée qui n'est pas à toi. Si tu tombes sur celle de quelqu'un d'autre, arrête-toi là et préviens-moi.",
          "Une faille se signale à moi seule, en privé, et ne se raconte à personne avant d'être corrigée.",
          "Ce document vaut autorisation de tester dans ces limites, du jour de réception jusqu'à la fin du test (2 semaines)."]
RAPPORT = ["Par le bouton « Mon avis » de l'appli (type « C'est bizarre » ou « Je suis bloquée »), ou par message pour une faille",
           "Où : l'écran ou l'adresse", "Les étapes pour reproduire", "Ce qui était attendu", "Ce qui s'est passé (capture ou copie de la réponse)",
           "Gravité : bloquant, gênant ou détail", "Navigateur et téléphone utilisés"]
TECH = [("frontend", "Testeur frontend",
         "Chercher tout ce qui casse dans l'interface, pas donner un avis sur le design.",
         ["Parcourir tous les écrans sur 2 téléphones et 2 navigateurs (Chrome Android, Safari iPhone)",
          "Garder la console ouverte : noter chaque erreur, y compris les refus de la politique de sécurité (« Refused to... »)",
          "Ouvrir un lien d'invitation et un lien de mot de passe oublié dans un onglet où l'appli est <b>déjà ouverte</b>",
          "Couper le réseau sur un projet déjà ouvert : que reste-t-il lisible ?",
          "Mesurer le premier chargement et le poids des pages (Lighthouse, onglet Réseau)",
          "Télécharger le PDF du CV, l'invitation et l'image de statut",
          "Zoom à 200 %, et un passage avec le lecteur d'écran du téléphone"]),
        ("backend", "Testeur backend et sécurité",
         "Chercher si les données d'une cliente peuvent être lues ou modifiées par quelqu'un d'autre.",
         ["Avec deux comptes : lire, modifier ou supprimer le projet de l'autre via l'API",
          "Lire le contenu complet d'un projet verrouillé (payant) sans l'avoir débloqué",
          "Obtenir une session sans avoir confirmé son email ; réutiliser un vieux jeton après changement de mot de passe",
          "Ouvrir l'espace admin (#/admin-paiements et les routes /admin) sans en avoir le droit",
          "Envoyer une photo trop lourde, qui n'est pas une image, ou mal formée (photo de main, capture d'écran)",
          "Le formulaire public de réponse à une invitation : écraser la réponse d'un autre invité, envoyer du HTML",
          "Vérifier que chaque message d'erreur est clair et ne montre rien de technique à une cliente"])]
for (slug, nom, but, etapes), code in zip(TECH, ["TF", "TB"]):
    st = [Paragraph("Ta mission Wura", title), Paragraph(nom, sub),
          box(f"<b>Ton code : {code}</b>. Tape-le dans « Mon avis » (en bas à droite une fois connecté) pour cocher tes points de test dans l'appli."),
          Spacer(1, 6), box(f"<b>Le but</b> : {but}", CREME), Paragraph("À tester", h), steps(etapes),
          Paragraph("Les règles", h), *bullets(REGLES),
          Paragraph("Pour chaque problème, envoie-moi", h), *bullets(RAPPORT),
          Spacer(1, 6), Paragraph("Rapport attendu au plus tard 10 jours après réception. Merci pour ton aide !", p)]
    build(f"technique-{slug}.pdf", st, f"Mission Wura · {nom}")
