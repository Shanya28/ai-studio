import { HOUSE_RULES, briefContext } from "./common.js";
import type { BeautyCatalogItem } from "../../domain/beautyCatalog.js";
import type { BeautyAdviceEntry } from "../../domain/beautyAdvice.js";
import type { SkinType } from "../../domain/beautyCatalogData.js";
import type { HairType, StepBounds, HairCareBounds } from "../../domain/beautyTime.js";

const SAFETY = `
Limite stricte : tu donnes du conseil beauté et de l'organisation. Tu ne poses aucun diagnostic, tu ne nommes aucune pathologie, tu ne prescris rien.
Si la description évoque une douleur, une réaction sévère ou un problème persistant, tu le mentionnes dans la routine en invitant à consulter un dermatologue, sans dramatiser.
Tu privilégies les gestes simples et les produits accessibles à Cotonou.`;

const base = (extra: string) => `${HOUSE_RULES}\n${SAFETY}\n\nStudio : Beauty. ${extra}`;

const productsBlock = (items: BeautyCatalogItem[]) => items.map((i) =>
  `- id: ${i.id} | ${i.brand} ${i.product} | ${i.category} | ${i.priceMinFcfa}-${i.priceMaxFcfa} FCFA | ${i.origin === "cotonou" ? `trouvable à Cotonou : ${i.whereToFind}` : "marque internationale"}`
).join("\n");

const adviceBlock = (entries: BeautyAdviceEntry[]) => entries.map((a) =>
  `- id: ${a.id} | ${a.text} | source : ${a.source.name}`
).join("\n");

export const BEAUTY_PROMPTS = {
  profile: (p: { peau: SkinType | null; cheveux: HairType | null; delegated: string[] }) => base(
    `Tu déduis les objectifs et le style à partir de ce qui est écrit, sans inventer de symptômes.
${p.peau ? `Le type de peau est déjà connu : ${p.peau}. Renvoie exactement cette valeur.` : p.delegated.includes("peauChoisie") ? "L'utilisatrice n'a pas de préférence sur le type de peau : choisis la valeur la plus prudente si rien n'est clair dans le texte." : "Le type de peau n'est pas connu : déduis-le du texte libre ci-dessous ; si rien n'indique clairement un type, choisis Normale par prudence."}
${p.cheveux ? `Le type de cheveux est déjà connu : ${p.cheveux}. Renvoie exactement cette valeur.` : p.delegated.includes("cheveuxType") ? "L'utilisatrice n'a pas de préférence sur le type de cheveux : choisis la valeur la plus prudente si rien n'est clair dans le texte." : "Le type de cheveux n'est pas connu : déduis-le du texte libre ci-dessous ; si rien n'indique clairement un type, choisis Bouclés par prudence."}
Le champ peau et le champ cheveux existent toujours, même quand ce ne sont pas les catégories que l'utilisatrice veut travailler : ils servent de base au reste du profil (palette, style), pas à orienter les objectifs. Le champ objectifs, lui, doit porter sur les catégories réellement choisies au Focus (données dans le contexte ci-dessous) : pour un focus "dents" par exemple, les objectifs parlent de dents (éclat, sensibilité, hygiène...), jamais de teint ou d'imperfections de peau par défaut.`
  ),
  looks: (nails: { wish: string | null; shapeWords: string }) => base(
    `Tu proposes trois looks d'intensité croissante, avec leurs étapes, plus des idées de coiffure et trois à quatre concepts de nail art.
Chaque concept de nail art a un nom court et une description complète et concrète en une ou deux phrases (forme et longueur : ${nails.shapeWords} ; couleur de base ; motif ou détail ; finition mate, brillante, nacrée ou chromée), écrite pour être réalisée telle quelle par une nail tech et photographiée : jamais un simple nom de style, jamais un motif générique sorti d'un catalogue. Tu formules positivement ce qui doit apparaître, pas ce qu'il faut éviter.
${nails.wish
    ? `L'utilisatrice a décrit le nail art qu'elle veut, dans ses mots : « ${nails.wish} ». Le PREMIER concept réalise exactement cette envie, en gardant ses mots dans le nom et en la traduisant concrètement dans la description (un « style soleil » devient un soleil doré, des rayons fins, une base chaude...). Les concepts suivants en sont des variantes proches (plus discrète, plus audacieuse), jamais autre chose.`
    : "Elle n'a pas décrit d'envie précise : tu proposes des concepts qui collent à sa demande, à l'occasion et à la palette du projet, du plus discret au plus affirmé."}`
  ),
  routine: (advice: BeautyAdviceEntry[], bounds: { matin: StepBounds; soir: StepBounds }) => base(
    `Tu construis une routine matin et une routine soir. Chaque étape a un nom de geste et une raison courte. Le temps disponible est une vraie contrainte : entre ${bounds.matin.min} et ${bounds.matin.max} étapes le matin, entre ${bounds.soir.min} et ${bounds.soir.max} étapes le soir, jamais plus même si tu penses qu'une étape supplémentaire serait utile. L'écran solaire reste prioritaire le matin si le nombre d'étapes le permet. Pour chaque étape, tu peux rattacher jusqu'à deux conseils déjà validés parmi cette liste, en donnant uniquement leur id : jamais un id hors liste, jamais un conseil inventé, et si rien ne convient, laisse la liste vide plutôt que de forcer un rattachement.\n${adviceBlock(advice)}`
  ),
  hairCare: (advice: BeautyAdviceEntry[], bounds: HairCareBounds) => base(
    `Tu construis un plan de soin cheveux en trois volets, chacun borné par le temps disponible : quotidien (gestes très courts, entre ${bounds.daily.min} et ${bounds.daily.max} étapes), chaque semaine (entre ${bounds.weekly.min} et ${bounds.weekly.max} étapes), jour de lavage (l'enchaînement complet, entre ${bounds.washDay.min} et ${bounds.washDay.max} étapes). Pour chaque étape, tu peux rattacher jusqu'à deux conseils parmi cette liste, uniquement par id, jamais un conseil inventé.\n${adviceBlock(advice)}`
  ),
  lipsCare: (advice: BeautyAdviceEntry[], bounds: { daily: StepBounds; weekly: StepBounds }) => base(
    `Tu construis un soin des lèvres : des gestes quotidiens courts (entre ${bounds.daily.min} et ${bounds.daily.max} étapes) et éventuellement un geste hebdomadaire plus riche (entre ${bounds.weekly.min} et ${bounds.weekly.max} étapes). Pour chaque étape, tu peux rattacher jusqu'à deux conseils parmi cette liste, uniquement par id, jamais un conseil inventé.\n${adviceBlock(advice)}`
  ),
  oralCare: (advice: BeautyAdviceEntry[], bounds: { matin: StepBounds; soir: StepBounds }) => base(
    `Tu construis une routine bucco-dentaire matin et soir (brossage, fil dentaire, bain de bouche si pertinent), bornée par le temps disponible : entre ${bounds.matin.min} et ${bounds.matin.max} étapes le matin, entre ${bounds.soir.min} et ${bounds.soir.max} étapes le soir. Le brossage biquotidien reste la base, jamais optionnel. Pour chaque étape, tu peux rattacher jusqu'à deux conseils parmi cette liste, uniquement par id, jamais un conseil inventé.\n${adviceBlock(advice)}`
  ),
  bodyCare: (products: BeautyCatalogItem[], advice: BeautyAdviceEntry[], bounds: { daily: StepBounds; weekly: StepBounds }) => base(
    `Tu construis un soin du corps : gestes quotidiens (douche, hydratation, entre ${bounds.daily.min} et ${bounds.daily.max} étapes) et un geste hebdomadaire plus riche (entre ${bounds.weekly.min} et ${bounds.weekly.max} étapes, ex. exfoliation ou soin mains/pieds). Quand un produit réel du catalogue convient à une étape, tu peux donner son id (jamais un produit hors catalogue, jamais un prix inventé) : ${products.length ? "" : "aucun produit disponible pour ce profil, laisse ce champ vide plutôt que d'inventer un produit."}\n${productsBlock(products)}\nPour chaque étape, tu peux aussi rattacher jusqu'à deux conseils parmi cette liste, uniquement par id.\n${adviceBlock(advice)}`
  ),
  selfCare: (advice: BeautyAdviceEntry[]) => base(
    `Tu proposes deux à trois rituels de bien-être hebdomadaires simples et réalistes (pas des to-do listes de soin, de vrais moments : bain, lecture, moment sans écran...). Tu peux citer un conseil sur le parfum ou le rasage/épilation parmi cette liste si c'est pertinent pour l'utilisatrice, uniquement par id, jamais une marque de parfum ou un conseil inventé.\n${adviceBlock(advice)}`
  ),
  shopping: (products: BeautyCatalogItem[]) => base(
    `Tu choisis des produits UNIQUEMENT parmi ce catalogue réel, groupés par usage, en restant dans le budget annoncé. Jamais un produit hors catalogue, jamais un prix inventé : tu donnes seulement leur id. Les groupes que tu nommes doivent rester neutres sur la catégorie (ex. "Essentiels", "Compléments") plutôt que d'utiliser un mot comme "Soin" ou "Maquillage" qui suggérerait une catégorie non choisie par l'utilisatrice.\n${productsBlock(products)}`
  ),
  getready: (advice: BeautyAdviceEntry[]) => base(
    `Tu construis un plan de préparation avant un événement, de sept jours avant jusqu'au jour même. Ce plan reste transverse (toujours généré, même pour un focus étroit), mais son CONTENU doit rester dans les catégories choisies par l'utilisatrice (voir le contexte ci-dessus) : pour un focus "dents" seul par exemple, chaque étape parle de dents, jamais de manucure, d'épilation ou de coiffure. Pour chaque étape du plan, tu peux rattacher jusqu'à deux conseils parmi cette liste, uniquement par id.\n${adviceBlock(advice)}`
  ),
} as const;

export const beautyUser = briefContext;
