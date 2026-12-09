/* ============================================================
   Maranata Projeta — Service Worker (PWA instalável)
   Estratégias:
   - HTML (navegações) e js/css/bancos de louvores: REDE primeiro
     (sempre recebe a versão nova; cache serve só se cair offline)
   - BIBLIA/, LEMA.PNG e icons/: CACHE primeiro (são imutáveis →
     offline instantâneo, sem rebaixar os ~12 MB das Bíblias)
   - Requisições não-GET (HEAD dos bancos) e de outros domínios
     (CDN, MQTT) passam direto, sem interferência.
   Quando uma nova versão é publicada: apaga os caches antigos e
   avisa as páginas abertas → "Nova versão disponível — aperte F5".
   ============================================================ */
const CACHE = 'maranata-v3.2.0';
const CACHE_FIRST = [/^\/BIBLIA\//, /^\/LEMA\.PNG$/, /^\/icons\//];

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    const haviaAntigo = nomes.some((n) => n !== CACHE);
    await Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
    if (!haviaAntigo) return;                    // 1ª instalação: não avisa
    const clientes = await self.clients.matchAll({ type: 'window' });
    clientes.forEach((c) => c.postMessage({ type: 'MARANATA_NOVA_VERSAO' }));
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;              // HEAD dos bancos passa direto
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // CDN/MQTT não são tocados
  if (CACHE_FIRST.some((rx) => rx.test(url.pathname))) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(networkFirst(req));              // html, js, css, bancos
});

async function networkFirst(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) { const c = await caches.open(CACHE); c.put(req, r.clone()); }
    return r;
  } catch (err) {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    return hit || Response.error();
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (err) { return Response.error(); }
}
