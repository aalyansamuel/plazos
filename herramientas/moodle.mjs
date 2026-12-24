// Plazos · tarea de GitHub.
// Lee tu calendario de Moodle, lo guarda cifrado en la rama «datos» y envía los avisos a tus dispositivos.
// La lanza .github/workflows/plazos.yml con el código que copias en la web (secreto PLAZOS).
//
// Ojo si lo cambias: el registro de un repositorio público lo puede leer cualquiera.
// Por eso aquí solo se escriben recuentos, nunca títulos, enlaces ni claves.
import { createCipheriv, createDecipheriv, createECDH, createHash, createHmac, createPrivateKey, randomBytes, sign } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url);
const OUT = process.env.PLAZOS_SALIDA || '_datos/moodle.json';
const PREV = process.env.PLAZOS_ANTES || '_datos/antes.json';
const AAD = Buffer.from('plazos1');
const b64u = b => Buffer.from(b).toString('base64url');
const un64 = s => Buffer.from(s, 'base64url');

/* ---------- código de conexión ---------- */
export function readCode(raw) {
  const s = String(raw || '').replace(/\s+/g, '');
  if (!s) return null;
  const m = s.match(/^plazos1\.([A-Za-z0-9_-]+)$/);
  let c = null;
  try { c = JSON.parse(un64(m[1]).toString('utf8')); } catch (e) { /* el mensaje de este error podría copiar parte del código al registro */ }
  if (!c || !c.k || un64(c.k).length !== 32) throw new Error('el código no está completo, vuelve a copiarlo en Plazos');
  return { url: c.u || '', key: un64(c.k), tz: c.z || 'Europe/Madrid', push: c.p && c.p.e ? c.p : null };
}

/* ---------- cifrado del calendario (AES-256-GCM) ---------- */
export function seal(key, obj, at) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv); c.setAAD(AAD);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(obj))), c.final(), c.getAuthTag()]);
  return { v: 1, t: at, iv: iv.toString('base64'), d: body.toString('base64') };
}
export function open(key, box) {
  const iv = Buffer.from(box.iv, 'base64'), b = Buffer.from(box.d, 'base64'), d = createDecipheriv('aes-256-gcm', key, iv);
  d.setAAD(AAD); d.setAuthTag(b.subarray(-16));
  return JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(0, -16)), d.final()])).toString('utf8'));
}

/* ---------- avisos (Web Push: RFC 8291 y RFC 8292) ---------- */
const hmac = (k, ...d) => createHmac('sha256', k).update(Buffer.concat(d)).digest();
export function encryptPush(plain, p256dh, auth, salt = randomBytes(16), priv = null) {
  const me = createECDH('prime256v1'); if (priv) me.setPrivateKey(priv); else me.generateKeys();
  const mine = me.getPublicKey(), theirs = un64(p256dh), one = Buffer.from([1]);
  const ikm = hmac(hmac(un64(auth), me.computeSecret(theirs)), Buffer.from('WebPush: info\0'), theirs, mine, one);
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0'), one).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0'), one).subarray(0, 12);
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([mine.length]), mine, c.update(Buffer.concat([Buffer.from(plain), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
export function vapid(endpoint, p, now = Date.now()) {
  const sub = `https://github.com/${process.env.GITHUB_REPOSITORY || 'plazos/plazos'}`;
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub }));
  const key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, d: p.s }, format: 'jwk' });
  const pub = Buffer.concat([Buffer.from([4]), un64(p.x), un64(p.y)]);
  return `vapid t=${head}.${b64u(sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }))}, k=${b64u(pub)}`;
}
async function sendPush(p, data, ttl) {
  const res = await fetch(p.e, { method: 'POST', body: encryptPush(JSON.stringify(data), p.d, p.a), headers: { Authorization: vapid(p.e, p), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'normal' }, signal: AbortSignal.timeout(20000) });
  return res.status;
}

/* ---------- Moodle ---------- */
export function fullRange(url) {
  const u = new URL(url); u.searchParams.set('preset_what', 'all'); u.searchParams.set('preset_time', 'custom');
  u.searchParams.delete('course');                                            // copiado desde un curso, solo traería ese curso
  return u.toString();
}
async function readMoodle(url) {
  let why = '';
  for (const u of [fullRange(url), url]) {
    for (let tries = 0; tries < 2; tries++) {
      try {
        const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Plazos/2)', Accept: 'text/calendar,*/*' }, signal: AbortSignal.timeout(30000) });
        const text = (await r.text()).replace(/^\uFEFF/, '').trimStart();
        if (text.startsWith('BEGIN:VCALENDAR')) return { ics: text };
        why = `respuesta ${r.status} sin calendario`;
        if (r.status < 500) break;                                              // el enlace no sirve: no insistas
      } catch (e) { why = e.name === 'TimeoutError' ? 'no responde' : 'no se puede conectar'; }
      await new Promise(r => setTimeout(r, Number(process.env.PLAZOS_ESPERA || 3000)));
    }
  }
  return { error: why };
}
function logic() {
  const html = fs.readFileSync(new URL('index.html', ROOT), 'utf8'), src = html.match(/<script id="logica">([\s\S]*?)<\/script>/)[1];
  return new Function(`${src}\nreturn { parseICS, eventsToDeadlines, dayDiff, iso };`)();
}

/* ---------- tarea ---------- */
export async function run(env = process.env, now = Date.now()) {
  const codes = [];
  for (const name of ['PLAZOS', 'PLAZOS_2', 'PLAZOS_3']) {
    try { const c = readCode(env[name]); if (c) codes.push(c); } catch (e) { console.log(`Secreto ${name}: ${e.message}.`); }
  }
  if (!codes.length) { console.log('Falta el secreto PLAZOS. El código está en la web: Moodle › Recibir avisos con Plazos cerrada.'); return null; }
  const main = codes.find(c => c.url) || codes[0], pushes = codes.map(c => c.push).filter(Boolean);
  process.env.TZ = main.tz;
  const L = logic();

  let prev = null;
  try { prev = open(main.key, JSON.parse(fs.readFileSync(env.PLAZOS_ANTES || PREV, 'utf8'))); } catch (e) { /* primera vez o clave nueva */ }
  const state = { subs: [], vistos: null, resumen: '', ...(prev && prev.estado) };

  let ics = prev ? prev.ics : '', at = prev ? prev.at : 0;
  if (main.url) {
    const r = await readMoodle(main.url);
    if (r.ics) { ics = r.ics; at = now; } else console.log(`Moodle: ${r.error}.${prev ? ' Se mantiene la copia anterior.' : ''}`);
    if (!r.ics && !prev && !pushes.length) return null;
  }

  // novedades respecto a la vez anterior
  const list = L.eventsToDeadlines(L.parseICS(ics)).filter(i => i.due > now), seen = {}, fresh = [], moved = [];
  for (const i of list) {
    seen[i.uid] = i.due;
    if (!state.vistos) continue;
    const old = [i.uid, ...i.alt].map(u => state.vistos[u]).find(Boolean);
    if (!old) fresh.push([i.title, i.due, i.subject]); else if (Math.abs(old - i.due) > 6e4) moved.push([i.title, old, i.due]);
  }

  // avisos
  const local = new Date(now), today = L.iso(now), morning = local.getHours() >= 7 && state.resumen !== today;
  const soon = list.filter(i => [0, 1, 3].includes(L.dayDiff(i.due, now))).slice(0, 8).map(i => [i.uid, i.title, i.due]);
  const ids = []; let sent = 0, dead = 0;
  for (const p of pushes) {
    const id = createHash('sha256').update(p.e).digest('hex').slice(0, 12), isNew = !state.subs.includes(id), queue = [];
    if (isNew) queue.push([{ t: 'hola' }, 86400]);
    if (fresh.length || moved.length) queue.push([{ t: 'moodle', n: fresh.slice(0, 4), c: moved.slice(0, 4), m: Math.max(0, fresh.length - 4) + Math.max(0, moved.length - 4) }, 86400]);
    if (morning && !isNew) queue.push([{ t: 'dia', d: today, v: soon }, 43200]);
    let ok = true;
    for (const [data, ttl] of queue) {
      try { const st = await sendPush(p, data, ttl); if (st >= 200 && st < 300) sent++; else { ok = false; if (st === 404 || st === 410) dead++; else console.log(`Aviso rechazado (${st}).`); } }
      catch (e) { ok = false; console.log('Aviso no enviado: sin conexión con el servicio de notificaciones.'); }
    }
    if (ok || !isNew) ids.push(id);
  }
  if (dead) console.log(`${dead} dispositivo(s) ya no aceptan avisos: actívalos otra vez en Plazos y actualiza el secreto.`);

  const estado = { subs: ids, vistos: main.url && at ? seen : state.vistos, resumen: morning ? today : state.resumen };
  const box = seal(main.key, { at, ics, estado }, at ? new Date(at).toISOString() : null);
  const out = env.PLAZOS_SALIDA || OUT;
  fs.mkdirSync(out.replace(/[^/]*$/, '') || '.', { recursive: true });
  fs.writeFileSync(out, JSON.stringify(box));
  console.log(`Calendario: ${list.length} plazos, ${fresh.length} nuevos, ${moved.length} con otra fecha. Avisos enviados: ${sent}.`);
  return { box, fresh, moved, sent, list: list.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) run().catch(e => { console.log(`No se ha podido completar: ${e.name}.`); process.exitCode = 1; });
