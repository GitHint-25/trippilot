import "server-only";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl } from "@/lib/hosting";

function createClient() {
  const adapter = new PrismaLibSql({ url: databaseUrl(process.env), authToken: process.env.TURSO_AUTH_TOKEN });
  return new PrismaClient({ adapter });
}

// En développement, le rechargement à chaud recrée les modules : on garde une seule connexion.
const store = globalThis as unknown as { prisma?: PrismaClient };

export function db() {
  return (store.prisma ??= createClient());
}
