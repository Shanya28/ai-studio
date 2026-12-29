/**
 * Efface pour toujours les projets des studios supprimés le 29 décembre 2026 (Événement, Beauté,
 * Carrière, Finances). Les comptes et les marques ne sont pas touchés. À lancer à la main,
 * jamais par le serveur ni par un test.
 *
 *   cd backend
 *   DATABASE_URL="..." npx tsx scripts/purge-old-studios.ts               # compte, n'efface rien
 *   DATABASE_URL="..." npx tsx scripts/purge-old-studios.ts --effacer=12  # efface, si le compte est bien 12
 *
 * Irréversible : créer d'abord une branche de la base chez Neon (elle sert de sauvegarde). Le
 * nombre à retaper vient du premier passage : si la base a changé entre-temps, rien n'est effacé.
 */
import pg from "pg";

const LIVE = "brand";
const LABELS: Record<string, string> = { event: "Événement", beauty: "Beauté", tech: "Carrière", money: "Finances" };

async function main() {
  // Lue dans l'environnement seulement, pas dans backend/.env : la base visée est toujours
  // celle qu'on vient d'écrire dans la commande.
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque : donne l'adresse de la base dans la commande.");
  const arg = process.argv.slice(2).find((a) => a.startsWith("--effacer"));
  const expected = arg ? Number(arg.split("=")[1]) : null;
  if (arg && !Number.isInteger(expected)) throw new Error("Écris le nombre de projets à effacer, par exemple --effacer=12.");

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    console.log(`Base : ${new URL(url).host}\n`);
    await client.query("begin");
    const { rows } = await client.query(
      `select studio, count(*)::int as n, count(distinct user_id)::int as comptes, count(*) filter (where data->>'paidAt' is not null)::int as payes
       from projects where studio <> $1 group by studio order by studio`, [LIVE]);
    const total = rows.reduce((s, r) => s + r.n, 0), paid = rows.reduce((s, r) => s + r.payes, 0);
    const kept = (await client.query(`select count(*)::int as n from projects where studio = $1`, [LIVE])).rows[0].n;
    for (const r of rows) console.log(`${LABELS[r.studio] ?? r.studio} : ${r.n} projet(s), ${r.comptes} compte(s)${r.payes ? `, dont ${r.payes} PAYÉ(S)` : ""}`);
    console.log(`\nÀ effacer : ${total}. Marques gardées : ${kept}.`);
    if (paid) console.log(`Attention : ${paid} projet(s) ont été payés. Règle ça avec leurs propriétaires avant d'effacer.`);

    if (!total) { await client.query("rollback"); console.log("Rien à effacer."); return; }
    if (expected === null) { await client.query("rollback"); console.log(`\nRien n'a été effacé. Pour effacer, après une sauvegarde : --effacer=${total}`); return; }
    if (expected !== total) { await client.query("rollback"); throw new Error(`Tu as écrit ${expected}, il y en a ${total} : rien n'a été effacé.`); }

    const { rowCount } = await client.query(`delete from projects where studio <> $1`, [LIVE]);
    if (rowCount !== total) { await client.query("rollback"); throw new Error(`Le nombre a changé pendant l'opération (${rowCount}) : rien n'a été effacé.`); }
    await client.query("commit");
    console.log(`\n${rowCount} projet(s) effacé(s).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => { console.error(err instanceof Error ? err.message : err); process.exit(1); });
