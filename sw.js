// Plazos · funciona sin conexión y muestra los avisos.
const V = 'plazos-v2', DATOS = 'plazos-datos', FUENTES = 'plazos-fuentes';
const BASE = ['manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const version = t => (/<meta name="version" content="(\d+)"/.exec(t) || [])[1] || '0';

/** Trae la página y la guarda, salvo que la guardada sea más nueva: GitHub tarda en actualizar todos sus servidores. */
async function refresca() {
  const c = await caches.open(V), old = await c.match('./'), a = old ? await old.text() : '', res = await fetch('./', { cache: 'no-cache' });
  if (!res.ok) throw new Error('sin página');
  const b = await res.clone().text(); if (version(b) < version(a)) return { v: version(a), cambia: false };
  await c.put('./', res); return { v: version(b), cambia: !!a && a !== b };
}
/** Las primeras versiones de la web solo entienden «nueva»; las de ahora reciben el número y comparan. */
const anuncia = (ws, v) => ws.forEach(w => { w.postMessage({ version: v }); if (v !== '0') w.postMessage('nueva'); });

let cambio = '';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(refresca).then(r => { if (r.cambia) cambio = r.v; return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  // solo se borran las copias viejas de Plazos: en github.io todas tus webs comparten este espacio
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('plazos-') && ![V, DATOS, FUENTES].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())
    .then(() => cambio ? self.clients.matchAll({ type: 'window' }).then(ws => anuncia(ws, cambio)) : 0));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(rapido(r, FUENTES)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (r.mode === 'navigate') e.respondWith(pagina()); else e.respondWith(rapido(r, V));
});
// Abre al instante lo guardado. La página pregunta después si hay una versión nueva.
async function pagina() {
  const c = await caches.open(V), old = await c.match('./');
  if (old) return old;
  const res = await fetch('./'); if (res.ok) c.put('./', res.clone()); return res;
}
self.addEventListener('message', e => {
  const q = e.data; if (q !== 'comprobar' && !(q && q.comprobar)) return;
  e.waitUntil(refresca().then(({ v }) => { if (e.source) anuncia([e.source], v); }).catch(() => {}));
});
async function rapido(r, name) {
  const c = await caches.open(name), old = await c.match(r, { ignoreSearch: name === V });
  const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; });
  if (old) { net.catch(() => {}); return old; }
  return net;
}

/* ---------- avisos ---------- */
const dia = t => new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).format(t).replace(/,/g, '');
async function componer(d) {
  let s = {}; try { s = await (await (await caches.open(DATOS)).match('resumen.json')).json(); } catch (e) { /* aún no se ha abierto la web */ }
  if (d.t === 'hola') return ['Avisos activados', 'Cada mañana te diré qué toca. También te avisaré si Moodle añade algo o cambia una fecha.', 'hola'];
  if (d.t === 'moodle') {
    const n = d.n || [], c = d.c || [], more = d.m || 0, lines = [...n.map(([t, x]) => `Nuevo: ${t}, ${dia(x)}.`), ...c.map(([t, , x]) => `Cambia de fecha: ${t}, ahora ${dia(x)}.`)];
    if (more) lines.push(`Y ${more} más.`);
    return [n.length + c.length + more === 1 ? (n.length ? 'Nuevo en Moodle' : 'Cambio en Moodle') : 'Novedades en Moodle', lines.join('\n'), `moodle-${Date.now()}`];
  }
  if (d.t === 'dia') {
    const own = (s.dias || {})[d.d] || {}, known = new Set(s.vistos || []), extra = (d.v || []).filter(([u]) => !known.has(u)).map(([, t, x]) => `${t}, ${dia(x)}.`);   // lo que ha salido en Moodle desde la última vez que abriste Plazos
    return [own.title || 'Buenos días', [own.body, extra.length ? `Nuevo en Moodle: ${extra.join(' ')}` : ''].filter(Boolean).join('\n') || 'Abre Plazos para ver qué toca hoy.', 'dia'];
  }
  return ['Plazos', 'Hay novedades.', 'plazos'];
}
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { /* aviso vacío */ }
  e.waitUntil(componer(d).then(async ([title, body, tag]) => {
    await self.registration.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/badge.png', lang: 'es', data: { url: d.t === 'moodle' ? './#plazos' : './#hoy' } });
    if (d.t === 'moodle') for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage('moodle');
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data || {}).url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { const w = ws.find(x => x.url.startsWith(self.registration.scope)); return w ? w.focus().then(() => w.navigate ? w.navigate(url).catch(() => {}) : null) : self.clients.openWindow(url); }));
});
