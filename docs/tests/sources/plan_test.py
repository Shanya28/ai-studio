import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, PageBreak
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.fonts import addMapping

F = "/usr/share/fonts/truetype/"
pdfmetrics.registerFont(TTFont("SerifB", F + "dejavu/DejaVuSerif-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Sans", F + "liberation/LiberationSans-Regular.ttf"))
pdfmetrics.registerFont(TTFont("SansB", F + "liberation/LiberationSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("SansI", F + "liberation/LiberationSans-Italic.ttf"))
pdfmetrics.registerFont(TTFont("Sym", F + "dejavu/DejaVuSans.ttf"))
addMapping("Sans", 0, 0, "Sans"); addMapping("Sans", 1, 0, "SansB"); addMapping("Sans", 0, 1, "SansI"); addMapping("Sans", 1, 1, "SansB")

CREME, BLUSH, ROSE, PRUNE = HexColor("#FCF8F6"), HexColor("#F1DED7"), HexColor("#B9837A"), HexColor("#3A2A2D")
W = 170 * mm

title = ParagraphStyle("t", fontName="SerifB", fontSize=22, leading=27, textColor=PRUNE, spaceAfter=4)
sub = ParagraphStyle("s", fontName="Sans", fontSize=10.5, leading=14, textColor=ROSE, spaceAfter=10)
h = ParagraphStyle("h", fontName="SerifB", fontSize=14, leading=18, textColor=PRUNE, spaceBefore=12, spaceAfter=6)
h3 = ParagraphStyle("h3", fontName="SerifB", fontSize=12, leading=15, textColor=PRUNE, spaceAfter=3)
p = ParagraphStyle("p", fontName="Sans", fontSize=9.6, leading=13.6, textColor=PRUNE, spaceAfter=4)
lab = ParagraphStyle("lab", parent=p, fontName="SansB", fontSize=8.2, textColor=ROSE, spaceAfter=1, spaceBefore=3)
small = ParagraphStyle("sm", parent=p, fontSize=8.5, leading=12, textColor=HexColor("#6b5559"))
cell = ParagraphStyle("c", parent=p, spaceAfter=0)
cellB = ParagraphStyle("cb", parent=cell, fontName="SansB")
box_ = ParagraphStyle("bx", parent=cell)

def box(text, bg=BLUSH):
    t = Table([[Paragraph(text, box_)]], colWidths=[W])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), bg), ("LEFTPADDING", (0, 0), (-1, -1), 9),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 9), ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
    return t

def table(rows, widths, head=True):
    data = [[Paragraph(str(c), cellB if (head and i == 0) else cell) for c in r] for i, r in enumerate(rows)]
    t = Table(data, colWidths=widths, repeatRows=1 if head else 0)
    st = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("LINEBELOW", (0, 0), (-1, -1), 0.4, BLUSH),
          ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4), ("LEFTPADDING", (0, 0), (-1, -1), 4)]
    if head: st.append(("BACKGROUND", (0, 0), (-1, 0), BLUSH))
    t.setStyle(TableStyle(st))
    return t

def checks(items):
    data = [[Paragraph('<font name="Sym">☐</font>', cell), Paragraph(i, cell)] for i in items]
    t = Table(data, colWidths=[6 * mm, W - 6 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 1.5),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5), ("LEFTPADDING", (0, 0), (-1, -1), 1)]))
    return t

def bullets(items):
    return [Paragraph("· " + i, p) for i in items]

s = []

# ---------- Page 1 : le cadre ----------
s += [Paragraph("Wura · plan de test", title),
      Paragraph("10 testeuses pour le produit, 2 testeurs techniques pour le frontend et le backend, 2 semaines. Préparé le 23 octobre 2026.", sub),
      box("<b>Le but n'est pas de savoir si les testeuses aiment Wura.</b> C'est de répondre à 6 questions précises "
          "(page suivante) avec des faits : ce qu'elles ont réussi à faire seules, où elles ont bloqué, ce qu'elles ont "
          "vraiment utilisé ou partagé, et combien elles paieraient. Chaque fiche de mission dit ce qu'il faut observer pour y répondre.")]

s += [Paragraph("Les 10 testeuses", h),
      table([["N°", "Studio", "Profil à recruter", "Pourquoi"],
             ["1", "Brand", "Vend déjà (vêtements, mode) sur Instagram ou WhatsApp", "Studio vedette : la plus exigeante, compare à ce qu'elle fait déjà"],
             ["2", "Brand", "Veut lancer sa marque (cosmétiques, bougies, bijoux), ne vend pas encore", "Le cas idéal du produit : de l'idée floue au projet monté"],
             ["3", "Brand", "Petite activité food (pâtisserie, jus), peu à l'aise avec le numérique", "Teste si l'appli marche sans aide"],
             ["4", "Event", "Organise une fête réelle (anniversaire, sortie) dans les 2 mois", "Invitation et réponses des invités en conditions réelles"],
             ["5", "Event, cérémonie", "Dot, mariage ou baptême dans sa famille", "Temps, pagne, cotisations, rôles : le plus complexe"],
             ["6", "Event + Money", "Petit budget, une fête ou un projet à financer", "Budget et épargne, et lien entre les deux"],
             ["7", "Carrière", "Cherche un emploi ou un stage, métier hors tech (commerce, santé, administration)", "CV et lettre pour tous les métiers"],
             ["8", "Carrière", "A un entretien prévu (stage, emploi, concours)", "Préparation d'entretien et planning de révision"],
             ["9", "Beauty", "Fait ses ongles régulièrement", "Nail art avec photo de sa main"],
             ["10", "Money", "A un petit business (revente, coiffure, couture)", "Prix et marges, point mort"]],
            [9 * mm, 24 * mm, 70 * mm, 67 * mm]),
      Spacer(1, 6),
      Paragraph("<b>Critères pour tous</b> : un vrai besoin dans les semaines qui viennent ; 18 à 35 ans ; au moins 4 Android "
                "d'entrée de gamme ; au moins 4 personnes que tu ne connais pas bien (amies d'amies, clientes) ; 3 ou 4 qui "
                "pourraient vraiment payer (n° 1, 2, 5, 10). <b>Bonus gratuit</b> : les invités des testeuses 4, 5 et 6 testent "
                "la page d'invitation sans le savoir.", p)]

# ---------- Les 6 questions ----------
s += [PageBreak(), Paragraph("Les 6 questions auxquelles le test doit répondre", h),
      table([["Question", "Comment on le mesure", "Réussi si", "Si c'est raté"],
             ["<b>1. Comprend-elle Wura sans explication ?</b>", "Après 1 minute sur l'accueil : « à ton avis, ça sert à quoi ? »",
              "8 sur 10 l'expliquent avec leurs mots", "Revoir l'accueil et le premier écran avant tout le reste"],
             ["<b>2. Arrive-t-elle à s'inscrire ?</b>", "Code reçu, compte confirmé, sans ton aide", "9 sur 10",
              "Regarder Resend (Logs) : spams, délais. C'est bloquant"],
             ["<b>3. Le projet généré est-il utilisable ?</b>", "Note de 1 à 5, et « qu'as-tu gardé tel quel ? »",
              "Moyenne de 4 ou plus, au moins une partie utilisée pour de vrai", "Lister les parties jugées fausses ou génériques, studio par studio"],
             ["<b>4. La partage-t-elle ?</b>", "Lien d'invitation ou vitrine envoyé à de vraies personnes",
              "Testeuses 1, 2, 4, 5 partagent", "Comprendre pourquoi : honte du rendu, pas trouvé le bouton, pas confiance"],
             ["<b>5. Paierait-elle ?</b>", "« Tu paierais combien ? » avant de donner le prix, puis réaction au vrai prix",
              "La moitié accepte 1 500 (Event) ou 3 000 FCFA (Brand)", "Revoir prix ou contenu payant avant le 1er janvier 2027"],
             ["<b>6. Ça marche sur son téléphone ?</b>", "Lenteurs, photos absentes, écrans cassés, forfait consommé",
              "Aucun blocage sur Android d'entrée de gamme", "Corriger avant d'ouvrir à plus de monde"]],
            [37 * mm, 47 * mm, 40 * mm, 46 * mm]),
      Spacer(1, 6),
      box("<b>Ce que tu dois conclure à la fin</b>, en une page : pour chaque question, réussi ou raté, avec les faits. Puis "
          "les 3 problèmes à corriger en premier, et une décision : ouvrir Wura à plus de monde, ou faire un deuxième tour de test après corrections. "
          "Les coûts réels de chaque projet (journal <i>ai_calls</i> dans la base Neon) servent aussi à fixer les futurs prix et limites."),
      Paragraph("Règles pendant les séances", h),
      *bullets(["Tu donnes la mission, puis tu te tais. Si elle demande « je clique où ? », réponds « qu'est-ce que tu ferais ? ».",
                "Tu notes ce qu'elle <b>fait</b>, pas seulement ce qu'elle dit : où elle hésite, ce qu'elle relit, ce qu'elle ignore.",
                "Tu demandes « qu'est-ce que tu cherches là ? » quand elle hésite plus de 10 secondes.",
                "Tu ne te défends pas. Une critique est une information, pas une attaque.",
                "Au moins 4 séances en direct (en personne ou appel vidéo avec partage d'écran) : n° 1, 3, 5 et 8 en priorité."])]

# ---------- Fiches de mission ----------
fiches = [
    ("1 · Brand, vendeuse active",
     "Crée dans Wura le projet de ta marque actuelle, comme si tu la relançais.",
     ["Ouvrir le studio Marque et décrire sa marque avec ses mots", "Choisir une palette", "Lire l'onglet Marque : noms, slogan, logo",
      "Regarder les photos : packaging (Produits), publication Instagram (Lancement)", "Remplir les prix de sa collection dans Produits", "Ajouter la vraie photo d'au moins une pièce (onglet Produits)",
      "Ouvrir Boutique et copier le lien"],
     ["Les noms et slogans : en garderait-elle un ?", "Les photos ressemblent-elles à son univers ?",
      "Enverrait-elle le lien de la vitrine à une cliente ?"],
     "La vitrine est-elle assez bonne pour remplacer ou compléter son Instagram ? Question 4 et 5."),
    ("2 · Brand, marque à lancer",
     "Tu as une idée de marque mais rien de prêt. Monte-la dans Wura de A à Z.",
     ["Décrire son idée même floue", "Parcourir Marque, Produits, Boutique, Lancement",
      "Régénérer une partie qui ne lui plaît pas, ou utiliser Ajuster", "Partager le lien de la vitrine à 2 amies"],
     ["Part-elle avec un projet clair qu'elle n'avait pas avant ?", "Comprend-elle Ajuster et Régénérer sans aide ?",
      "Le plan de lancement est-il faisable pour elle ?"],
     "C'est la promesse de Wura : idée floue, projet monté. Question 3."),
    ("3 · Brand, peu à l'aise avec le numérique",
     "Crée la marque de ton activité. <b>Séance en direct, sans aucune aide.</b>",
     ["S'inscrire seule (code reçu par email)", "Créer le projet Brand", "Trouver les prix et la vitrine"],
     ["Chaque endroit où elle bloque ou hésite", "Les mots qu'elle ne comprend pas", "Le temps d'attente pendant la génération : patiente-t-elle ?"],
     "Wura est-il utilisable par quelqu'un qui n'utilise que WhatsApp ? Question 1, 2 et 6."),
    ("4 · Event, une vraie fête",
     "Prépare ta vraie fête avec Wura et envoie l'invitation à tes vrais invités.",
     ["Créer le projet avec la date, le lieu, le nombre d'invités, le budget", "Lire le budget, le planning, la liste de courses",
      "Télécharger l'invitation ou l'image pour le statut", "Partager le lien d'invitation", "Suivre les réponses des invités"],
     ["Les quantités et le budget lui semblent-ils réalistes pour Cotonou ?", "Combien d'invités répondent par le lien ?",
      "Les invités comprennent-ils la page sans explication ?"],
     "L'invitation en ligne est-elle adoptée par de vrais invités ? Question 4."),
    ("5 · Event, cérémonie",
     "Organise la dot, le mariage ou le baptême de ta famille dans Wura.",
     ["Choisir le type de cérémonie et ses temps (veillée, mairie, église...)", "Régler le pagne : porteuses, prix de la pièce",
      "Noter des cotisations réelles", "Attribuer des rôles", "Relancer une personne par WhatsApp"],
     ["Les temps et l'organisation collent-ils aux habitudes de sa famille ?", "Le calcul du pagne et des cotisations est-il juste ?",
      "Le message de relance est-il assez poli pour être envoyé à une tante ?"],
     "Les cérémonies valent-elles 3 000 FCFA ? Question 3 et 5."),
    ("6 · Event + Money, petit budget",
     "Prépare une fête avec un budget serré, puis fais ton budget du mois dans Money.",
     ["Créer un projet Event avec un petit budget", "Créer un projet Money : budget 50/30/20 ou challenge d'épargne",
      "Comparer : le budget de la fête tient-il dans son mois ?"],
     ["Les montants sont-ils réalistes ?", "Les enveloppes MoMo et cash lui parlent-elles ?",
      "Ferait-elle le lien entre les deux studios seule ?"],
     "Money apporte-t-il quelque chose ou fait-il doublon ? Question 3."),
    ("7 · Carrière, candidature",
     "Prépare ta vraie candidature pour une offre que tu vises.",
     ["Créer un projet Carrière, entrée candidature, avec le poste et l'entreprise", "Relire le CV et la lettre",
      "Remplir ses coordonnées au-dessus du CV", "Télécharger en PDF"],
     ["Le CV invente-t-il quelque chose (date, chiffre, expérience) ? <b>Il ne doit jamais le faire</b>",
      "Le vocabulaire correspond-il à son métier ?", "Enverrait-elle ce PDF à un recruteur ?"],
     "Carrière marche-t-il hors de la tech ? Question 3."),
    ("8 · Carrière, entretien",
     "Prépare ton vrai entretien avec Wura.",
     ["Créer un projet Carrière, entrée entretien, avec la date", "Lire les questions probables et les exercices",
      "Suivre le planning de révision pendant quelques jours", "Lire Jour J"],
     ["Les questions ressemblent-elles à celles posées en vrai ? (à lui demander après l'entretien)",
      "Suit-elle le planning de révision plusieurs jours de suite, ou l'abandonne-t-elle ?"],
     "La préparation d'entretien aide-t-elle vraiment le jour J ? Question 3."),
    ("9 · Beauty, ongles",
     "Trouve ta prochaine pose d'ongles avec Wura.",
     ["Créer un projet Beauty avec le focus ongles", "Choisir la forme de ses ongles, écrire son envie",
      "Ajouter une photo de sa main", "Regarder les looks et les photos", "Montrer un concept à sa nail tech"],
     ["Le premier concept reprend-il bien son envie ?", "La photo retouchée ressemble-t-elle à sa main ?",
      "Sa nail tech comprend-elle la description ?"],
     "Beauty fait-il mieux que Pinterest ? Question 3."),
    ("10 · Money, petit business",
     "Calcule si ton activité est rentable.",
     ["Créer un projet Money, entrée rentabilité", "Entrer ses vrais prix et coûts", "Lire le point mort et les leviers"],
     ["Les calculs sont-ils justes avec ses chiffres ?", "Comprend-elle « point mort » et « marge » ?",
      "Va-t-elle changer un prix après ça ?"],
     "Money est-il assez utile pour garder ce studio ? Question 3."),
]
s += [PageBreak(), Paragraph("Les fiches de mission", h),
      Paragraph("Une fiche par personne. Envoie-lui seulement la ligne « Mission » et les étapes ; garde pour toi « À observer » et « Ce qu'on veut savoir ».", p)]
for name, mission, etapes, observe, savoir in fiches:
    blk = [Spacer(1, 6), Paragraph(name, h3), Paragraph("MISSION", lab), Paragraph(mission, p),
           Paragraph("ÉTAPES", lab), checks(etapes), Paragraph("À OBSERVER", lab), *bullets(observe),
           Paragraph("CE QU'ON VEUT SAVOIR", lab), Paragraph(savoir, p)]
    s.append(KeepTogether(blk))

# ---------- Calendrier ----------
s += [PageBreak(), Paragraph("Les 2 testeurs techniques", h),
      Paragraph("Deux développeurs de confiance, à qui tu demandes de chercher ce qui casse, pas de donner leur avis sur le design. "
                "Ils testent en parallèle des testeuses, avec leurs propres comptes.", p),
      table([["", "Testeur frontend", "Testeur backend et sécurité"],
             ["Profil", "Développeur web, à l'aise avec les outils du navigateur (console, réseau)", "Développeur qui connaît les API, l'authentification, idéalement un peu de sécurité"],
             ["Ce qu'il teste",
              "Tous les écrans sur 2 téléphones et 2 navigateurs (Chrome Android, Safari iPhone) ; erreurs dans la console ; "
              "liens partagés ouverts dans un onglet déjà ouvert (invitation, réinitialisation du mot de passe) ; mode hors ligne ; "
              "lenteur au premier chargement et poids des pages ; téléchargements (PDF du CV, invitation, image de statut) ; "
              "lecture d'écran et zoom",
              "Peut-on voir ou modifier le projet d'un autre compte ? Lire le contenu d'un projet verrouillé ? Se connecter sans confirmer l'email ? "
              "Ouvrir l'espace admin ? Envoyer une photo trop lourde ou qui n'est pas une image ? Abuser du formulaire de réponse public ? "
              "Les messages d'erreur sont-ils clairs ?"],
             ["Ce qu'on veut savoir", "Le site marche-t-il partout sans écran cassé ? Question 6.", "Les données d'une cliente sont-elles protégées des autres ? C'est la question 7."]],
            [26 * mm, 72 * mm, 72 * mm]),
      Spacer(1, 6),
      box("<b>Règles à leur donner par écrit</b>, parce qu'ils testent le vrai site : pas de test de charge ni de robot qui envoie des "
          "milliers de requêtes (chaque génération coûte de l'argent Gemini, et au-delà de 10 $ par jour plus aucune photo ne sort pour personne) ; "
          "pas d'outil de scan automatique ; ils ne touchent qu'à leurs propres comptes et projets ; une faille trouvée se signale à toi seule, "
          "en privé, et ne se raconte à personne avant d'être corrigée. Ton autorisation écrite (un message suffit) les couvre."),
      Paragraph("<b>Format de rapport</b> demandé pour chaque problème : où (écran ou adresse), les étapes pour le reproduire, ce qui était attendu, "
                "ce qui s'est passé, une capture, et la gravité (bloquant, gênant, détail). Tu peux me transmettre leurs rapports tels quels : je corrige à partir de là.", p),
      Paragraph("<b>Question 7, pour eux seuls : le site est-il solide et sûr ?</b> Réussi si aucune donnée d'un compte n'est accessible depuis un autre "
                "et aucun écran n'est cassé sur les 4 combinaisons téléphone et navigateur. Si c'est raté, on corrige <b>avant</b> d'ouvrir à plus de monde, sans discussion.", p)]

s += [PageBreak(), Paragraph("Le calendrier", h),
      table([["Quand", "Quoi"],
             ["Avant J1", "Faire toi-même le parcours complet sur ton téléphone. Recruter les 10. Trouver les 2 testeurs techniques."],
             ["J1", "Message de lancement et mission envoyés à chacune en privé. Testeurs techniques : consignes envoyées."],
             ["J1 à J4", "Séances en direct avec n° 1, 3, 5, 8. Les autres font leur mission seules."],
             ["J5", "Relance douce, une par une : « Tu as pu commencer ? Un souci ? »"],
             ["J7", "Appel de 10 minutes avec celles qui n'ont pas commencé ou ont bloqué."],
             ["J8 à J13", "Usage libre. Les testeuses 4, 5 et 6 partagent leurs invitations. Rapport des testeurs techniques à J10."],
             ["J14", "Questionnaire de fin. Remerciements."],
             ["J15 à J17", "Tu remplis le tableau des 6 questions et tu choisis les 3 corrections prioritaires."]],
            [30 * mm, 140 * mm]),
      Paragraph("Ton carnet d'observation", h),
      Paragraph("<b>Codes de mission</b> : B1, B2, B3 (Brand), E1, E2, E3 (Event), C1, C2 (Carrière), BE (Beauty), M1 (Money), "
                "TF et TB (testeurs techniques). Chaque personne tape son code dans « Mon avis » et coche ses étapes dans l'appli ; "
                "tu vois l'avancement de chacune en haut de la page Retours de test.", p),
      Paragraph("Les retours envoyés par le bouton « Mon avis » arrivent dans <b>Profil, Espace admin, Retours de test</b> "
                "(wurastudio.app/#/admin-retours), avec l'écran, l'étape et le téléphone. Coche « Traité » une fois corrigé ou répondu. "
                "Le carnet ci-dessous sert pour ce que tu vois toi-même pendant les séances en direct.", p),
      Paragraph("Une ligne par problème vu. Trie ensuite par gravité : <b>bloquant</b> (elle n'a pas pu continuer), <b>gênant</b> "
                "(elle a contourné), <b>détail</b>.", p),
      table([["Qui", "Écran", "Ce qui s'est passé", "Gravité", "Question n°"],
             ["n° 3", "Inscription", "Exemple : n'a pas trouvé le code, il était dans les spams", "Bloquant", "2"],
             ["", "", "", "", ""], ["", "", "", "", ""], ["", "", "", "", ""], ["", "", "", "", ""]],
            [14 * mm, 28 * mm, 82 * mm, 22 * mm, 24 * mm])]

# ---------- Messages ----------
s += [Paragraph("Message de recrutement", h),
      box("Coucou [prénom], je lance Wura, une appli qui aide à monter ses projets : une marque, une fête, une cérémonie, "
          "un CV, un budget. Je cherche 10 personnes pour la tester pendant 2 semaines avant l'ouverture. "
          "Comme tu [as une fête bientôt / vends tes créations / cherches un stage], je pense que ça peut vraiment t'aider. "
          "C'est gratuit, ça te prend environ 30 minutes au début, et tu me dis franchement ce qui ne va pas. Partante ?", CREME),
      Paragraph("Message de lancement (en privé, à chacune)", h),
      box("Merci d'avoir accepté de tester Wura. Le site : wurastudio.app. Ta mission est juste en dessous. "
          "Trois choses : 1) fais-la sur ton propre téléphone, comme tu le ferais pour de vrai ; 2) si quelque chose bloque, "
          "touche le bouton « Mon avis » en bas à droite de l'écran, même si ça te semble bête ; 3) sois honnête, c'est ce qui m'aide le plus. "
          "Le premier chargement peut prendre une minute, c'est normal. Fin du test dans 2 semaines.", CREME)]

# ---------- Questionnaire ----------
s += [PageBreak(), Paragraph("Questionnaire de fin (J14)", h),
      Paragraph("À poser par message vocal ou en appel si possible : les réponses sont plus riches qu'à l'écrit.", p),
      table([["", "Question", "Sert à"],
             ["1", "En une phrase, Wura sert à quoi ?", "Q1"],
             ["2", "Qu'est-ce qui t'a bloquée ou énervée ?", "Q6"],
             ["3", "Qu'est-ce qui t'a le plus plu ?", "Q3"],
             ["4", "Note ton projet de 1 à 5. Qu'as-tu gardé ou utilisé pour de vrai ?", "Q3"],
             ["5", "As-tu partagé quelque chose (lien, invitation, PDF) ? À qui ? Sinon, pourquoi ?", "Q4"],
             ["6", "Combien paierais-tu pour ce projet ? (avant de donner le prix)", "Q5"],
             ["7", "Le prix est de [1 500 / 3 000] FCFA. Tu paierais ? Pourquoi ?", "Q5"],
             ["8", "Paierais-tu plus facilement par MoMo, par carte, ou en main propre ?", "Q5"],
             ["9", "Le site était-il lent ? A-t-il consommé beaucoup de forfait ?", "Q6"],
             ["10", "À qui le conseillerais-tu ?", "Bouche-à-oreille"],
             ["11", "Une seule chose à changer : laquelle ?", "Priorités"]],
            [8 * mm, 132 * mm, 30 * mm]),
      Spacer(1, 8),
      Paragraph("<b>Remerciement</b> : prévois un petit geste (crédit téléphone, ou un accès gratuit quand le payant ouvrira, "
                "si tu le décides). Annonce-le à la fin, pas au recrutement, pour ne pas attirer des testeuses qui ne viennent que pour ça.", small)]

def deco(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(ROSE); c.rect(0, A4[1] - 4 * mm, A4[0], 4 * mm, fill=1, stroke=0)
    c.setFont("Sans", 8); c.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Wura · plan de test · {d.page}")
    c.restoreState()

doc = SimpleDocTemplate(sys.argv[1], pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                        title="Wura · plan de test", author="Wura")
doc.build(s, onFirstPage=deco, onLaterPages=deco)
