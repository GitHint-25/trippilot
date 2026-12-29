import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: {
    // Les commandes Prisma ne servent qu'à la base locale (voir scripts/migrate-remote.mjs pour Turso).
    url: process.env.LOCAL_DATABASE_URL ?? "file:./dev.db",
  },
});
