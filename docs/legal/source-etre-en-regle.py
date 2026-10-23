import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

F = "/usr/share/fonts/truetype/"
pdfmetrics.registerFont(TTFont("Serif", F + "dejavu/DejaVuSerif.ttf"))
pdfmetrics.registerFont(TTFont("SerifB", F + "dejavu/DejaVuSerif-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Sans", F + "liberation/LiberationSans-Regular.ttf"))
pdfmetrics.registerFont(TTFont("SansB", F + "liberation/LiberationSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("SansI", F + "liberation/LiberationSans-Italic.ttf"))
from reportlab.lib.fonts import addMapping
addMapping("Sans", 0, 0, "Sans"); addMapping("Sans", 1, 0, "SansB"); addMapping("Sans", 0, 1, "SansI"); addMapping("Sans", 1, 1, "SansB")

CREME, BLUSH, ROSE, PRUNE = HexColor("#FCF8F6"), HexColor("#F1DED7"), HexColor("#B9837A"), HexColor("#3A2A2D")

title = ParagraphStyle("t", fontName="SerifB", fontSize=22, leading=27, textColor=PRUNE, spaceAfter=4)
sub = ParagraphStyle("s", fontName="Sans", fontSize=10.5, leading=14, textColor=ROSE, spaceAfter=10)
h = ParagraphStyle("h", fontName="SerifB", fontSize=14, leading=18, textColor=PRUNE, spaceBefore=12, spaceAfter=5)
p = ParagraphStyle("p", fontName="Sans", fontSize=10, leading=14.5, textColor=PRUNE, spaceAfter=4)
small = ParagraphStyle("sm", parent=p, fontSize=8.5, leading=12, textColor=HexColor("#6b5559"))
cell = ParagraphStyle("c", parent=p, spaceAfter=0)
cellB = ParagraphStyle("cb", parent=cell, fontName="SansB")

def box(text):
    t = Table([[Paragraph(text, cell)]], colWidths=[170 * mm])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), BLUSH), ("BOX", (0, 0), (-1, -1), 0, BLUSH),
                           ("LEFTPADDING", (0, 0), (-1, -1), 9), ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                           ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
    return t

def steps(rows):
    data = [[Paragraph("☐", cellB), Paragraph(f"<b>{a}</b><br/>{b}", cell)] for a, b in rows]
    t = Table(data, colWidths=[8 * mm, 162 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LINEBELOW", (0, 0), (-1, -2), 0.4, BLUSH),
                           ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                           ("LEFTPADDING", (0, 0), (-1, -1), 2)]))
    return t

s = []
s += [Paragraph("Wura · être en règle", title),
      Paragraph("Check-list à reprendre quand l'appli aura fait ses preuves. Préparée le 23 octobre 2026.", sub),
      box("<b>Pendant la période de test, rien de tout ceci n'est obligatoire.</b> Créer et mettre en ligne une application "
          "ne demande aucune démarche. Le code de Wura ouvre déjà tout gratuitement jusqu'au 1er janvier 2027 "
          "(période de lancement) : personne ne paie, tu n'encaisses rien. Les démarches deviennent utiles le jour où "
          "tu fais payer régulièrement.")]

s += [Paragraph("1. Déclarer ton activité", h),
      Paragraph("Vendre régulièrement est une activité commerciale. Pour une personne seule, une <b>entreprise individuelle</b> suffit "
                "(une société SARL n'a d'intérêt qu'avec des associées).", p),
      steps([("Préparer les pièces", "Pièce d'identité (CNI ou passeport), adresse à Cotonou, photo d'identité, nom commercial (Wura)."),
             ("Faire la demande en ligne sur monentreprise.bj", "Guichet unique de l'APIEx. Paiement par Mobile Money ou carte. "
              "Coût indiqué par un document du gouvernement : <b>10 000 FCFA</b> pour une entreprise individuelle (document non daté, "
              "vérifier le montant affiché sur le site avant de payer)."),
             ("Récupérer le RCCM et l'IFU", "Le RCCM (registre du commerce) et l'IFU (numéro fiscal) sont les deux documents demandés ensuite par KKiaPay."),
             ("Ouvrir un compte bancaire ou MoMo au nom de l'activité", "Facultatif au début, mais ça sépare ton argent personnel de celui de Wura.")])]

s += [Paragraph("2. Impôts", h),
      Paragraph("Une petite entreprise relève en général de la <b>TPS</b> (taxe professionnelle synthétique), un impôt unique calculé sur le "
                "chiffre d'affaires. D'après le Code général des impôts de 2022, elle concerne les activités de moins de 50 millions de FCFA "
                "de chiffre d'affaires par an, au taux de 5 %. Ces chiffres datent de 2022 : à confirmer pour 2026.", p),
      steps([("Demander ton régime fiscal", "Au guichet APIEx ou au centre des impôts de ton quartier, au moment de la déclaration."),
             ("Noter chaque vente", "Le tableau des paiements de Wura (admin) et ton historique MoMo ou KKiaPay servent de registre."),
             ("Faire tes déclarations aux dates prévues", "Demander les échéances à la Direction générale des impôts (DGI).")])]

s += [Paragraph("3. Données personnelles (APDP)", h),
      Paragraph("Wura garde des emails, des listes d'invitées, des photos de mains et des CV. Au Bénin, c'est encadré par le "
                "<b>Code du numérique</b> (loi 2017-20, modifiée en 2021) et contrôlé par l'<b>APDP</b>, l'Autorité de protection des données "
                "personnelles. Les sites publics béninois indiquent avoir fait une déclaration auprès d'elle.", p),
      steps([("Contacter l'APDP", "Site apdp.bj ou numéro vert <b>150</b> (gratuit). Demander quelle formalité s'applique à une application "
              "qui garde des comptes clientes et des photos."),
             ("Faire la déclaration demandée", "Garder le récépissé : il te protège en cas de plainte."),
             ("Relire ta politique de confidentialité", "Elle existe déjà dans l'appli (pages légales). Y ajouter ton nom ou ton entreprise, "
              "ton adresse, le numéro de déclaration APDP et une adresse pour les demandes des utilisatrices.")])]

s += [Paragraph("4. Paiements en ligne (KKiaPay)", h),
      steps([("Finir l'activation du compte KKiaPay", "Avec le RCCM, l'IFU et ta pièce d'identité. KKiaPay vérifie l'identité de tous ses "
              "marchands (règles contre le blanchiment) : ce n'est pas un soupçon contre toi."),
             ("Tester en local avec les clés de test", "Jamais les clés de test sur Render : en production le serveur vérifie chez le vrai KKiaPay "
              "et refuserait tout."),
             ("Poser les 3 vraies clés sur Render", "KKIAPAY_PUBLIC_KEY, KKIAPAY_PRIVATE_KEY, KKIAPAY_SECRET, puis le webhook "
              "https://api.wurastudio.app/billing/webhook dans KKiaPay."),
             ("Avant le 1er janvier 2027", "Décider si la période gratuite s'arrête à cette date (LAUNCH_FREE_UNTIL dans le code) ou si elle est prolongée.")])]

s += [Paragraph("5. Mentions sur le site", h),
      steps([("Mentions légales", "Ton nom ou celui de l'entreprise, numéro RCCM et IFU, adresse, contact, hébergeurs (Vercel, Render)."),
             ("Conditions de vente", "Prix en FCFA, ce que débloque un paiement, ce qui se passe en cas de problème (remboursement ou non).")])]

s += [Spacer(1, 10),
      Paragraph("<b>L'ordre conseillé</b> : 1, puis 3, puis 4, le tout avant de couper la période gratuite. Le 2 suit automatiquement le 1.", p),
      Spacer(1, 6),
      Paragraph("Ce document n'est pas un avis juridique ni fiscal. Montants et règles à confirmer auprès de l'APIEx (monentreprise.bj), "
                "de la DGI et de l'APDP (apdp.bj, 150). Sources : gouv.bj (frais de création), guide pratique APIEx, guides ADPME 2026, "
                "Code général des impôts 2022 (via Grant Thornton), politique de confidentialité de gouv.bj (déclaration APDP).", small)]

def deco(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(ROSE); c.rect(0, A4[1] - 4 * mm, A4[0], 4 * mm, fill=1, stroke=0)
    c.setFont("Sans", 8); c.setFillColor(ROSE); c.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Wura · {d.page}")
    c.restoreState()

doc = SimpleDocTemplate(sys.argv[1], pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                        title="Wura · être en règle", author="Wura")
doc.build(s, onFirstPage=deco, onLaterPages=deco)
