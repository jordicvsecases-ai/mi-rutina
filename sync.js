// Dentro de Claude, los datos se guardan además en la base privada del artefacto, para que no se pierdan.
// Fuera (GitHub) window.claude no existe y de unir los dispositivos se encarga nube.js.
const Sync = (() => {
  let db = null, ready = false, timer, busy = false, again = false; const sent = new Map();
  const status = { text: 'Guardado solo en este dispositivo.' };
  const say = t => { status.text = t; const x = document.getElementById('syncst'); if (x) x.textContent = t; };
  const docs = S => { const { log, cur, ...rest } = S, { at, ...body } = rest; const o = new Map([['yo/estado', { at: at || 0, json: JSON.stringify({ ...body, cur }) }]]);
    for (const l of log) o.set('entrenos/' + l.id, { at: l.m || 0, json: JSON.stringify(l) }); return o; };
  async function push(get) {
    if (!ready) return; if (busy) { again = true; return; } busy = true;
    try {
      const S = get(), now = docs(S);
      for (const [p, d] of now) if (sent.get(p) !== d.json) { await db.doc(p).set(d); sent.set(p, d.json); }
      for (const id of S.gone) { const p = 'entrenos/' + id; if (sent.has(p) && !now.has(p)) { await db.doc(p).delete(); sent.delete(p); } }
      say('Guardado en tu cuenta de Claude.');
    } catch { say('No se ha podido guardar en Claude; queda en este dispositivo y lo reintento al siguiente cambio.'); }
    busy = false; if (again) { again = false; push(get); }
  }
  async function start(get, merge) {
    if (!window.claude?.use) return;
    try {
      db = await window.claude.use('db'); if (!db) return;
      say('Leyendo tus datos…');
      const [st, logs, me] = await Promise.all([db.doc('yo/estado').get(), db.collection('entrenos').limit(1000).get(), db.doc('yo/perfil').get()]);
      // Sin respuesta del servidor no se escribe nada: podría pisar lo guardado.
      if (logs.metadata?.fromCache || st.metadata?.fromCache) return say('No llego a tus datos guardados. Cierra y vuelve a abrir la app con conexión.');
      const remote = { state: null, logs: [], profile: me.exists ? me.data() : null };
      if (st.exists) { const d = st.data(); try { remote.state = { ...JSON.parse(d.json), at: d.at }; sent.set('yo/estado', d.json); } catch {} }
      for (const x of logs.docs) { try { const d = x.data(); remote.logs.push(JSON.parse(d.json)); sent.set('entrenos/' + x.id, d.json); } catch {} }
      merge(remote); ready = true; say('Guardado en tu cuenta de Claude.'); push(get);
    } catch { say('No se ha podido abrir tu copia en Claude; se guarda solo en este dispositivo.'); }
  }
  return { status, start, later: get => { clearTimeout(timer); timer = setTimeout(() => push(get), 800); }, now: push };
})();
