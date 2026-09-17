// Applique schema.sql à la base pointée par DATABASE_URL. À lancer une seule fois,
// depuis l'onglet Shell du service Render (réseau privé, pas de souci de connexion
// externe) : node scripts/migrate.js
import pg from "pg";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL n'est pas défini.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const sql = readFileSync(join(__dirname, "../src/store/schema.sql"), "utf8");

try {
  await pool.query(sql);
  console.log("Schéma appliqué avec succès.");
} catch (err) {
  console.error("Échec de l'application du schéma :", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
