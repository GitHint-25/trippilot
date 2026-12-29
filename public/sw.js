// Consultation hors ligne. Le réseau est toujours prioritaire : la copie locale
// ne sert que s'il ne répond pas. Les modifications ne sont jamais mises en attente.
const PAGES = "trippilot-pages-v1";
const ASSETS = "trippilot-assets-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** Enregistre une page et les fichiers (scripts, styles, polices) qu'elle utilise. */
async function savePage(path) {
  const response = await fetch(path, { headers: { Accept: "text/html" }, credentials: "same-origin" });
  if (!response.ok || response.redirected) return;
  const pages = await caches.open(PAGES);
  await pages.put(path, response.clone());
  const html = await response.text();
  if (path === "/") {
    // Un voyage supprimé ne doit pas survivre dans la copie locale.
    const known = new Set([...html.matchAll(/href="\/trips\/([^"/]+)"/g)].map((m) => m[1]));
    for (const request of await pages.keys()) {
      const id = new URL(request.url).pathname.match(/^\/trips\/([^/]+)/)?.[1];
      if (id && !known.has(id)) await pages.delete(request);
    }
  }
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s)?]+/g) || []);
  const assets = await caches.open(ASSETS);
  await Promise.all(
    [...files].map(async (file) => {
      if (!(await assets.match(file))) await assets.add(file).catch(() => undefined);
    }),
  );
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "save-pages" || !Array.isArray(event.data.pages)) return;
  event.waitUntil(
    (async () => {
      for (const path of event.data.pages) await savePage(path).catch(() => undefined);
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    // Fichiers versionnés : leur contenu ne change jamais sous le même nom.
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then(
        (hit) =>
          hit ||
          fetch(request).then(async (response) => {
            if (response.ok) await (await caches.open(ASSETS)).put(request, response.clone());
            return response;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const pages = await caches.open(PAGES);
        return (await pages.match(url.pathname)) || (await pages.match("/")) || Response.error();
      }),
    );
  }
});
