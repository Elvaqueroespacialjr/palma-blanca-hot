/* =====================================================================
   PALMA BLANCA NFC · Guarda la app en el cel para que funcione sin señal
   - La primera vez que se abre, guarda la app, las fotos y las fuentes.
   - Las páginas se piden primero a internet (para tener siempre lo más
     nuevo) y, si no hay señal en 3 s, se usa la copia guardada.
   - El muro, los premios y las estadísticas (/api/) siempre van a internet.
   La lista y la versión las escribe herramientas/actualizar-sw.mjs:
   córrelo antes de publicar si agregas o cambias archivos.
   ===================================================================== */
const VERSION = "202612130108"; // AUTO-VERSION
const ARCHIVOS = /* AUTO-LISTA */ ["antro.css","antro.js","data/botella.js","data/mesa-vs-mesa.js","data/pickup-lines.js","data/retos.js","data/ruleta.js","fonts/bebas-neue-400.441b026d.woff2","fonts/plus-jakarta-sans-var.cd8db90c.woff2","general.css","general.js","iconos.js","icons/apple-touch-icon.png","icons/icono-192.png","icons/icono-512.png","icons/lucide/LICENSE.txt","icons/lucide/check.svg","icons/lucide/chevron-left.svg","icons/lucide/chevron-right.svg","icons/lucide/house.svg","icons/lucide/images.svg","icons/lucide/layout-grid.svg","icons/lucide/loader-pinwheel.svg","icons/lucide/music.svg","icons/lucide/plus.svg","icons/lucide/rotate-cw.svg","icons/lucide/trophy.svg","icons/lucide/users.svg","icons/lucide/wine.svg","icons/lucide/x.svg","icons/lucide/zap.svg","img/astertap.55d52eb5.png","img/botella.313afcd4.png","img/drink-cristalino-tonic.eb3912c8.jpg","img/drink-el-abuelo.172bc7c0.jpg","img/drink-fresa-palma.b5dec67a.jpg","img/drink-margarita.a1dedf34.jpg","img/drink-palmita.8c19ebb6.jpg","img/hero.08e956b9.png","img/margarita.acd01f0a.jpg","img/palm.3b6a6a7b.png","img/paloma.ff056014.jpg","index.html","lapeda-data.js","manifest.webmanifest","mvm.css","mvm.js","privacidad-data.js"];
const CACHE = "pbhot-" + VERSION;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* uno por uno: si un archivo falla, los demás sí se guardan */
    await Promise.all(["./", ...ARCHIVOS].map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("pbhot-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const conLimite = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("lento")), ms))]);

self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET") return;
  const mismo = url.origin === self.location.origin;
  if (mismo && /\/api\//.test(url.pathname)) return; // muro, premios, estadísticas: siempre en vivo

  /* Página: internet primero; sin señal, la copia guardada */
  if (r.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const raiz = new URL("./", self.registration.scope).href;
      try { const res = await conLimite(fetch(r), 3000); if (res.ok) c.put(raiz, res.clone()); return res; }
      catch (err) { return (await c.match(raiz)) || Response.error(); }
    })());
    return;
  }

  /* Fotos, fuentes e íconos (nombres con huella): de la copia guardada */
  if (mismo && /\/(img|fonts|icons)\//.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res;
    })());
    return;
  }

  /* Scripts y estilos de la app: internet primero (para no mezclar versiones); sin señal, la copia */
  if (mismo) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const res = await conLimite(fetch(r), 3000); if (res.ok) c.put(r, res.clone()); return res; }
      catch (err) { return (await c.match(r, { ignoreSearch: true })) || Response.error(); }
    })());
    return;
  }

  /* Google Fonts: la copia al instante y se actualiza por detrás */
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(r);
      const red = fetch(r).then(res => { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; }).catch(() => null);
      return hit || (await red) || Response.error();
    })());
  }
});

/* Avisos push de Mesa vs Mesa: al tocar el aviso se abre la app en Mesa vs Mesa */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const url = "./?" + (d.antro ? "antro=" + encodeURIComponent(d.antro) + "&" : "") + "mvm=1#antro";
  e.waitUntil(self.registration.showNotification(d.titulo || "Mesa vs Mesa", {
    body: d.cuerpo || "¡Nuevo reto! Abre la app.", icon: "icons/icono-192.png", badge: "icons/icono-192.png",
    tag: "mvm", renotify: true, vibrate: [200, 100, 200], data: { url }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of cs) { if ("focus" in c) { try { await c.navigate(url); } catch (x) {} return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
