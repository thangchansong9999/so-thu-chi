// Chạy khi mất mạng + luôn lấy bản mới nhất của app khi có mạng.
const CACHE = 'stc-v1', LIBS = 'stc-libs';
const SHELL = ['./index.html', './config.js', './manifest.webmanifest', './quyen-rieng-tu.html', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![CACHE, LIBS, 'stc-share'].includes(k) && k.startsWith('stc-')).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// có mạng: tải bản mới (tối đa 4 giây), không thì dùng bản đã lưu
async function fresh(req, key) {
  const c = await caches.open(CACHE); const old = await c.match(key);
  const net = fetch(req.url.split('?')[0], { cache: 'no-cache', credentials: 'same-origin' }).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
  if (!old) return net;
  return Promise.race([net.then((r) => (r.ok ? r : old)).catch(() => old), new Promise((res) => setTimeout(() => res(old), 4000))]);
}
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url), here = new URL('./', self.registration.scope);
  if (r.method === 'POST' && u.pathname === here.pathname + 'share') {
    e.respondWith((async () => { try { const f = (await r.formData()).get('image'); if (f) await (await caches.open('stc-share')).put('shared-image', new Response(f, { headers: { 'Content-Type': f.type } })); } catch (x) {} return Response.redirect('./?add=shared', 303); })()); return;
  }
  if (r.method !== 'GET') return;
  if (/^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)) { e.respondWith(caches.open(LIBS).then(async (c) => (await c.match(r)) || fetch(r).then((x) => { if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; }))); return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(here.pathname)) return;
  const p = u.pathname.slice(here.pathname.length);
  if (r.mode === 'navigate' && (p === '' || p === 'index.html')) { e.respondWith(fresh(r, './index.html')); return; }
  if (SHELL.includes('./' + p)) e.respondWith(fresh(r, './' + p));
});
