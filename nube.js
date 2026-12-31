// Perfil sincronizado: une los datos de tus dispositivos a través de tu propio servidor (carpeta «servidor»).
// El código de perfil se guarda aparte: no va en la copia de seguridad.
const Nube = (() => {
  const K = 'rutina.v1.nube'; let N = null, H = null, timer, busy = false, again = false, last = 0, note = '';
  try { const o = JSON.parse(localStorage.getItem(K)); if (o && /^https?:\/\//.test(o.url) && o.code) N = { url: o.url, code: o.code, since: +o.since || 0, sent: o.sent || {} }; } catch {}
  const keep = () => { try { N ? localStorage.setItem(K, JSON.stringify(N)) : localStorage.removeItem(K); } catch {} };
  const say = t => { note = t; H?.changed(); }, status = () => note || (N ? 'Conectado. Pendiente de sincronizar.' : 'Sin conectar: tus datos están solo en este dispositivo.');
  async function call(path, body, n = N, ms = 20000) {
    if (!n) throw Error('Conecta antes tu perfil.'); let r; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try { r = await fetch(n.url + path, path ? { method: 'POST', signal: ctl.signal, headers: { authorization: 'Bearer ' + n.code, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) } : { signal: ctl.signal }); } catch { throw Error('No llego a tu servidor. Revisa la dirección y tu conexión.'); } finally { clearTimeout(t); }
    const j = await r.json().catch(() => null); if (!r.ok) throw Error(j?.error || 'Tu servidor no responde bien.'); if (!j) throw Error('Esa dirección no es la de tu servidor.'); return j;
  }
  // Se envía por trozos para no pasar el límite de tamaño.
  async function push(n, list) { let res = []; const cut = []; let size = 0; for (const x of list) { if (!cut.length || size + x.json.length > 400000) { cut.push([]); size = 0; } cut.at(-1).push(x); size += x.json.length; }
    for (const c of cut.length ? cut : [[]]) { const a = await call('/sync', { since: n.since, items: c }, n); for (const x of c) n.sent[x.id] = Math.max(n.sent[x.id] || 0, x.at); for (const x of a.items) n.sent[x.id] = Math.max(n.sent[x.id] || 0, x.at); n.since = a.rev; res = res.concat(a.items); } return res; }
  async function sync(loud) {
    if (!N) return; if (busy) { again = true; return; } busy = true; const n = N;
    try { const got = await push(n, H.items().filter(x => x.at > (n.sent[x.id] || 0))); if (N === n) { H.apply(got); keep(); last = Date.now(); say(`Sincronizado a las ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.`); } }
    catch (e) { if (N === n) say(`${e.message} Tus cambios están guardados aquí y se enviarán solos.`); if (loud) { busy = false; throw e; } }
    busy = false; if (again) { again = false; sync(); }
  }
  async function connect(text) {
    let u; try { u = new URL(text.trim()); } catch { throw Error('Pega la dirección completa. Empieza por https://'); }
    if (u.protocol !== 'https:' && u.hostname !== 'localhost') throw Error('La dirección tiene que empezar por https://');
    const given = u.hash.slice(1), n = { url: u.origin, code: given || [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('').replace(/(.{5})(?=.)/g, '$1-'), since: 0, sent: {} };
    const hi = await call('', null, n); if (hi.app !== 'mi-rutina') throw Error('Esa dirección no es la de tu servidor.');
    if (!given && hi.perfil) throw Error('Este servidor ya tiene un perfil. Pega el código que te da la app en el primer dispositivo.');
    if (!given) await call('/crear', {}, n);
    const got = await push(n, []); H.first(got); N = n; n.sent = {}; for (const x of got) n.sent[x.id] = x.at; keep(); await sync(true);
  }
  return { init: h => H = h, status, connect, call, sync, code: () => N ? `${N.url}/#${N.code}` : '', key: async () => (await call('', null)).clave,
    off: () => { const o = N; N = null; note = ''; keep(); return () => { N = o; keep(); sync(); }; }, later: () => { if (N) { clearTimeout(timer); timer = setTimeout(sync, 1200); } },
    start: () => { sync(); addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' ? Date.now() - last > 5000 : timer) sync(); }); setInterval(() => { if (N && document.visibilityState === 'visible') sync(); }, 60000); } };
})();
