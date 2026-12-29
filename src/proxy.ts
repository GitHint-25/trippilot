import { timingSafeEqual, createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// Barrière d'accès unique : pages, exports et actions serveur passent tous ici.
// En local, le mot de passe est facultatif. En ligne, l'app refuse de s'ouvrir
// sans mot de passe : vos réservations ne doivent jamais être publiques.

const digest = (s: string) => createHash("sha256").update(s).digest();

export function proxy(request: NextRequest) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return process.env.VERCEL
      ? new NextResponse("TripPilot : définissez la variable APP_PASSWORD dans les réglages Vercel, puis redéployez.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      : NextResponse.next();
  }
  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && encoded) {
    const credentials = Buffer.from(encoded, "base64").toString("utf8");
    // Le nom d'utilisateur est libre ; seul le mot de passe compte.
    const password = credentials.slice(credentials.indexOf(":") + 1);
    if (timingSafeEqual(digest(password), digest(expected))) return NextResponse.next();
  }
  return new NextResponse("Mot de passe requis.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="TripPilot", charset="UTF-8"', "Content-Type": "text/plain; charset=utf-8" },
  });
}

export const config = {
  // Fichiers publics sans donnée personnelle : code compilé, icône, service worker.
  matcher: ["/((?!_next/static|icon.svg|manifest.webmanifest|sw.js).*)"],
};
