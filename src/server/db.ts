import "server-only";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  if (process.env.VERCEL && url.startsWith("file:")) {
    throw new Error("Sur Vercel, DATABASE_URL doit pointer vers une base hébergée (libsql://…). Voir DEPLOY.md.");
  }
  return new PrismaClient({ adapter: new PrismaLibSql({ url, authToken: process.env.TURSO_AUTH_TOKEN }) });
}

// En développement, le rechargement à chaud recrée les modules : on garde une seule connexion.
const store = globalThis as unknown as { prisma?: PrismaClient };

export function db() {
  return (store.prisma ??= createClient());
}
