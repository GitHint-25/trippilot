type Env = Record<string, string | undefined>;

/** Adresse de la base. TURSO_DATABASE_URL est fournie par l'intégration Turso de Vercel. */
export const databaseUrl = (env: Env) => env.DATABASE_URL || env.TURSO_DATABASE_URL || "file:./dev.db";

/**
 * Réglage manquant qui interdit d'ouvrir l'app en ligne, ou null si tout va bien.
 * Une base hébergée suffit à exiger un mot de passe : la protection ne dépend
 * pas des variables système de Vercel, qui peuvent être masquées.
 */
export function setupProblem(env: Env): string | null {
  const hosted = !databaseUrl(env).startsWith("file:");
  if (!env.APP_PASSWORD && (hosted || env.VERCEL))
    return "TripPilot : il manque le mot de passe. Dans Vercel, ajoutez la variable APP_PASSWORD (Settings > Environment Variables), puis redéployez.";
  if (env.VERCEL && !hosted)
    return "TripPilot : il manque la base de données. Dans Vercel, connectez une base Turso au projet (onglet Storage), puis redéployez.";
  return null;
}
