// Crée ou met à jour les tables de la base hébergée (Turso), que la commande
// "prisma migrate" ne sait pas atteindre. Relançable sans risque : chaque
// migration n'est appliquée qu'une fois.
//
// Utilisation : npm run db:deploy   (lit DATABASE_URL et TURSO_AUTH_TOKEN)
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
if (!url || url.startsWith("file:")) {
  console.error("DATABASE_URL doit contenir l'adresse libsql://… de la base hébergée. En local, utilisez : npm run setup");
  process.exit(1);
}

const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const folder = join(import.meta.dirname, "..", "prisma", "migrations");

try {
  await client.execute("CREATE TABLE IF NOT EXISTS _trippilot_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
  const done = new Set((await client.execute("SELECT name FROM _trippilot_migrations")).rows.map((r) => r.name));
  const names = readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const name of names) {
    if (done.has(name)) continue;
    const sql = readFileSync(join(folder, name, "migration.sql"), "utf8");
    const statements = sql.replace(/^--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
    // Tout ou rien : une migration interrompue ne laisse pas la base à moitié prête.
    await client.migrate([...statements, { sql: "INSERT INTO _trippilot_migrations VALUES (?, ?)", args: [name, new Date().toISOString()] }]);
    console.log(`Migration appliquée : ${name}`);
  }
  console.log("Base hébergée à jour.");
} catch (error) {
  console.error("Échec de la mise à jour :", error.message);
  process.exitCode = 1;
} finally {
  client.close();
}
