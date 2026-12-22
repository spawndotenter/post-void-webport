// Rebuilds game.unx from the pieces it was split into (GitHub Pages allows
// at most 100 MB per file). The runner asks for "game.unx" as usual and this
// service worker answers with the pieces joined back together, byte for byte.
const PARTS = ["game.unx.part0", "game.unx.part1", "game.unx.part2"];
const TOTAL = 253931932;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || !url.pathname.endsWith("/game.unx")) return;
  const base = url.pathname.slice(0, url.pathname.length - "game.unx".length);
  const headers = { "Content-Type": "application/octet-stream", "Content-Length": String(TOTAL) };
  if (e.request.method === "HEAD") { e.respondWith(new Response(null, { status: 200, headers })); return; }
  const body = new ReadableStream({
    async start(controller) {
      try {
        for (const p of PARTS) {
          const r = await fetch(base + p);
          if (!r.ok) throw new Error("Could not load " + p + " (" + r.status + ")");
          const reader = r.body.getReader();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
        }
        controller.close();
      } catch (err) { controller.error(err); }
    }
  });
  e.respondWith(new Response(body, { status: 200, headers }));
});
