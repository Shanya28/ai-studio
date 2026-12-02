// Lance le backend et le frontend pour voir l'appli en direct sur un téléphone du même Wi-Fi.
//   cd frontend && npm run dev:tel
// Chaque fichier enregistré se met à jour tout seul sur le téléphone (rechargement à chaud de Vite).
//
// Réglages imposés, quel que soit backend/.env : IA et photos en maquette (rien n'est facturé),
// stockage en mémoire (la base de production n'est jamais touchée), aucun email envoyé.
// Le code de confirmation d'un compte s'affiche donc à l'écran, comme en local.
import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const API_PORT = "3000", WEB_PORT = "5173";

/** Adresse IPv4 du réseau local (Wi-Fi ou câble). Les adresses 192.168.x et 10.x passent avant
    les 172.x, souvent des réseaux virtuels (Docker) que le téléphone ne voit pas. */
function lanIp() {
  const all = Object.values(networkInterfaces()).flat()
    .filter((a) => a && a.family === "IPv4" && !a.internal).map((a) => a.address);
  return all.find((a) => a.startsWith("192.168.")) ?? all.find((a) => a.startsWith("10.")) ?? all[0] ?? null;
}

const ip = lanIp();
if (!ip) {
  console.error("Aucun réseau local trouvé : connecte l'ordinateur au Wi-Fi puis relance.");
  process.exit(1);
}
const api = `http://${ip}:${API_PORT}`, web = `http://${ip}:${WEB_PORT}`;

function run(name, cwd, args, env) {
  const child = spawn("npm", args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"], detached: true });
  const tag = (chunk) => chunk.toString().split("\n").filter(Boolean).map((l) => `[${name}] ${l}`).join("\n") + "\n";
  child.stdout.on("data", (c) => process.stdout.write(tag(c)));
  child.stderr.on("data", (c) => process.stderr.write(tag(c)));
  child.on("exit", (code) => { if (code) { console.error(`[${name}] arrêté (code ${code})`); stopAll(); } });
  return child;
}

const children = [
  run("api", join(root, "backend"), ["run", "dev"], {
    PORT: API_PORT,
    FRONTEND_URL: web,
    PUBLIC_BASE_URL: api,
    NODE_ENV: "development",
    GEMINI_API_KEY: "",
    DATABASE_URL: "",
    RESEND_API_KEY: "",
    KKIAPAY_SECRET: "", KKIAPAY_PUBLIC_KEY: "", KKIAPAY_PRIVATE_KEY: "",
  }),
  run("web", join(root, "frontend"), ["run", "dev", "--", "--host", "--port", WEB_PORT, "--strictPort"], {
    VITE_API_BASE: api,
  }),
];

/** Chaque serveur tourne dans son propre groupe de processus (detached) : on arrête le groupe
    entier, sinon npm s'arrête et laisse tsx ou vite tourner en tâche de fond. */
let stopping = false;
function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const c of children) { try { process.kill(-c.pid, "SIGTERM"); } catch { /* déjà arrêté */ } }
  process.exit(0);
}
process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);

setTimeout(() => {
  console.log(`
  ┌──────────────────────────────────────────────┐
    Sur ton téléphone (même Wi-Fi), ouvre :
      ${web}
    Ctrl+C ici pour tout arrêter.
  └──────────────────────────────────────────────┘
`);
}, 2500);
