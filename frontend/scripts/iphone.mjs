// Ouvre Wura dans WebKit (le moteur de Safari) avec un profil d'iPhone, depuis Linux :
//   cd frontend && npm run apercu          (dans un premier terminal)
//   cd frontend && npm run iphone          (dans un second)
//
// Options :
//   npm run iphone -- "iPhone SE"          autre modèle (liste : npm run iphone -- --liste)
//   npm run iphone -- --url https://wurastudio.app
//
// C'est le moteur de Safari, pas Safari lui-même : il montre les écarts de rendu WebKit
// (hauteur d'écran, champs de date, polices, impression), pas les réglages propres à iOS
// (encoche, clavier, ajout à l'écran d'accueil). Un vrai iPhone reste le dernier mot.
// La console de la page s'affiche ici, préfixée [safari].
import { webkit, devices } from "playwright";

const args = process.argv.slice(2);
if (args.includes("--liste")) {
  console.log(Object.keys(devices).filter((d) => /iPhone|iPad/.test(d) && !/landscape/.test(d)).join("\n"));
  process.exit(0);
}
const urlAt = args.indexOf("--url");
const url = urlAt >= 0 ? args[urlAt + 1] : "http://localhost:5173";
const model = args.find((a, i) => !a.startsWith("--") && i !== urlAt + 1) ?? "iPhone 15";
const device = devices[model];
if (!device) {
  console.error(`Modèle inconnu : ${model}. Liste : npm run iphone -- --liste`);
  process.exit(1);
}

const browser = await webkit.launch({ headless: false });
const context = await browser.newContext({ ...device, locale: "fr-FR", timezoneId: "Africa/Porto-Novo" });
const page = await context.newPage();
page.on("console", (m) => console.log(`[safari] ${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => console.log(`[safari] erreur: ${e.message}`));
await page.goto(url);
console.log(`${model} (${device.viewport.width}×${device.viewport.height}) sur ${url}. Ferme la fenêtre pour arrêter.`);
browser.on("disconnected", () => process.exit(0));
page.on("close", () => browser.close());
