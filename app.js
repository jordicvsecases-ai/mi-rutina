{
const $ = i => document.getElementById(i), view = $('view'), KEY = 'rutina.v1', framed = (() => { try { return self !== top; } catch { return true; } })();
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = s => day(s).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const num = n => String(+(+n).toFixed(2)).replace('.', ','), parse = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 && n < 2000 ? n : null; };
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const exs = d => Object.keys(EX).filter(k => k[0] === d && !EX[k].old && !EX[k].up).map(k => S.lv[k] || k);
const ids = l => { const o = exs(l.day).map(k => l.sub[k] || k).filter(k => !l.omit.includes(k)); if (S.log.some(x => x.id === l.id)) for (const k in l.ex) if (!o.includes(k)) o.push(k); return o; }; // ejercicios de un entreno abierto, con sus cambios de hoy
const idsOf = l => Object.keys(EX).filter(k => k[0] === l.day && l.ex[k]).concat(Object.keys(l.ex).filter(k => k[0] !== l.day)); // los de un entreno guardado
const dayOf = id => S.cur && ids(S.cur).includes(id) ? DAYS.find(d => d.id === S.cur.day) : DAYS.find(d => d.id === id[0]);
const PARTS = { perfil: ['name', 'height', 'bw'], pesos: ['bws'], cre: ['cre'], aj: ['step', 'sound'], av: ['rem'], base: ['base'], cur: ['cur'], plan: ['lv', 'lvno', 'des', 'desno', 'skip', 'aj', 'rev'] }; // cada parte se sincroniza por separado
const isD = x => /^\d{4}-\d\d-\d\d$/.test(x || '') ? x : null;

// ---------- Datos guardados ----------
function clean(o) { // solo deja pasar datos con la forma esperada (sirve también para las copias importadas)
  const S = { v: 3, aj: {}, rev: null, at: 0, ats: {}, gone: [], gt: {}, lv: {}, lvno: {}, des: null, desno: null, skip: null, name: '', height: '', base: BASE, log: [], cur: null, bw: BASE_BW, step: {}, sound: true, bws: [], cre: [], rem: { cre: { on: true, t: '15:00' }, days: Object.fromEntries(DAYS.map(d => [d.id, { on: true, t: d.wd % 6 ? '16:00' : '11:00' }])) } };
  if (!o || typeof o !== 'object') return S;
  const one = l => { if (!l || !DAYS.some(d => d.id === l.day) || !/^\d{4}-\d\d-\d\d$/.test(l.date)) return null;
    const r = { id: +l.id || Date.now() + Math.random(), day: l.day, date: l.date, start: +l.start || 0, min: +l.min || 0, ex: {}, warm: {}, more: {}, sub: {}, omit: [], menos: {} };
    if (+l.m) r.m = +l.m; if (l.flo) r.flo = true; if (l.corto) r.corto = true; if (l.des) r.des = true;
    for (const k in l.sub || {}) if (EX[k] && EX[l.sub[k]]) r.sub[k] = l.sub[k];
    if (Array.isArray(l.omit)) r.omit = l.omit.filter(k => EX[k]); for (const k in l.menos || {}) if (EX[k] && l.menos[k]) r.menos[k] = true;
    for (const k in l.more || {}) if (EX[k] && l.more[k]) r.more[k] = true;
    for (const k in l.ex || {}) if (EX[k] && Array.isArray(l.ex[k])) r.ex[k] = l.ex[k].slice(0, 12).map(s => ({ w: s?.w == null ? null : parse(s.w), r: s?.r == null ? null : parse(s.r), ok: !!s?.ok }));
    for (const k in l.warm || {}) if (EX[k] && Array.isArray(l.warm[k])) r.warm[k] = l.warm[k].map(Boolean); return r; };
  S.at = +o.at || 0; if (Array.isArray(o.gone)) S.gone = o.gone.map(Number).filter(Boolean).slice(-200);
  for (const p in PARTS) S.ats[p] = +(o.ats ? o.ats[p] : o.at) || 0; for (const k in o.gt || {}) if (+k && +o.gt[k]) S.gt[k] = +o.gt[k];
  for (const k in o.lv || {}) for (let n = CHAIN[k]; n && !EX[k]?.up; n = CHAIN[n]) if (n === o.lv[k]) S.lv[k] = n;
  for (const k in o.lvno || {}) if (EX[k] && isD(o.lvno[k])) S.lvno[k] = o.lvno[k]; S.des = isD(o.des); S.desno = isD(o.desno); S.skip = isD(o.skip);
  S.aj = {}; for (const k in o.aj || {}) { const a = o.aj[k]; if (EX[k] && a && Array.isArray(a.sets)) S.aj[k] = { de: +a.de, why: String(a.why || '').slice(0, 200), sets: a.sets.slice(0, 12).map(s => ({ w: s?.w == null ? null : parse(s.w), r: parse(s?.r) })) }; }
  const v = o.rev; S.rev = v && +v.log ? { log: +v.log, estado: String(v.estado || ''), texto: String(v.texto || '').slice(0, 1500), cambios: (Array.isArray(v.cambios) ? v.cambios : []).filter(k => EX[k]), preguntas: (Array.isArray(v.preguntas) ? v.preguntas : []).slice(0, 4).map(p => ({ tipo: String(p?.tipo || ''), ejercicio: String(p?.ejercicio || ''), txt: String(p?.txt || '').slice(0, 300), st: String(p?.st || '') })) } : null;
  S.name = String(o.name || '').slice(0, 40); S.height = String(o.height || '').slice(0, 20);
  const base = {}; for (const k in o.base || {}) if (EX[k] && Array.isArray(o.base[k])) { const p = o.base[k].slice(0, 12).filter(s => Array.isArray(s) && (parse(s[0]) || parse(s[1]))).map(s => [s[0] == null ? null : parse(s[0]), s[1] == null ? null : parse(s[1])]); if (p.length) base[k] = p; }
  S.base = { ...BASE, ...base };
  if (Array.isArray(o.log)) S.log = o.log.map(one).filter(Boolean); S.cur = one(o.cur); S.bw = o.bw == null ? BASE_BW : parse(o.bw); S.sound = o.sound !== false;
  for (const k in o.step || {}) if (EX[k] && parse(o.step[k])) S.step[k] = parse(o.step[k]);
  if (Array.isArray(o.bws)) S.bws = o.bws.filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && parse(x.w)).map(x => ({ d: x.d, w: parse(x.w) })).sort((a, b) => a.d.localeCompare(b.d));
  if (Array.isArray(o.cre)) S.cre = o.cre.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).slice(-400);
  const R = o.rem, slot = (x, y) => { if (x) { y.on = x.on !== false; if (o.v >= 2 && (/^([01]\d|2[0-3]):[0-5]\d$/.test(x.t))) y.t = x.t; } }; // las copias de antes del 26 dic pasan a las horas nuevas
  if (R) { slot(R.cre, S.rem.cre); for (const d of DAYS) slot(R.days?.[d.id], S.rem.days[d.id]); } return S;
}
let S; try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = clean(); }
const pick1 = (o, p) => Object.fromEntries(PARTS[p].map(k => [k, o[k]])), shot = () => Object.fromEntries(Object.keys(PARTS).map(p => [p, JSON.stringify(pick1(S, p))])); let shadow = shot();
let warned = false; const save = (touch = true) => { const now = shot(); if (touch) { S.at = Date.now(); for (const p in now) if (now[p] !== shadow[p]) S.ats[p] = Math.max(S.at, (S.ats[p] || 0) + 1); Sync.later(() => S); Nube.later(); } shadow = now; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (!warned) { warned = true; toast('Este navegador no deja guardar datos: haz una copia antes de salir.'); } } };
const sorted = () => [...S.log].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

// ---------- Cálculos ----------
const step = id => GR(id).map(k => S.step[k]).find(Boolean) || EX[id].st || 2.5, round = (id, w) => { const L = escalera(id); return L ? L[cerca(L, w)] : Math.round(w / step(id) + 1e-9) * step(id); };
const mover = (id, w, n) => { const L = escalera(id); return L ? (w ? L[Math.max(0, Math.min(L.length - 1, cerca(L, w) + n))] : n > 0 ? L[0] : 0) : Math.max(0, +((w || 0) + step(id) * n).toFixed(2)); };
const desOn = d => !!S.des && daysTo(S.des, d) >= 0 && daysTo(S.des, d) < 7; // semana de descarga en marcha
let when = null; const light = id => EX[id].leg && (when || S.cur?.date || iso()) < LEG_LIGHT_UNTIL;
const mode = () => when ? { des: desOn(when) } : S.cur || { des: desOn(iso()) };
const plan = id => { let R = light(id) ? EX[id].sets.slice(0, 2) : EX[id].sets; const m = mode(); if (m.des) R = R.slice(0, Math.ceil(R.length / 2)); else if (m.flo) R = R.slice(0, Math.max(1, R.length - 1)); return m.menos?.[id] ? R.slice(0, Math.max(1, R.length - 1)) : R; };
function follow(id, w, i) { // peso de la serie i a partir de la primera
  const e = EX[id]; if (w == null || e.t !== 'PI' || !i) return w;
  if (e.u === 'ayuda') return S.bw > w ? Math.min(S.bw, round(id, S.bw - (S.bw - w) * .9 ** i)) : null;
  return Math.max(e.min || 0, round(id, w * .9 ** i));
}
const editing = () => !!S.cur && S.log.some(x => x.id === S.cur.id);
function src(id) { // la última vez que hizo el ejercicio, o el punto de partida del 24 de diciembre
  const kg = EX[id].u === 'kg' || EX[id].u === 'ayuda';
  const g = [id, ...GR(id).filter(k => k !== id)];
  for (const l of sorted()) { if (soft(l)) continue; for (const k of g) { const s = (l.ex[k] || []).filter(s => s.ok && s.r && (!kg || s.w != null)); if (s.length) return { date: l.date, sets: s, more: !!l.more[k], log: l.id, otro: k !== id && String(EX[k].sets[0]) !== String(EX[id].sets[0]) }; } }
  for (const k of g) if (S.base[k]) return { date: BASE_DATES[k] || BASE_DAY, sets: S.base[k].map(([w, r]) => ({ w, r })), more: false, base: true };
  return null;
}
const adviseOn = (id, d) => { when = d; try { return advise(id); } finally { when = null; } };
const advise = id => { const p = src(id);
  if (p && p.base && p.sets[0].r == null) { const w = p.sets[0].w; return { sets: plan(id).map((r, i) => ({ w: follow(id, w, i), r: r[0] })), t: `Hoy, ${num(w)} kg`, why: 'Es el peso que me dijiste que usas. Haz las repeticiones que puedas dentro del rango.', kind: 'igual' }; }
  const m = mode(); if (p && (m.flo || m.des)) { // día flojo o descarga: lo mismo que la última vez, sin subir
    const kg = EX[id].u === 'kg' || EX[id].u === 'ayuda', c = kg && coach(id, p, { R: plan(id), step: step(id), bw: S.bw || BASE_BW, light: true, today: when || iso(), follow: (w, i) => follow(id, w, i) }), t = m.des ? 'Semana de descarga: ' : 'Día flojo: ';
    return { sets: c ? c.sets : plan(id).map((_, i) => ({ w: null, r: (p.sets[i] || p.sets.at(-1)).r })), t: t + (c?.kind === 'baja' ? 'un poco menos de peso' : kg ? 'mismo peso, menos series' : 'menos series'), why: 'Hoy no se sube nada, y este día no cuenta para calcular tus próximos pesos.', kind: 'igual' }; }
  const aj = p && S.aj[id]; if (aj && aj.de === p.log && aj.sets.length === plan(id).length) return { sets: aj.sets, t: 'Ajustado por la IA', why: aj.why || 'Lo cambió al repasar tu último entreno. Puedes deshacerlo en el repaso del entreno.', kind: 'igual' };
  return p && coach(id, p, { R: plan(id), ladder: escalera(id), step: step(id), bw: S.bw || BASE_BW, light: light(id), today: when || iso(), follow: (w, i) => follow(id, w, i) }); };
function rows(id) {
  if (S.cur?.ex[id]) return S.cur.ex[id];
  const c = advise(id); return plan(id).map((s, i) => c ? { ...c.sets[i], ok: false } : { w: null, r: s[0], ok: false });
}
function start(d) { if (!S.cur) S.cur = { id: Date.now(), day: d, date: iso(), start: 0, min: 0, ex: {}, warm: {}, more: {}, sub: {}, omit: [], menos: {}, ...(desOn(iso()) ? { des: true } : {}) }; return S.cur; }
const anyOk = l => Object.values(l.ex).some(q => q.some(s => s.ok)); // ¿hay alguna serie hecha?
const stamp = () => { if (S.cur && !editing() && !S.cur.start) { S.cur.date = iso(); S.cur.start = Date.now(); } }; // el reloj empieza con la primera marca, no al abrir
function trim() { // al quitar series del plan de hoy, sobran las que no estén hechas
  for (const id in S.cur.ex) { const q = S.cur.ex[id], n = plan(id).length; if (!q.some(s => s.ok)) { delete S.cur.ex[id]; continue; } while (q.length > n && !q.at(-1).ok) q.pop(); while (q.length < n) q.push({ ...q.at(-1), ok: false }); } }
const own = id => { const r = rows(id); start(dayOf(id).id); return S.cur.ex[id] = r; };
const count = (l, id) => (l?.ex[id] || []).filter(s => s.ok).length;
const rep = (id, s) => EX[id].u === 'reps' ? `${s.r}` : EX[id].u === 'seg' ? `${s.r} s` : `${s.w == null ? '–' : num(s.w)} × ${s.r}`;
const kgs = id => EX[id].u === 'ayuda' ? ' kg de ayuda' : EX[id].per ? ' kg por lado' : ' kg';
const says = (id, s) => EX[id].u === 'reps' ? `${s.r} reps` : EX[id].u === 'seg' ? `${s.r} s` : `${s.w == null ? '–' : num(s.w)}${kgs(id)} × ${s.r}`;
const brief = (id, R) => { const w = R[0].w; if (w != null && R.every(s => s.r == null)) return `${num(w)}${kgs(id)}`; return w == null ? `${R.map(s => s.r).join(' · ')}${EX[id].u === 'seg' ? ' s' : ' reps'}` : R.every(s => s.w === w) ? `${num(w)}${kgs(id)} × ${R.map(s => s.r).join(' · ')}` : `${R.map(s => rep(id, s)).join(' · ')}${EX[id].u === 'ayuda' ? ' (kg de ayuda)' : ' (kg)'}`; };
const range = s => s[0] === s[1] ? s[0] : `${s[0]}-${s[1]}`;
const scheme = id => { const e = EX[id], p = plan(id); return (e.t === 'PI' ? p.map(range).join(' / ') : `${p.length} x ${range(p[0])}${e.u === 'seg' ? ' s' : ''}`) + (e.side ? ' por lado' : ''); };

// ---------- Piezas de pantalla ----------
const disc = `<svg class="disc" viewBox="0 0 200 200" aria-hidden="true"><g class="turn"><circle cx="100" cy="100" r="98" fill="#000" fill-opacity=".16"/><circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/><circle cx="100" cy="100" r="58" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="10"/><path d="M42 74a64 64 0 0 1 35-34M158 126a64 64 0 0 1-35 34" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="100" r="34" fill="#c9ced3"/><circle cx="100" cy="100" r="26" fill="#9aa1a8"/><circle cx="100" cy="100" r="13" fill="#17191c"/></g></svg>`;
const thumb = id => Anim.has(id) ? `<canvas data-still="${id}"></canvas>` : `<img src="${id}.jpg" alt="" loading="lazy">`;
const listOf = (d, l, go) => `<ul class="list">${(l && l === S.cur ? ids(l) : exs(d)).map(id => `<li><a href="#ex-${id}">${thumb(id)}<span><b>${EX[id].n}</b><span class="mut sm">${go && (l?.ex[id] || src(id)) && rows(id).every(s => EX[id].t == null || s.w != null) ? brief(id, rows(id)) : scheme(id) + (go ? ', primera vez' : '')}</span></span><span class="dots" aria-label="${count(l, id)} de ${plan(id).length} series">${plan(id).map((_, i) => `<i class="${l?.ex[id]?.[i]?.ok ? 'on' : ''}"></i>`).join('')}</span></a></li>`).join('')}</ul>`;
function grips() { const id = location.hash.slice(4), g = $('gc'), h = $('hc'); if (g) Anim.paint(g, id, 0, 'grip'); if (h) Anim.paint(h, id, 0, 'height'); }
function stills() { grips(); document.querySelectorAll('[data-still]').forEach(c => Anim.paint(c, c.dataset.still, ({ m1: .3, m2: .3, s2: .3, x1: .5 })[c.dataset.still] ?? .8)); }
let toastT; function toast(m, label, fn) { const t = $('toast'); t.textContent = m; if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); } t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, label ? 8000 : 4000); }

// ---------- Hoy ----------
let pick = null;
const plus = n => { const t = new Date(); return iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n)); };
const nextDay = () => { const t = iso(), done = S.log.some(l => l.date === t); for (let i = done ? 1 : 0; i < 9; i++) { const p = diaPlan(plus(i), t, S.log, S.skip); if (p.id) return [DAYS.find(d => d.id === p.id), i, p.rec, done]; } };
// Cambios que propone la app o la IA. Todos se pueden deshacer.
const keep = () => JSON.stringify({ cur: S.cur, lv: S.lv, lvno: S.lvno, des: S.des, desno: S.desno, skip: S.skip });
const undo = k => { Object.assign(S, JSON.parse(k)); save(); route(); };
const doing = (msg, fn) => { const k = keep(); fn(); save(); route(); toast(msg, 'Deshacer', () => undo(k)); };
const baseOf = id => { for (const k in S.cur?.sub || {}) if (S.cur.sub[k] === id) return k; return id; };
const altsOf = id => (ALT[baseOf(id)] || []).map(k => S.lv[k] || k).filter(k => k !== id && !(S.cur ? ids(S.cur) : exs(dayOf(id).id)).includes(k));
const setSub = (id, to) => { const b = baseOf(id); start(dayOf(id).id); if (to === b) delete S.cur.sub[b]; else S.cur.sub[b] = to; };
const setLv = (id, to) => { const b = Object.keys(EX).find(k => !EX[k].up && (k === id || S.lv[k] === id)); S.lv[b] = to; if (S.cur?.ex[id] && !S.cur.ex[id].some(s => s.ok)) delete S.cur.ex[id]; };
const setFlo = v => { start(hoyDia().id); if (v) S.cur.flo = true; else delete S.cur.flo; trim(); };
const setDes = () => { S.des = iso(); if (S.cur) { S.cur.des = true; delete S.cur.flo; trim(); } };
const hoyDia = () => S.cur ? DAYS.find(x => x.id === S.cur.day) : pick ? DAYS.find(x => x.id === pick) : nextDay()[0];
const lvUp = id => { const n = subida(id, sorted(), EX[id].sets); return n && !(S.lvno[id] && daysTo(S.lvno[id], iso()) < 28) ? n : null; };
const lvCard = id => { const n = lvUp(id); return n ? `<div class="card"><b>¿Pasas a ${EX[n].n.toLowerCase()}?</b><p>Llevas dos días al máximo en ${EX[id].n.toLowerCase()}. Es el siguiente paso; tu historial se conserva.</p><div class="btns"><button class="yes" data-lv="${id}">Sí, cambiar</button><button data-lvno="${id}">Ahora no</button></div></div>` : ''; };
const wireLv = () => { view.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const id = b.dataset.lv, n = lvUp(id); if (!n) return; const inEx = location.hash === '#ex-' + id; doing(`Cambiado a ${EX[n].n.toLowerCase()}.`, () => setLv(id, n)); if (inEx) location.hash = 'ex-' + n; });
  view.querySelectorAll('[data-lvno]').forEach(b => b.onclick = () => { S.lvno[b.dataset.lvno] = iso(); save(); route(); }); };
// Menos de la mitad de un día del tronco (martes, miércoles o jueves): puede no contar como hecho
const recupera = c => c.day === 's' && S.skip !== monday() && ['m', 'x'].some(w => !S.log.some(l => l.day === w && !l.corto && l.date < c.date && Date.parse(c.date) - Date.parse(l.date) <= ((new Date(c.date + 'T00:00:00Z').getUTCDay() + 6) % 7) * 864e5));
const pocas = () => { const L = ids(S.cur); return ('mxj'.includes(S.cur.day) || recupera(S.cur)) && L.reduce((a, id) => a + count(S.cur, id), 0) * 2 < L.reduce((a, id) => a + plan(id).length, 0); };
function acabado(cur, min) {
  const l = { ...cur, warm: {}, more: {}, sub: cur.sub, omit: [], menos: {}, min, ex: {} };
  for (const id in cur.ex) { const k = cur.ex[id].filter(s => s.ok); if (k.length) { l.ex[id] = k; if (cur.more[id]) l.more[id] = true; } }
  l.m = Math.max(Date.now(), (cur.m || 0) + 1); return l;
}
function cerrarViejo() { // un entreno de otro día que no se terminó se guarda solo
  const c = S.cur; if (!c || editing() || c.date >= iso() || c.start && Date.now() - c.start < 5 * 36e5) return;
  if (anyOk(c)) { const l = acabado(c, c.min || 0); if (pocas()) l.corto = true; S.log = S.log.filter(x => x.id !== l.id).concat(l); setTimeout(() => toast('He guardado el entreno que dejaste sin terminar.'), 0); }
  S.cur = null; stopT(); save();
}
const DEF_WD = { 2: 'm', 3: 'x', 4: 'j', 6: 's', 0: 'd' }, CORTO = { m: 'Pecho', x: 'Espalda', j: 'Pierna', s: 'Torso', d: 'Hombro' };
const WD = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const wdDe = s => new Date(s + 'T00:00:00Z').getUTCDay();
let sel = null; // día real tocado en una semana reorganizada
let diaVisto = iso();
function alVolver() { if (document.hidden || iso() === diaVisto) return; diaVisto = iso(); pick = null; sel = null; if (['', '#', '#hoy'].includes(location.hash)) route(); }
document.addEventListener('visibilitychange', alVolver); addEventListener('pageshow', alVolver); addEventListener('focus', alVolver); setInterval(alVolver, 30000);
function semanaVista() { // null = semana normal
  const t = iso(), mon = monday(), L = [];
  if (!S.log.length || S.skip === mon) return null;
  let cambia = false;
  for (let i = 0, date = mon; i < 7; i++, date = new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10)) {
    const wd = wdDe(date), def = DEF_WD[wd] || null, hecho = S.log.find(l => l.date === date && !l.corto);
    const plan = diaPlan(date, date < t ? date : t, S.log, S.skip).id;
    const id = hecho ? hecho.day : date < t ? null : plan, falta = !hecho && date < t && !!plan;
    if (falta || id !== def && (hecho || date >= t)) cambia = true;
    if (wd !== 1 || id) L.push({ date, wd, def, id, falta, movido: !!id && id !== def });
  }
  return cambia ? L : null;
}
function hoy() {
  cerrarViejo();
  const [n, off, rec, did] = nextDay(), d = hoyDia(), cur = S.cur, L = cur ? ids(cur) : exs(d.id), tired = !cur && descarga(S.log, iso(), S.des, S.desno);
  const total = L.reduce((a, id) => a + plan(id).length, 0), done = cur ? L.reduce((a, id) => a + count(cur, id), 0) : 0, m = cur?.start ? Math.floor((Date.now() - cur.start) / 6e4) : 0;
  const when = cur ? `${done} de ${total} series${cur.date === iso() && m < 300 ? ` · ${m} min` : ` · ${fmtD(cur.date)}`}` : d === n ? (off ? `${did ? 'Hoy ya has entrenado.' : 'Hoy descansas.'}${off === 1 ? ' Mañana toca esto.' : ''}` : 'Te toca hoy') : 'Otro día de la rutina';
  const first = L.find(id => count(cur, id) < plan(id).length) || L[0];
  const V = cur ? null : semanaVista(), selOk = V && sel && sel.pick === pick ? V.find(v => v.date === sel.date) : null;
  const vis = V && (selOk || (pick ? V.find(v => v.id === d.id && v.date >= iso()) || V.find(v => v.id === d.id) : V.find(v => v.date === plus(off))));
  const titulo = cur ? (cur.day !== DEF_WD[wdDe(cur.date)] ? WD[wdDe(cur.date)] : d.name) : vis ? WD[vis.wd] : d.name;
  const botones = cur ? '' : V ? `<div class="days real">${V.map(v => `<button data-date="${v.date}"${v.id ? ` data-d="${v.id}"` : ''} class="${v.falta ? 'falta' : ''}${v.movido ? ' movido' : ''}" aria-label="${WD[v.wd]}: ${v.id ? DAYS.find(x => x.id === v.id).focus : v.falta ? 'falta' : 'descanso'}${v.movido ? ', movido' : ''}" aria-pressed="${v === vis}">${WD[v.wd].slice(0, 3)}<small>${v.id ? CORTO[v.id] : v.falta ? 'Falta' : 'Descanso'}</small></button>`).join('')}</div>`
    : `<div class="days">${DAYS.map(x => `<button data-pick="${x.id}" data-d="${x.id}" aria-label="${x.name}" aria-pressed="${x === d}">${x.name.slice(0, 3)}</button>`).join('')}</div>`;
  const tocar = () => view.querySelectorAll('[data-date]').forEach(b => b.onclick = () => { const v = V.find(x => x.date === b.dataset.date); if (v.id) pick = v.id; sel = { date: v.date, pick }; hoy(); });
  if (vis && !vis.id) { // día sin entreno: descanso o perdido
    view.innerHTML = `<div data-d="${vis.def || d.id}"><header class="hero">${disc}<h1>${WD[vis.wd]}</h1><p>${vis.falta ? 'Falta' : 'Descanso'}</p></header>${botones}
    <div class="pad"><p class="note">${vis.falta ? 'Este día no se entrenó.' : 'Este día toca descansar.'} La semana se ha reorganizado; la que viene vuelve la rutina normal.</p>${vis.def ? `<div class="tools"><button id="igual">Ver ${DAYS.find(x => x.id === vis.def).focus.toLowerCase()}</button></div>` : ''}</div></div>`;
    tocar(); if ($('igual')) $('igual').onclick = () => { pick = vis.def; sel = null; hoy(); };
    return stills();
  }
  view.innerHTML = `<div data-d="${d.id}"><header class="hero">${disc}<h1>${titulo}</h1><p>${d.focus}</p><p class="mut">${when}</p></header>
  ${botones}
  <div class="pad"><a class="go" href="#ex-${first}">${cur ? (done >= total ? 'Repasar ejercicios' : 'Seguir entrenando') : 'Empezar entreno'}</a>
  ${cur && m >= 90 && m < 300 && done < total ? '<p class="note">Llevas más de 90 min: quita una serie del último ejercicio.</p>' : ''}
  ${!cur && d === n && rec ? `<div class="card"><b>${d.id === 'j' ? 'Hoy toca la pierna' : `Hoy va ${d.focus.toLowerCase()}`}</b><p>${'La semana se ha reorganizado por lo que quedó sin hacer. La que viene vuelve la rutina normal.'}</p><div class="btns"><button id="norec">No recuperar esta semana</button></div></div>` : ''}
  ${tired ? `<div class="card"><b>Te vendría bien una semana de descarga</b><p>${tired} Serían 7 días con el mismo peso y la mitad de series, para recuperarte. No cuenta para tus próximos pesos.</p><div class="btns"><button class="yes" id="desgo">Empezar hoy</button><button id="desno">Ahora no</button></div></div>` : ''}
  ${desOn(iso()) ? `<div class="card"><b>Semana de descarga, día ${daysTo(S.des, iso()) + 1} de 7</b><p>Mismo peso y la mitad de series.</p><div class="btns"><button id="desend">Terminarla ya</button></div></div>` : ''}
  ${L.map(lvCard).join('')}
  <div class="tools">${desOn(iso()) || cur && editing() || !framed && !cur?.flo ? '' : `<button id="flo" aria-pressed="${!!cur?.flo}">${cur?.flo ? 'Día flojo: una serie menos' : 'Hoy estoy flojo'}</button>`}<a href="#asistente">Escribir a la IA</a>${Voz && !framed ? '<button id="iav">🎤 Hablar a la IA</button>' : ''}</div>
  ${done ? '' : `<p class="note">Antes de empezar: 5 min de cardio suave${d.cuff ? ' y 2 x 15 de rotación externa con goma o polea muy ligera (sáltala si molesta)' : ''}.</p>`}
  <button id="cre" class="cre ${S.cre.includes(iso()) ? 'on' : ''}" aria-pressed="${S.cre.includes(iso())}"><span>${S.cre.includes(iso()) ? 'Creatina de hoy, tomada' : 'Creatina de hoy, pendiente'}</span><i>${tick}</i></button>
  ${d.id === 'j' && light('j1') ? '<p class="note">Pierna en adaptación hasta el 6 de enero: 2 series por ejercicio y peso ligero. Los abs, completos.</p>' : ''}</div>
  <div class="pad">${listOf(d.id, cur, 1)}${cur ? `<div class="two"><button class="go alt" id="drop">Descartar</button><button class="go" id="finish">Terminar entreno</button></div>` : ''}</div></div>`;
  view.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { pick = b.dataset.pick; hoy(); });
  tocar();
  wireLv(); if ($('norec')) $('norec').onclick = () => doing('Esta semana no se recupera.', () => S.skip = monday());
  if ($('desgo')) $('desgo').onclick = () => doing('Empieza la semana de descarga.', setDes); if ($('desno')) $('desno').onclick = () => { S.desno = iso(); save(); hoy(); };
  if ($('desend')) $('desend').onclick = () => doing('Descarga terminada.', () => { S.des = plus(-7); if (S.cur) { delete S.cur.des; trim(); } });
  if ($('iav')) $('iav').onclick = () => { history.pushState(null, '', '#asistente'); route(); scrollTo(0, 0); if ($('askv')) escuchar(); }; // en el mismo toque: el iPhone lo exige para abrir el micrófono
  if ($('flo')) $('flo').onclick = () => { const y = scrollY, on = !S.cur?.flo; doing(on ? 'Día flojo: una serie menos en cada ejercicio.' : 'Vuelves al plan normal.', () => setFlo(on)); scrollTo(0, y); };
  $('cre').onclick = () => { const t = iso(), y = scrollY; S.cre = S.cre.includes(t) ? S.cre.filter(x => x !== t) : [...S.cre, t]; save(); hoy(); scrollTo(0, y); };
  if (cur) {
    $('finish').onclick = () => { const l = acabado(cur, cur.min || (cur.date === iso() ? Math.min(300, m) : 0));
      if (!Object.keys(l.ex).length) return toast('Aún no has marcado ninguna serie.');
      if (!editing()) { delete l.corto; if (pocas() && confirm('Has hecho menos de la mitad.\\n\\nAceptar: lo recuperas otro día.\\nCancelar: cuenta como hecho.')) l.corto = true; }
      if (!editing()) setTimeout(() => repasar(l.id), 0);
      S.log = S.log.filter(x => x.id !== l.id).concat(l); pick = null; S.cur = null; endId = l.id; stopT(); save(); location.hash = 'resumen'; const n = prs(l).length; n ? party(n === 1 ? 'Entreno guardado, con un récord.' : `Entreno guardado, con ${n} récords.`) : toast('Entreno guardado.'); };
    $('drop').onclick = () => { const old = S.cur; S.cur = null; stopT(); save(); hoy(); toast('Entreno descartado.', 'Deshacer', () => { S.cur = old; save(); route(); }); };
  }
  stills();
}
function rutina() {
  view.innerHTML = `<div class="pad"><h1>Rutina</h1><p class="mut" style="margin-top:6px">Toca un ejercicio para ver el movimiento.</p></div>${DAYS.map(d => `<div class="pad" style="padding-top:32px"><h2>${d.name}</h2><p class="mut">${d.focus}</p>${listOf(d.id, S.cur?.day === d.id ? S.cur : null)}</div>`).join('')}`;
  stills();
}

// ---------- Ejercicio ----------
const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>';
function ejercicio(id) {
  const e = EX[id], d = dayOf(id), all = S.cur?.day === d.id ? ids(S.cur) : exs(d.id), i = all.indexOf(id), l = src(id), c = advise(id), edit = editing(), locked = S.cur && S.cur.day !== d.id, weighted = e.u === 'kg' || e.u === 'ayuda';
  const prev = all[i - 1], next = all[i + 1], a = Anim.has(id), open = new Set(), alts = altsOf(id), sb = baseOf(id);
  view.innerHTML = `<div data-d="${d.id}"><div class="top"><a href="#hoy">‹ Volver</a><span>${d.name}, ${i + 1} de ${all.length}</span></div>
  <div class="stage"><canvas id="cv" role="img" aria-label="Animación: ${e.n}"></canvas>${PIC[id] ? `<div id="ph" class="pic" hidden><img src="${PIC[id]}.jpg" alt="Máquina o material: ${e.n}"></div>` : ''}
  ${GRIP[id] ? `<div id="gr" hidden>${GPIC[id] ? `<div class="pic"${GPIC[id] === 'g-zigzag' ? ' style="padding-top:62px"' : ''}><img src="${GPIC[id]}.jpg" alt="${NAME[TOOL[id]][0]}"></div>` : ''}<canvas id="gc" role="img" aria-label="Dibujo del agarre"></canvas><div class="gt">${TOOL[id] ? `<b>${id === 's4' ? 'Dos asas individuales' : NAME[TOOL[id]][0]}</b>` : ''}<p>${[HOW[GRIP[id][0]], GRIP[id][1]].filter(Boolean).join(' ')}</p>${GRIP[id][2] ? `<p><b>${GRIP[id][2]}.</b></p>` : ''}${TOOL[id] ? `<p class="mut sm" style="margin-top:8px">Para buscarlo: ${[NAME[TOOL[id]][1], `en inglés, ${NAME[TOOL[id]][2]}`, HAND[GRIP[id][0]]].filter(Boolean).join('; ')}.</p>` : ''}</div>${CABLE[id] ? `<canvas id="hc" role="img" aria-label="Altura de la polea"></canvas><div class="gt"><b>Altura de la polea</b><p>${CABLE[id][1]}.</p></div>` : ''}</div>` : ''}
  ${!PIC[id] && !GRIP[id] ? '' : `<div class="seg">${[['a', 'Animación'], ...(PIC[id] ? [['p', /mancuernas|barraz|olimpica/.test(PIC[id]) ? 'Material' : 'Máquina']] : []), ...(GRIP[id] ? [['g', CABLE[id] ? 'Agarre y polea' : id === 'j1' ? 'Pies' : 'Agarre']] : [])].map(([k, t]) => `<button data-v="${k}" aria-pressed="${k === 'a'}">${t}</button>`).join('')}</div>`}</div>
  ${a ? `<div class="sbar" id="sbar"><p id="cap"></p><button id="slow" aria-pressed="false">Lento</button><button id="play">Pausa</button></div>` : ''}
  <div class="pad"><h1>${e.n}</h1>${a ? `<p class="mut" id="cam">${Anim.scenes[id].cam}. En rojo: ${Anim.scenes[id].work.toLowerCase()}.</p>` : ''}${PNOTE[id] ? `<p class="mut" id="phn" hidden>${PNOTE[id]}</p>` : ''}
  <dl>${e.g ? `<div class="w"><dt>${e.gl || 'Agarre'}</dt><dd>${e.g}</dd></div>` : ''}<div><dt>Series x reps</dt><dd>${scheme(id)}</dd></div><div><dt>Descanso</dt><dd>${mmss(e.r)}${e.side ? ', tras los dos lados' : ''}</dd></div><div class="w"><dt>Tipo</dt><dd>${e.t === 'PI' ? 'PI, baja un 10% en cada serie' : e.t === 'MP' ? 'MP, mismo peso en todas' : 'Sin peso'}</dd></div></dl>
  ${e.note ? `<p class="note">${e.note}</p>` : ''}${lvCard(id)}
  ${locked || edit ? '' : `${sb !== id ? `<p class="note">Solo por hoy, en lugar de ${EX[sb].n.toLowerCase()}.</p>` : ''}<div class="tools"><button id="busy" aria-expanded="false">Máquina ocupada</button><a href="#asistente">Preguntar a la IA</a></div>
  <div id="alts" class="alts" hidden><p class="mut sm">${alts.length ? 'Cambia solo por hoy. Trabaja lo mismo:' : 'No tengo una alternativa buena para este. Déjalo para más tarde.'}</p>${alts.map(k => `<button data-sub="${k}"><canvas data-still="${k}"></canvas><span>${EX[k].n}<small>${scheme(k)}</small></span></button>`).join('')}<div class="btns">${sb !== id ? `<button data-sub="${sb}">Volver a ${EX[sb].n.toLowerCase()}</button>` : ''}${next ? '<button id="later">Dejarlo para más tarde</button>' : ''}</div></div>`}</div>
  ${locked ? `<div class="pad"><p class="note">Tienes abierto el entreno del ${DAYS.find(x => x.id === S.cur.day).name.toLowerCase()}. Termínalo en Hoy para apuntar aquí.</p></div>` : `
    <div class="pad"><h2>Series</h2>${l ? `<p class="mut sm" style="margin-bottom:10px">${l.base ? 'El' : 'La última vez,'} ${fmtD(l.date)}: ${brief(id, l.sets)}${l.more ? ' (podías hacer más)' : ''}</p>` : ''}
  ${(b => b ? `<p class="sm" style="margin-bottom:10px">Tu récord: <b>${mark(id, b.top)}</b>. <a href="#progreso" id="seep">Ver progreso</a></p>` : '')(best(id, S.log))}
  ${edit ? '' : c ? `<div class="coach ${c.kind}"><b>${c.t}</b><p>${c.why}</p></div><p class="sm mut">Marca ✓ al terminar cada serie. Toca el número solo si has hecho otra cosa.</p>` : `<div class="coach"><b>Primera vez: eliges tú</b><p>Pon un peso con el que llegues a las repeticiones y te sobren 1 o 2. El próximo día ya te lo digo yo.</p></div>`}
  <div id="sets"></div>${weighted && escalera(id) ? `<p class="mut sm">${TOOL[id] === 'man' ? 'Mancuernas: de 1 en 1 kg hasta 10, y de 2 en 2 desde 10.' : 'Placas de 7 kg y una o dos mini pesas de 2,5.'}</p>` : weighted ? `<label class="fld sm" style="grid-template-columns:1fr 96px;align-items:center">Lo mínimo que puedes subir en este ejercicio (kg)<input id="stepw" inputmode="decimal" value="${num(step(id))}"></label>` : ''}</div>`}
  <div class="pad"><div class="two">${prev ? `<a class="go alt" href="#ex-${prev}">Anterior</a>` : '<a class="go alt" href="#hoy">Lista</a>'}${next ? `<a class="go" href="#ex-${next}">Siguiente</a>` : '<a class="go" href="#hoy">Al resumen</a>'}</div></div></div>`;
  if (a) {
    const o = Anim.add($('cv'), id, $('cap')); if (!o.play) $('play').textContent = 'Ver';
    $('play').onclick = () => { o.play = !o.play; $('play').textContent = o.play ? 'Pausa' : 'Ver'; };
    $('slow').onclick = () => { const s = o.speed === 1; o.speed = s ? .45 : 1; $('slow').textContent = s ? 'Normal' : 'Lento'; };
    const show = v => { $('cv').hidden = $('sbar').hidden = $('cam').hidden = v !== 'a'; if ($('ph')) $('ph').hidden = v !== 'p'; if ($('phn')) $('phn').hidden = v !== 'p'; if ($('gr')) $('gr').hidden = v !== 'g'; if (v === 'g') grips();
      view.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    view.querySelectorAll('[data-v]').forEach(b => b.onclick = () => show(b.dataset.v));
  }
  wireLv(); if ($('busy')) $('busy').onclick = () => { const o = $('alts').hidden; $('alts').hidden = !o; $('busy').setAttribute('aria-expanded', o); if (o) stills(); };
  view.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { const to = b.dataset.sub, k = keep(); setSub(id, to); save(); location.hash = 'ex-' + to; toast(`Hoy haces ${EX[to].n.toLowerCase()}.`, 'Deshacer', () => { Object.assign(S, JSON.parse(k)); save(); if (location.hash === '#ex-' + id) route(); else location.hash = 'ex-' + id; }); });
  if ($('later')) $('later').onclick = () => { location.hash = 'ex-' + next; toast('Te lo recuerdo al final: queda sin marcar en la lista.'); };
  if ($('seep')) $('seep').onclick = () => { pEx = id; };
  if (locked) return;
  const warmText = n => { const p = e.warm[n][0], w = rows(id)[0].w; return typeof p === 'string' ? p : w ? `${num(Math.max(e.min || 0, round(id, w * p)))}${kgs(id)}` : `${p * 100}% de tu peso de la serie 1`; };
  const warmRows = () => e.warm.map(([, r], n) => { const on = !!S.cur?.warm[id]?.[n]; return `<div class="set wm ${on ? 'done' : ''}"><p><span>Calentamiento${e.warm.length > 1 ? ` ${n + 1}` : ''}</span><span class="mut">no cuenta</span></p><div class="row one"><div class="tgt"><b><span id="wt${n}">${warmText(n)}</span> × ${r}${e.side ? ' por lado' : ''}</b></div><button class="chk" data-w="${n}" aria-pressed="${on}" aria-label="Calentamiento ${n + 1} hecho">${tick}</button></div></div>`; }).join('');
  const face = s => `<b>${says(id, s)}</b>${e.bar && s.w > e.bar ? `<small>Barra de ${e.bar} + ${num((s.w - e.bar) / 2)} kg por lado</small>` : e.bar && s.w === e.bar ? '<small>La barra sola</small>' : ''}`;
  const draw = () => {
    const rs = rows(id), stp = (k, n, v, lab) => `<div class="stp"><button data-k="${k}" data-n="${n}" data-s="-1" aria-label="Menos ${lab}">−</button><label>${lab}<input id="${k}${n}" data-k="${k}" data-n="${n}" inputmode="decimal" value="${v == null ? '' : num(v)}" placeholder="–" autocomplete="off"></label><button data-k="${k}" data-n="${n}" data-s="1" aria-label="Más ${lab}">+</button></div>`;
    const fix = n => edit || !c || open.has(n);
    $('sets').innerHTML = warmRows() + rs.map((s, n) => { const g = plan(id)[n] || e.sets[n] || e.sets.at(-1), end = n === rs.length - 1; return `<div class="set ${s.ok ? 'done' : ''}"><p><span>Serie ${n + 1}</span><span class="mut">${range(g)} ${e.u === 'seg' ? 's' : 'reps'}${e.side ? ' por lado' : ''}</span></p><div class="row ${fix(n) && weighted ? '' : 'one'}">${fix(n) ? `${weighted ? stp('w', n, s.w, e.u === 'ayuda' ? 'kg ayuda' : e.per ? 'kg por lado' : e.bar ? 'kg en total' : 'kg') : ''}${stp('r', n, s.r, e.u === 'seg' ? 'segundos' : 'reps')}` : `<button class="tgt" id="tg${n}" data-fix="${n}" aria-label="Serie ${n + 1}: ${says(id, s)}. Corregir">${face(s)}</button>`}<button class="chk" data-c="${n}" aria-pressed="${s.ok}" aria-label="Serie ${n + 1} hecha">${tick}</button></div>${end && !S.cur?.flo && !S.cur?.des ? `<button class="more" id="more" aria-pressed="${!!S.cur?.more[id]}">Podía hacer más</button>` : ''}</div>`; }).join('');
    $('sets').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const n = +b.dataset.w; start(d.id); stamp(); const q = S.cur.warm[id] ||= []; for (let z = 0; z < e.warm.length; z++) q[z] = !!q[z]; q[n] = !q[n]; save(); draw(); if (q[n]) { if (S.sound) audio(); startT(Math.min(e.r, q.every(Boolean) ? 90 : 45)); } });
    if ($('more')) $('more').onclick = () => { own(id); const m = S.cur.more; if (m[id]) delete m[id]; else m[id] = true; save(); $('more').setAttribute('aria-pressed', !!m[id]); };
    $('sets').querySelectorAll('[data-fix]').forEach(b => b.onclick = () => { const n = +b.dataset.fix; open.add(n); draw(); $('r' + n).focus({ preventScroll: true }); });
    const put = (k, n, v) => { const q = own(id); q[n][k] = v; if (k === 'w' && (n === 0 || e.t !== 'PI')) for (let z = n + 1; z < q.length; z++) if (!q[z].ok) { const f = follow(id, v, z); if (f != null || e.u !== 'ayuda') q[z].w = f; } save(); };
    $('sets').querySelectorAll('input').forEach(x => { x.onfocus = () => x.select(); x.onchange = () => { const v = x.value.trim() === '' ? null : parse(x.value); put(x.dataset.k, +x.dataset.n, x.dataset.k === 'r' && v != null ? Math.round(v) : v); sync(); }; });
    $('sets').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.k, n = +b.dataset.n, by = e.u === 'seg' && k === 'r' ? 5 : 1, v = rows(id)[n][k]; put(k, n, k === 'w' ? mover(id, v, +b.dataset.s) : Math.max(0, +((v || 0) + by * b.dataset.s).toFixed(2))); sync(); });
    $('sets').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const n = +b.dataset.c, q = own(id), s = q[n];
      if (!s.ok && weighted && s.w == null) { $('w' + n).focus(); return toast(e.u === 'ayuda' ? 'Pon los kg de ayuda (0 si no usas).' : 'Pon primero los kilos.'); } if (!s.ok && !s.r) { $('r' + n).focus(); return toast('Pon primero las repeticiones.'); }
      const rec = !s.ok && beats(id, s, (() => { const o = older(S.cur); return best(id, o) && best(id, [...o, { ex: { [id]: q } }]); })());
      s.ok = !s.ok; if (s.ok) { open.delete(n); stamp(); } save(); draw(); document.querySelector(`[data-c="${n}"]`).focus({ preventScroll: true }); if (s.ok) { if (S.sound) audio(); const after = q.every(z => z.ok) ? [...all.slice(i + 1), ...all.slice(0, i)].find(k => count(S.cur, k) < plan(k).length) : null; startT(e.r, after); if (rec) party(`Récord: ${mark(id, s)}`); else if (next && q.every(z => z.ok)) toast('Ejercicio completado.', 'Siguiente', () => location.hash = 'ex-' + next); } });
  };
  const sync = () => { rows(id).forEach((s, n) => { for (const k of ['w', 'r']) { const x = $(k + n); if (x) x.value = s[k] == null ? '' : num(s[k]); } if ($('tg' + n)) $('tg' + n).innerHTML = face(s); }); e.warm.forEach((_, n) => { if ($('wt' + n)) $('wt' + n).textContent = warmText(n); }); };
  draw();
  if ($('up')) $('up').onclick = () => { const q = own(id), w = Math.max(0, q[0].w + step(id) * (e.u === 'ayuda' ? -1 : 1)); q.forEach((s, n) => { const f = follow(id, w, n); if (f != null) s.w = f; s.r = plan(id)[n][0]; }); save(); ejercicio(id); };
  if ($('stepw')) $('stepw').onchange = ev => { const v = parse(ev.target.value); if (v) S.step[id] = v; save(); ev.target.value = num(step(id)); sync(); };
}

// ---------- Marcas y récords ----------
const e1 = s => s.r <= 1 ? s.w : s.w * (1 + Math.min(s.r, 15) / 30); // 1RM estimado (Epley)
const kind = id => ({ kg: 'kg', ayuda: 'ayuda', reps: 'reps', seg: 'seg' })[EX[id].u];
const good = (id, l) => GR(id).flatMap(k => l.ex[k] || []).filter(s => s.ok && s.r && (kind(id) === 'reps' || kind(id) === 'seg' || s.w != null));
const older = l => sorted().reverse().filter(x => x.id !== l.id && (x.date < l.date || x.date === l.date && x.id < l.id));
function best(id, logs) { // mejores marcas de un ejercicio en esos entrenos
  const all = logs.flatMap(l => good(id, l)); if (!all.length) return null; const k = kind(id);
  if (k === 'kg') { const w = all.reduce((a, s) => s.w > a.w || s.w === a.w && s.r > a.r ? s : a); return { top: w, rm: Math.max(...all.map(e1)) }; }
  if (k === 'ayuda') return { top: all.reduce((a, s) => s.w < a.w || s.w === a.w && s.r > a.r ? s : a) };
  return { top: all.reduce((a, s) => s.r > a.r ? s : a) };
}
function beats(id, s, b) { // ¿esta serie mejora la marca b?
  if (!b) return ''; const k = kind(id), t = b.top;
  if (k === 'kg') return s.w > t.w ? 'peso' : s.w === t.w && s.r > t.r ? 'reps' : e1(s) > b.rm + .05 ? '1RM' : '';
  if (k === 'ayuda') return s.w < t.w ? 'ayuda' : s.w === t.w && s.r > t.r ? 'reps' : '';
  return s.r > t.r ? k : '';
}
const mark = (id, s) => ({ kg: `${num(s.w)}${kgs(id)} × ${s.r}`, ayuda: `${num(s.w)} kg de ayuda × ${s.r}`, reps: `${s.r} reps`, seg: `${s.r} s` })[kind(id)];
function prs(l) { const old = older(l), o = []; if (soft(l)) return o; for (const id of idsOf(l)) { const b = best(id, old), n = best(id, [l]); if (b && n) { const why = beats(id, n.top, b) || (n.rm > b.rm + .05 ? '1RM' : ''); if (why) o.push([id, why === '1RM' ? `1RM estimado, ${num(Math.round(n.rm * 2) / 2)} kg` : mark(id, n.top)]); } } return o; }
function party(m) { const t = $('toast'); toast(m); t.classList.remove('pr'); void t.offsetWidth; t.classList.add('pr'); setTimeout(() => t.classList.remove('pr'), 4000); try { navigator.vibrate?.([60, 60, 120]); } catch {} }

// ---------- Resumen al terminar ----------
let endId = null;
function resumen() {
  const l = S.log.find(x => x.id === endId) || sorted()[0]; if (!l) return historial(); const d = DAYS.find(x => x.id === l.day), r = prs(l), sets = Object.values(l.ex).flat(), vol = idsOf(l).filter(id => EX[id].u === 'kg').flatMap(id => good(id, l).map(s => s.w * s.r * (EX[id].side || EX[id].per ? 2 : 1))).reduce((a, b) => a + b, 0);
  view.innerHTML = `<div data-d="${d.id}"><header class="hero">${disc}<h1>${r.length ? (r.length === 1 ? 'Un récord' : `${r.length} récords`) : 'Hecho'}</h1><p>${d.focus}</p><p class="mut">${day(l.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p></header>
  <div class="pad"><dl class="kpi"><div><dt>Series</dt><dd>${sets.length}</dd></div><div><dt>Peso movido</dt><dd>${Math.round(vol).toLocaleString('es-ES')} kg</dd></div>${l.min ? `<div><dt>Duración</dt><dd>${l.min} min</dd></div>` : ''}</dl></div>
  ${r.length ? `<div class="pad"><h2>Récords de hoy</h2><ul class="recs">${r.map(([id, t]) => `<li><b>${EX[id].n}</b><span>${t}</span></li>`).join('')}</ul></div>` : ''}
  ${l === sorted().find(x => x.day === l.day) ? `<div class="pad"><h2>El próximo ${d.name.toLowerCase()}</h2><ul class="recs">${exs(l.day).filter(id => l.ex[id]).map(id => { const t = day(l.date), c = adviseOn(id, iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 7))); return `<li><b>${EX[id].n}</b><span>${c.kind === 'sube' ? '<i class="tri">▲</i> ' : ''}${brief(id, c.sets)}</span></li>`; }).join('')}</ul></div>` : ''}
  <div class="pad" id="rev"></div>
  <div class="pad"><div class="two"><a class="go alt" href="#historial">Historial</a><a class="go" href="#progreso">Ver progreso</a></div></div></div>`;
  pintaRepaso(l.id);
}

// ---------- Gráfica de una línea ----------
function chart(box, pts, fmt, name) { // pts: [{d:'2027-01-02', v:52.5, t:'texto'}]
  const W = Math.max(280, box.clientWidth), H = 210, L = 44, R = 70, T = 18, B = 30, xs = pts.map(p => +day(p.d)), vs = pts.map(p => p.v), a = Math.min(...vs), b = Math.max(...vs), gap = b - a || Math.max(1, b * .1);
  const st = [.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find(s => gap / s <= 3) || 200, lo = Math.max(0, Math.floor(a / st) * st - (b === a ? st : 0)), hi = Math.ceil(b / st) * st + (b === a ? st : 0), ticks = []; for (let v = lo; v <= hi + 1e-6; v += st) ticks.push(v);
  const X = x => xs.at(-1) === xs[0] ? L + (W - L - R) / 2 : L + (x - xs[0]) / (xs.at(-1) - xs[0]) * (W - L - R), Y = v => H - B - (v - lo) / (hi - lo) * (H - T - B), short = s => day(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), P = pts.map((p, i) => [X(xs[i]), Y(p.v)]), n = P.length - 1;
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}: de ${fmt(vs[0])} a ${fmt(vs[n])}">${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`).join('')}
  <text x="${P[0][0]}" y="${H - 8}" text-anchor="${n && P[n][0] > P[0][0] ? 'start' : 'middle'}">${short(pts[0].d)}</text>${n && P[n][0] - P[0][0] > 110 ? `<text x="${P[n][0]}" y="${H - 8}" text-anchor="end">${short(pts[n].d)}</text>` : ''}
  <line class="cross" y1="${T}" y2="${H - B}" hidden/>${n ? `<path class="ln" d="M${P.map(p => p.map(z => z.toFixed(1)).join(' ')).join('L')}"/>` : ''}${P.map((p, i) => n < 24 || i === n ? `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4.5"/>` : '').join('')}<circle class="pt hot" r="6.5" hidden/><text class="end" x="${P[n][0] + 10}" y="${P[n][1] + 5}">${fmt(vs[n])}</text></svg><div class="tip" hidden></div>`;
  const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), hot = box.querySelector('.hot'), cr = box.querySelector('.cross'), off = () => { tip.hidden = true; hot.setAttribute('hidden', ''); cr.setAttribute('hidden', ''); };
  const at = ev => { const x = ev.clientX - svg.getBoundingClientRect().left; let i = 0; P.forEach((p, j) => { if (Math.abs(p[0] - x) < Math.abs(P[i][0] - x)) i = j; }); hot.removeAttribute('hidden'); cr.removeAttribute('hidden'); hot.setAttribute('cx', P[i][0]); hot.setAttribute('cy', P[i][1]); cr.setAttribute('x1', P[i][0]); cr.setAttribute('x2', P[i][0]);
    tip.hidden = false; tip.innerHTML = `<b>${fmt(vs[i])}</b><span>${fmtD(pts[i].d)}${pts[i].t ? `<br>${pts[i].t}` : ''}</span>`; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, P[i][0] - tip.offsetWidth / 2)) + 'px'; tip.style.top = (P[i][1] > 90 ? P[i][1] - tip.offsetHeight - 14 : P[i][1] + 16) + 'px'; };
  svg.onpointermove = at; svg.onpointerdown = at; svg.onpointerleave = off;
}
const table = (pts, fmt) => `<details><summary>Ver los datos</summary><div><table>${[...pts].reverse().map(p => `<tr><td>${fmtD(p.d)}</td><td>${fmt(p.v)}</td><td class="mut">${p.t || ''}</td></tr>`).join('')}</table></div></details>`;

// ---------- Mapa muscular ----------
const doneBy = logs => { const o = {}; for (const l of logs) for (const id in l.ex) for (const m in WORK[id]) o[m] = (o[m] || 0) + good(id, l).length * WORK[id][m]; return o; };
const goalBy = () => { const o = {}; for (const id of DAYS.flatMap(d => exs(d.id))) for (const m in WORK[id]) o[m] = (o[m] || 0) + plan(id).length * WORK[id][m]; return o; };
const bodySVG = lv => { const f = m => `class="q${lv[m].q}" data-mu="${m}"`, el = (m, x, y, a, b, r = 0) => `<ellipse ${f(m)} cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${r} ${x} ${y})"/>`, pa = (m, d) => `<path ${f(m)} d="${d}"/>`;
  const base = '<path class="bd" d="M0 34L8 36Q9 45 14 47Q30 50 38 56Q47 63 48 80Q52 100 56 120Q60 140 61 158Q62 170 55 170Q50 168 49 156Q45 136 40 118Q35 104 33 88Q31 112 25 132Q30 148 32 166Q34 200 27 232Q30 256 24 280Q20 296 20 304L25 314L6 314Q8 300 8 288Q4 256 7 232Q3 200 1 174L0 172Z"/>', del = pa('hombro', 'M29 54Q44 54 46 76Q39 80 34 70Q33 60 29 54Z');
  const F = base + del + pa('alta', 'M9 45L25 51Q16 55 10 54Z') + pa('pecho', 'M2 60Q16 53 29 60Q34 74 27 84Q13 91 2 84Z') + el('biceps', 41.5, 92, 5.5, 13, -10) + el('antebrazo', 50, 129, 5.5, 18, -11) + [0, 1, 2, 3].map(i => `<rect ${f('abdomen')} x="1.500" y="${91 + i * 15}" width="12" height="13" rx="4"/>`).join('') + pa('abdomen', 'M16 92L28 90Q27 118 22 132L24 146Q18 144 16 140Z') + el('cuadriceps', 18, 200, 11, 28, 4);
  const K = base + del + pa('alta', 'M1 40L9 44Q18 50 28 54L16 71L1 108Z') + pa('dorsal', 'M18 73L32 76Q31 104 23 126Q12 120 4 109Z') + pa('lumbar', 'M2 114Q12 126 22 130L23 145Q12 146 2 152Z') + el('triceps', 41.5, 92, 6, 15, -10) + el('antebrazo', 50, 129, 5.5, 18, -11) + el('gluteo', 16, 163, 13.5, 13) + el('femoral', 18, 206, 10, 25, 3) + el('gemelo', 17, 256, 8, 20, 3);
  const both = (x, h) => `<g transform="translate(${x} 6)"><circle class="bd" cy="20" r="14.500"/>${h}<g transform="scale(-1 1)">${h}</g></g>`; return `<svg class="body" viewBox="0 0 280 342" role="group" aria-label="Mapa muscular, de frente y de espaldas">${both(72, F)}${both(208, K)}<text x="72" y="338" text-anchor="middle">Frente</text><text x="208" y="338" text-anchor="middle">Espalda</text></svg>`; };
function level(m) { // mejora media frente a la primera marca
  const o = []; for (const id in EX) { if (WORK[id][m] !== 1) continue; const L = sorted().reverse().filter(l => good(id, l).length && !(EX[id].leg && l.date < LEG_LIGHT_UNTIL)); if (L.length < 2) continue;
    const v = l => { const b = best(id, [l]); return b.rm || (kind(id) === 'ayuda' ? (S.bw > b.top.w ? S.bw - b.top.w : 0) : b.top.r); }, a = v(L[0]), z = Math.max(...L.map(v)); if (a > 0) o.push((z / a - 1) * 100); }
  if (!o.length) return null; const p = o.reduce((a, b) => a + b, 0) / o.length; return { p, n: LEVELS.find(x => p >= x[0] - .001)[1] };
}

// ---------- Progreso ----------
let pEx = null, pMet = 'rm', pSpan = 1, pMus = null;
const monday = (n = 0) => { const t = new Date(); return iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - (t.getDay() + 6) % 7 - 7 * n)); };
function progreso() {
  const newest = sorted()[0]; pEx ||= newest && exs(newest.day).find(id => newest.ex[id]) || 'm1';
  const recent = sorted().slice(0, 40).flatMap(l => prs(l).map(r => [...r, l.date])).slice(0, 5);
  view.innerHTML = `<div class="pad"><h1>Progreso</h1></div>
  <div class="pad"><h2>Fuerza por ejercicio</h2><select id="pex" aria-label="Ejercicio">${DAYS.map(d => `<optgroup label="${d.name}">${exs(d.id).map(id => `<option value="${id}" ${id === pEx ? 'selected' : ''}>${EX[id].n}</option>`).join('')}</optgroup>`).join('')}${(o => o.length ? `<optgroup label="Otros que has hecho">${o.map(id => `<option value="${id}" ${id === pEx ? 'selected' : ''}>${EX[id].n}</option>`).join('')}</optgroup>` : '')(Object.keys(EX).filter(id => !exs(id[0]).includes(id) && S.log.some(l => l.ex[id])))}</select><div id="pbox"></div></div>
  <div class="pad" style="padding-top:34px"><h2>Mapa muscular</h2><div class="sw" id="span"><button data-n="1" aria-pressed="${pSpan === 1}">Esta semana</button><button data-n="4" aria-pressed="${pSpan === 4}">4 semanas</button></div><div id="mbox"></div></div>
  <div class="pad" style="padding-top:34px"><h2>Últimos récords</h2>${recent.length ? `<ul class="recs">${recent.map(([id, t, d]) => `<li><b>${EX[id].n}</b><span>${t}<br><small class="mut">${fmtD(d)}</small></span></li>`).join('')}</ul>` : '<p class="mut">La primera vez que haces un ejercicio marca el punto de partida. Desde la segunda, aquí salen tus récords.</p>'}</div>
  <div class="pad" style="padding-top:34px"><h2>Peso corporal</h2><div class="add"><label class="fld" style="margin:0">Peso de hoy (kg)<input id="bwn" inputmode="decimal" placeholder="${S.bw ? num(S.bw) : '0'}"></label><button id="bwa" class="go">Guardar</button></div><div id="bbox"></div></div>`;
  $('pex').onchange = ev => { pEx = ev.target.value; drawEx(); }; $('span').querySelectorAll('button').forEach(b => b.onclick = () => { pSpan = +b.dataset.n; $('span').querySelectorAll('button').forEach(z => z.setAttribute('aria-pressed', z === b)); drawMap(); });
  $('bwa').onclick = () => { const v = parse($('bwn').value); if (!v || v < 25 || v > 300) return toast('Pon tu peso en kilos.'); addBw(v); $('bwn').value = ''; drawBw(); toast('Peso guardado.'); };
  drawEx(); drawMap(); drawBw();
}
function addBw(v) { S.bw = v; S.bws = S.bws.filter(x => x.d !== iso()).concat({ d: iso(), w: v }).sort((a, b) => a.d.localeCompare(b.d)); save(); }
function drawEx() {
  const id = pEx, k = kind(id), logs = sorted().reverse().filter(l => good(id, l).length), b = best(id, logs), rm = k === 'kg' && pMet === 'rm';
  if (!b) { $('pbox').innerHTML = `<p class="note">Todavía no has apuntado este ejercicio. <a href="#ex-${id}">Abrirlo</a></p>`; return; }
  const byDay = {}; for (const l of logs) (byDay[l.date] ||= []).push(l); const u = k === 'reps' ? '' : k === 'seg' ? ' s' : ' kg', fmt = v => num(Math.round(v * 10) / 10) + u;
  const pts = Object.entries(byDay).map(([d, L]) => { const z = best(id, L); return { d, v: rm ? z.rm : k === 'kg' || k === 'ayuda' ? z.top.w : z.top.r, t: L.flatMap(l => good(id, l)).map(s => rep(id, s)).join(' · ') }; });
  const title = { kg: rm ? '1RM estimado' : 'Peso máximo', ayuda: 'Ayuda de la máquina (menos es mejor)', reps: 'Más repeticiones en una serie', seg: 'Más segundos en una serie' }[k];
  $('pbox').innerHTML = `${k === 'kg' ? `<div class="sw" id="met"><button data-m="rm" aria-pressed="${rm}">1RM estimado</button><button data-m="w" aria-pressed="${!rm}">Peso máximo</button></div>` : ''}
  <dl class="kpi"><div><dt>${k === 'ayuda' ? 'Menos ayuda' : 'Mejor serie'}</dt><dd>${rep(id, b.top)}${k === 'reps' ? ' reps' : ''}</dd></div>${b.rm ? `<div><dt>1RM estimado</dt><dd>${fmt(b.rm)}</dd></div>` : ''}<div><dt>Días apuntados</dt><dd>${pts.length}</dd></div></dl><p class="sm" style="margin-top:14px;font-weight:600">${title}</p><div class="ch" id="ch"></div>
  ${pts.length < 2 ? '<p class="mut sm">Es tu punto de partida. Con otro día verás la línea.</p>' : ''}${rm ? '<p class="mut sm">El 1RM es lo máximo que podrías levantar una vez. Se calcula a partir de tus series, no hace falta probarlo. Con 12 o más repeticiones es menos preciso.</p>' : ''}${table(pts, fmt)}`;
  chart($('ch'), pts, fmt, title); if ($('met')) $('met').querySelectorAll('button').forEach(z => z.onclick = () => { pMet = z.dataset.m; drawEx(); });
}
function drawMap() {
  const from = monday(pSpan - 1), done = doneBy(S.log.filter(l => l.date >= from && l.date <= iso() && l.id !== S.cur?.id).concat(S.cur && S.cur.date >= from ? [S.cur] : [])), goal = goalBy(), lv = {};
  for (const m in MUS) { const a = done[m] || 0, g = goal[m] * pSpan, p = a / g; lv[m] = { a, g, q: !a ? 0 : p < .34 ? 1 : p < .67 ? 2 : p < 1 ? 3 : 4 }; }
  $('mbox').innerHTML = `${bodySVG(lv)}<div class="lg"><span>Nada</span>${[0, 1, 2, 3, 4].map(i => `<i class="q${i}"></i>`).join('')}<span>Plan completo</span></div><p id="mu" class="note" role="status"></p>
  <ul class="ml">${Object.keys(MUS).map(m => { const L = level(m); return `<li><button data-mu="${m}"><b>${MUS[m]}</b><span>${num(lv[m].a)} de ${num(lv[m].g)} series</span><u><i class="q${lv[m].q || 1}" style="width:${Math.min(100, lv[m].a / lv[m].g * 100)}%"></i></u><small class="mut">${L ? `${L.n}, ${L.p >= 0 ? '+' : ''}${num(Math.round(L.p))}% desde tu primera marca` : 'Sin nivel todavía'}</small></button></li>`; }).join('')}</ul>
  <p class="mut sm" style="margin-top:12px">Los ejercicios donde el músculo solo ayuda cuentan media serie. Niveles, contra tu propia primera marca: Bronce +5%, Plata +10%, Oro +20%, Platino +35%, Diamante +50%. En pierna se empieza a contar el 7 de enero.</p>`;
  const show = m => { pMus = m; const w = DAYS.flatMap(d => exs(d.id)).filter(id => WORK[id][m] === (m === 'lumbar' ? .5 : 1)).map(id => EX[id].n); $('mu').innerHTML = m ? `<b>${MUS[m]}: ${num(lv[m].a)} de ${num(lv[m].g)} series.</b> Lo trabajas sobre todo con: ${w.join(', ')}.` : 'Toca un músculo para ver qué lo trabaja.'; $('mbox').querySelectorAll('.body [data-mu]').forEach(x => x.classList.toggle('sel', x.dataset.mu === m)); };
  $('mbox').querySelectorAll('[data-mu]').forEach(x => x.onclick = () => { show(x.dataset.mu); if (x.tagName === 'BUTTON') $('mu').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); show(pMus);
}
function drawBw() { const p = S.bws.map(x => ({ d: x.d, v: x.w })), f = v => num(v) + ' kg'; $('bbox').innerHTML = p.length ? `<div class="ch" id="bch"></div>${table(p, f)}` : '<p class="mut" style="margin-top:12px">Pésate de vez en cuando, mejor a la misma hora, y aquí verás la evolución.</p>'; if (p.length) chart($('bch'), p, f, 'Peso corporal'); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (location.hash === '#progreso' && $('pbox')) { drawEx(); drawBw(); } }, 200); });

// ---------- Historial ----------
const HEX = { m: '#c8202b', x: '#1d5bb8', j: '#f5bd13', s: '#157a42', d: '#59626b' };
function historial() {
  const t = new Date(), mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - (t.getDay() + 6) % 7), end = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6), log = sorted();
  const wk = [...new Set(log.filter(l => l.date >= iso(mon) && l.date <= iso(end)).map(l => l.day))].sort((a, b) => DAYS.findIndex(d => d.id === a) - DAYS.findIndex(d => d.id === b));
  view.innerHTML = `<div class="pad"><h1>Historial</h1><p class="mut" style="margin-top:6px">${wk.length ? `Esta semana llevas ${wk.length} de 5 días.` : 'Cada día que entrenes esta semana carga un disco en la barra.'}</p>
  <svg class="bar" viewBox="0 0 340 120" role="img" aria-label="Barra con ${wk.length} discos esta semana"><rect x="0" y="56" width="96" height="8" rx="2" fill="#8d959c"/><rect x="92" y="44" width="12" height="32" rx="3" fill="#6d757c"/><rect x="104" y="52" width="222" height="16" rx="4" fill="#b4bbc1"/>${wk.map((d, i) => `<g class="plate" style="animation-delay:${i * .09}s"><rect x="${107 + i * 31}" y="8" width="28" height="104" rx="7" fill="${HEX[d]}"/><rect x="${111 + i * 31}" y="16" width="4" height="88" rx="2" fill="#fff" opacity=".28"/></g>`).join('')}</svg></div>
  <div class="pad"><h2>Entrenos</h2>${log.length ? log.map(l => { const d = DAYS.find(x => x.id === l.day), n = Object.values(l.ex).reduce((a, s) => a + s.length, 0); return `<details class="log"><summary>${d.name}, ${fmtD(l.date)} <span class="mut">· ${n} series${l.min ? ` · ${l.min} min` : ''}${l.flo ? ' · día flojo' : l.des ? ' · descarga' : ''}</span></summary><div>${idsOf(l).map(id => `<p><b>${EX[id].n}</b><br><span class="mut">${brief(id, l.ex[id])}${l.more[id] ? '. Podías hacer más' : ''}</span></p>`).join('')}
  <label class="fld sm">Fecha<input type="date" id="f${l.id}" data-date="${l.id}" value="${l.date}"></label><div class="btns"><button data-edit="${l.id}">Editar series</button><button data-del="${l.id}" class="bad">Borrar</button></div></div></details>`; }).join('') : '<p class="mut">Aún no hay entrenos. Cuando termines uno, aparecerá aquí con todas sus series.</p>'}</div>`;
  const find = v => S.log.find(l => String(l.id) === v);
  view.querySelectorAll('[data-date]').forEach(x => x.onchange = () => { if (!x.value) return; const g = find(x.dataset.date); g.date = x.value; g.m = Math.max(Date.now(), (g.m || 0) + 1); save(); historial(); toast('Fecha cambiada.'); });
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const l = find(b.dataset.del); S.log = S.log.filter(x => x !== l); S.gone.push(l.id); S.gt[l.id] = Math.max(Date.now(), (l.m || 0) + 1); save(); historial(); toast('Entreno borrado.', 'Deshacer', () => { S.gone = S.gone.filter(x => x !== l.id); l.m = Math.max(Date.now(), S.gt[l.id] || 0) + 1; delete S.gt[l.id]; S.log.push(l); save(); route(); }); });
  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { if (S.cur) return toast('Termina antes el entreno que tienes abierto.'); const l = find(b.dataset.edit); S.cur = JSON.parse(JSON.stringify(l));
    for (const id in S.cur.ex) while (S.cur.ex[id].length < plan(id).length) S.cur.ex[id].push({ w: S.cur.ex[id].at(-1).w, r: plan(id)[S.cur.ex[id].length][0], ok: false }); save(); location.hash = 'hoy'; });
}

// ---------- Ajustes ----------
function ajustes() {
  const inst = !framed && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone;
  view.innerHTML = `<div class="pad"><h1>Ajustes</h1>${inst ? '<p class="note"><b>Instálala en este dispositivo.</b> Android: en Chrome, menú de tres puntos y «Añadir a pantalla de inicio». iPhone: en Safari, Compartir y «Añadir a pantalla de inicio». Ordenador: en Chrome o Edge, el icono de instalar de la barra de direcciones.</p>' : ''}
  <label class="fld">Nombre<input id="nm" autocomplete="off" value="${esc(S.name)}"></label><label class="fld">Altura<input id="ht" autocomplete="off" value="${esc(S.height)}"></label>
  <label class="fld">Peso corporal (kg)<input id="bw" inputmode="decimal" value="${S.bw ? num(S.bw) : ''}" placeholder="Para calcular la dominada asistida"></label>
  <div class="btns"><button id="snd" aria-pressed="${S.sound}">Aviso sonoro del descanso: ${S.sound ? 'sí' : 'no'}</button><button id="try1">Probar: fin del descanso</button><button id="try2">Probar: toca el siguiente</button></div></div>
  <div class="pad" style="padding-top:32px"><details><summary>Mis pesos actuales</summary><div>${DAYS.map(d => { const r = exs(d.id).filter(id => src(id)); return r.length ? `<p><b>${d.name}</b></p><ul class="recs">${r.map(id => `<li><b>${EX[id].n}</b><span>${brief(id, src(id).sets)}</span></li>`).join('')}</ul>` : ''; }).join('') || '<p class="mut">Aún no hay pesos apuntados.</p>'}</div></details></div>
  <div class="pad" style="padding-top:32px" id="nube"></div>
  <div class="pad" style="padding-top:32px" id="rem"></div>
  <div class="pad" style="padding-top:32px" id="iaset"></div>
  <div class="pad" style="padding-top:32px"><h2>Copia de seguridad</h2><p class="mut" id="syncst" role="status">${esc(window.claude?.use ? Sync.status.text : Nube.code() ? 'Guardado en este dispositivo y sincronizado con tu perfil.' : 'Guardado solo en este dispositivo.')}</p><p class="mut">Para pasar tus datos a otra versión de la app, cópialos aquí y pégalos allí. Al recuperar, los entrenos se unen con los que ya tengas. La clave de la IA y el código de perfil no van en la copia.</p><div class="btns"><button id="copy">Copiar mis datos</button>${framed ? '' : '<button id="dl">Descargar archivo</button>'}</div>
  <label class="fld">Recuperar una copia<textarea id="imp" rows="3" placeholder="Pega aquí el texto de la copia"></textarea></label><div class="btns"><button id="load">Recuperar</button><button id="pickf">Elegir archivo</button><input type="file" id="file" accept=".json,application/json,text/plain" hidden></div></div>
  <div class="pad" style="padding-top:32px"><details><summary>Reglas generales</summary><div><ol class="rules">${RULES.map(r => `<li>${r}</li>`).join('')}</ol></div></details>
  <details><summary>Créditos de las fotos</summary><div><p class="cred">La foto de la barra en zigzag es de tu gimnasio. El resto son de Wikimedia Commons, recortadas y reducidas; las CC BY-SA mantienen su licencia. Los ejercicios sin foto llevan solo animación. Las animaciones son propias y orientativas.</p>${CRED.map(([n, f, a, l]) => `<p class="cred">${n}: <a href="${CM + f}" target="_blank" rel="noopener">foto</a> de ${a}, ${LIC[l] ? `<a href="https://creativecommons.org/licenses/${LIC[l]}" target="_blank" rel="noopener">${l}</a>` : l}</p>`).join('')}</div></details></div>`;
  drawNube(); drawRem(); drawIA();
  $('bw').onchange = ev => { const v = parse(ev.target.value); if (v) addBw(v); else { S.bw = null; save(); } toast('Guardado.'); };
  $('nm').onchange = ev => { S.name = ev.target.value.trim().slice(0, 40); save(); toast('Guardado.'); };
  $('ht').onchange = ev => { S.height = ev.target.value.trim().slice(0, 20); save(); toast('Guardado.'); };
  $('try1').onclick = () => { audio(); beep('rest'); }; $('try2').onclick = () => { audio(); beep('next'); };
  $('snd').onclick = () => { S.sound = !S.sound; save(); if (S.sound) { audio(); beep(); } ajustes(); };
  const data = () => JSON.stringify(S);
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(data()); toast('Copiado. Pégalo en una nota o en un mensaje para ti.'); } catch { $('imp').value = data(); $('imp').select(); toast('Selecciona y copia el texto del recuadro.'); } };
  if ($('dl')) $('dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data()], { type: 'application/json' })); a.download = `deepgym-${iso()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const load = t => { let o; try { o = JSON.parse(t); } catch {} if (!o || !Array.isArray(o.log)) return toast('Eso no parece una copia de esta app.'); const old = JSON.stringify(S), n = S.log.length, c = clean(o), now = Date.now(); for (const l of c.log) if (S.gone.includes(l.id)) l.m = now; S.gone = S.gone.filter(id => !c.log.some(l => l.id === id)); for (const l of c.log) delete S.gt[l.id];
    S = unir(S, c); save(); ajustes(); toast(`Copia recuperada. Entrenos: ${S.log.length} (${S.log.length - n} nuevos).`, 'Deshacer', () => { const now = S, b = clean(JSON.parse(old)); b.gone = [...new Set([...b.gone, ...now.log.filter(l => !b.log.some(x => x.id === l.id)).map(l => l.id)])]; for (const id of b.gone) b.gt[id] ||= Date.now(); for (const l of b.log) l.m = Date.now(); S = b; save(); route(); }); };
  $('load').onclick = () => load($('imp').value); $('pickf').onclick = () => $('file').click(); $('file').onchange = async ev => { const f = ev.target.files[0]; if (f) load(await f.text()); };
}

// ---------- Unir datos de dos sitios ----------
const newerLog = (a, b) => (b.m || 0) > (a.m || 0) ? b : a;
function unir(A, B) { // al conectar un dispositivo o recuperar una copia: no se pierde nada de ninguno de los dos
  const R = clean(JSON.parse(JSON.stringify(A))), now = Date.now(), win = p => (B.ats[p] || 0) > (A.ats[p] || 0) ? B : A, los = p => win(p) === A ? B : A;
  for (const p in PARTS) { const w = win(p), l = los(p); for (const k of PARTS[p]) R[k] = w[k]; R.ats[p] = Math.max(A.ats[p] || 0, B.ats[p] || 0);
    if (p === 'perfil') { R.name ||= l.name; R.height ||= l.height; R.bw ??= l.bw; } if (p === 'cre') R.cre = [...new Set([...A.cre, ...B.cre])].sort(); if (p === 'aj') R.step = { ...l.step, ...w.step }; if (p === 'base') R.base = { ...l.base, ...w.base };
    if (p === 'pesos') R.bws = [...new Map([...l.bws, ...w.bws].map(x => [x.d, x])).values()].sort((a, b) => a.d.localeCompare(b.d)); if (p === 'cur') R.cur ||= l.cur; }
  const gt = { ...A.gt, ...B.gt }, gone = new Set([...A.gone, ...B.gone]), all = new Map(A.log.map(l => [l.id, l])); for (const l of B.log) all.set(l.id, all.has(l.id) ? newerLog(all.get(l.id), l) : l);
  R.log = [...all.values()].filter(l => !gone.has(l.id) || (l.m || 0) > (gt[l.id] || 1)); for (const l of R.log) { gone.delete(l.id); delete gt[l.id]; }
  R.gone = [...gone]; R.gt = gt; const cAt = (win('cur').cur ? win('cur') : los('cur')).ats.cur || 0; if (R.cur && R.log.some(l => l.id === R.cur.id && (l.m || 0) >= cAt)) R.cur = null; // ese entreno ya se terminó en el otro
  for (const p in PARTS) if (JSON.stringify(pick1(R, p)) !== JSON.stringify(pick1(win(p), p))) R.ats[p] = now; R.at = now; return R;
}

// ---------- Perfil sincronizado ----------
const typing = () => document.activeElement?.matches('input,textarea,select');
const iaItem = () => { const c = IA.get(); return { id: 'p:ia', at: c.at, json: JSON.stringify({ prov: c.prov, key: c.key }) }; };
function iaLlega(items) { // la clave va aparte de S para que nunca acabe en la copia de seguridad
  const x = items.find(x => x.id === 'p:ia'); if (!x || !(x.at > IA.get().at)) return; let v; try { v = JSON.parse(x.json); } catch { return; }
  if (typeof v?.key !== 'string' || !IA.set(IA.provOk(v.prov), v.key, x.at)) return;
  if (!typing()) { if (location.hash === '#ajustes') drawIA(); else if (location.hash === '#asistente') asistente(); }
}
const nubeItems = () => [iaItem(), ...Object.keys(PARTS).map(p => ({ id: 'p:' + p, at: S.ats[p] || 0, json: JSON.stringify(pick1(S, p)) })), ...S.log.map(l => ({ id: 'e:' + l.id, at: l.m || 1, json: JSON.stringify(l) })), ...S.gone.map(id => ({ id: 'e:' + id, at: S.gt[id] || 1, json: 'null' }))].filter(x => x.at > 0);
function nubeRead(items) { // lo que hay en el servidor, como si fuera otra copia de la app
  const o = { v: 3, ats: {}, log: [], gone: [], gt: {} }; for (const x of items) { let v; try { v = JSON.parse(x.json); } catch { continue; } const [k, id] = [x.id[0], x.id.slice(2)];
    if (k === 'p' && PARTS[id] && v) { for (const f of PARTS[id]) o[f] = v[f]; o.ats[id] = x.at; } else if (k === 'e' && v) o.log.push({ ...v, m: x.at }); else if (k === 'e') { o.gone.push(+id); o.gt[id] = x.at; } } return clean(o); }
function nubeApply(items) { // cambios sueltos que llegan de otro dispositivo: gana lo más reciente
  iaLlega(items); const B = nubeRead(items); let ch = false;
  for (const x of items) if (x.id[0] === 'p' && PARTS[x.id.slice(2)] && x.at > (S.ats[x.id.slice(2)] || 0)) { const p = x.id.slice(2); for (const k of PARTS[p]) S[k] = B[k]; S.ats[p] = x.at; ch = true; }
  for (const l of B.log) { const a = S.log.find(y => y.id === l.id), g = S.gone.includes(l.id); if (a ? l.m > (a.m || 1) : !g || l.m > (S.gt[l.id] || 1)) { S.log = S.log.filter(y => y.id !== l.id).concat(l); S.gone = S.gone.filter(y => y !== l.id); delete S.gt[l.id]; ch = true; } }
  for (const id of B.gone) { const a = S.log.find(y => y.id === id); if (a && (a.m || 1) > B.gt[id]) continue; if (a) { S.log = S.log.filter(y => y !== a); ch = true; } if (!S.gone.includes(id)) { S.gone.push(id); S.gt[id] = B.gt[id]; } }
  if (ch) { save(false); if (!typing()) { const y = scrollY; route(); scrollTo(0, y); } }
}
Nube.init({ items: nubeItems, apply: nubeApply, first: items => { iaLlega(items); S = unir(S, nubeRead(items)); save(false); if (!typing()) route(); }, changed: () => { if ($('nubest')) $('nubest').textContent = Nube.status(); } });
function drawNube(msg) {
  if (framed) { $('nube').innerHTML = '<h2>Perfil sincronizado</h2><p class="mut">Dentro de Claude tus datos ya van con tu cuenta. El perfil es para la app instalada desde GitHub.</p>'; return; }
  const c = Nube.code(); $('nube').innerHTML = `<h2>Perfil sincronizado</h2><p id="nubest" class="note" role="status">${esc(msg || Nube.status())}</p>` + (c ? `
  <details><summary>Conectar otro dispositivo</summary><div><p class="mut">Pega este código en Ajustes de la app del otro dispositivo. Quien lo tenga puede ver y cambiar tus datos: guárdalo solo tú.</p><p class="code" id="ncode">${esc(c)}</p><div class="btns"><button id="ncopy">Copiar código</button></div></div></details>
  <div class="btns"><button id="nnow">Sincronizar ahora</button><button id="noff" class="bad">Desconectar este dispositivo</button></div>` : `
  <p class="mut" style="margin-top:12px">En el primer dispositivo pega la dirección de tu servidor. En los demás, el código de perfil que te da el primero.</p>
  <label class="fld">Dirección del servidor o código de perfil<input id="nin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://mi-rutina.tu-nombre.workers.dev"></label><div class="btns"><button id="ngo" class="yes">Conectar</button></div>`);
  if ($('ngo')) $('ngo').onclick = async () => { const v = $('nin').value; $('ngo').disabled = true; $('nubest').textContent = 'Conectando…'; try { await Nube.connect(v); if (location.hash === '#ajustes') { drawNube(); drawRem(); } toast('Perfil conectado.'); } catch (x) { $('ngo').disabled = false; $('nubest').textContent = x.message; } };
  if ($('ncopy')) $('ncopy').onclick = async () => { try { await navigator.clipboard.writeText(c); toast('Código copiado.'); } catch { toast('Mantén pulsado el código para copiarlo.'); } };
  if ($('nnow')) $('nnow').onclick = () => Nube.sync();
  if ($('noff')) $('noff').onclick = async () => { const back = Nube.off(); drawNube(); drawRem(); toast('Desconectado. Tus datos siguen aquí.', 'Deshacer', () => { back(); if ($('nube')) { drawNube(); drawRem(); } }); };
}

// ---------- Avisos ----------
// La app no puede despertarse sola: los manda tu servidor, que ya conoce tus horas porque van en el perfil.
const canPush = () => !framed && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, AV = KEY + '.avisos';
const avOn = () => { try { return localStorage.getItem(AV) === '1'; } catch { return false; } }, avSet = v => { try { v ? localStorage.setItem(AV, '1') : localStorage.removeItem(AV); } catch {} };
async function subscribe() { const reg = await navigator.serviceWorker.ready, k = await Nube.key(), raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); let s = await reg.pushManager.getSubscription();
  if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(raw)) { await s.unsubscribe(); s = null; } s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  await Nube.call('/alta', { sub: s.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); return s; }
function remState(msg) { $('remst').textContent = msg || (!Nube.code() ? 'Conecta antes tu perfil, aquí arriba: los avisos los manda tu servidor.' : avOn() ? Notification.permission !== 'granted' ? 'Este dispositivo tiene bloqueados los avisos de la app. Permítelos en sus ajustes.' : 'Avisos activados en este dispositivo.' : 'Avisos sin activar en este dispositivo.'); }
function drawRem() {
  const R = S.rem, line = (k, n, o) => `<div class="rl"><label><input type="checkbox" id="ro-${k}" data-on="${k}" ${o.on ? 'checked' : ''}>${n}</label><input type="time" id="rt-${k}" data-t="${k}" value="${o.t}" aria-label="Hora: ${n}"></div>`, at = k => k === 'cre' ? S.rem.cre : S.rem.days[k];
  $('rem').innerHTML = `<h2>Avisos</h2>${line('cre', 'Creatina, cada día', R.cre)}${DAYS.map(d => line(d.id, `Entreno del ${d.name.toLowerCase()}`, R.days[d.id])).join('')}` + (canPush() ? `
  <p id="remst" class="note" role="status"></p>${Nube.code() ? `<div class="btns">${avOn() ? '<button id="rtest">Enviar aviso de prueba</button><button id="rwait">Prueba: avisar en 2 minutos</button><button id="roff">Desactivar</button>' : '<button id="ron" class="yes">Activar avisos aquí</button>'}</div>` : ''}` : `<p class="note">${framed ? 'Dentro de Claude la app no puede mandar avisos: pon estas horas como alarmas en el móvil.' : 'Los avisos solo funcionan con la app instalada. En iPhone, ábrela desde su icono, no desde Safari.'}</p>`);
  $('rem').querySelectorAll('[data-on]').forEach(x => x.onchange = () => { at(x.dataset.on).on = x.checked; save(); });
  $('rem').querySelectorAll('[data-t]').forEach(x => x.onchange = () => { if (x.value) { at(x.dataset.t).t = x.value.slice(0, 5); save(); } else x.value = at(x.dataset.t).t; });
  if (!canPush()) return; remState();
  if ($('ron')) $('ron').onclick = async () => { const ask = Notification.requestPermission(); // el permiso se pide lo primero: iPhone lo exige
    if (await ask !== 'granted') return remState('Has bloqueado los avisos. Permítelos en los ajustes del dispositivo y vuelve a intentarlo.');
    remState('Activando…'); try { await subscribe(); avSet(true); await Nube.sync(true); drawRem(); toast('Avisos activados.'); } catch (x) { remState(x.message || 'No se han podido activar.'); } };
  if ($('rtest')) $('rtest').onclick = async () => { remState('Enviando…'); try { const s = await subscribe(); await Nube.call('/prueba', { e: s.endpoint }); remState('Enviado. Debería llegarte en unos segundos.'); } catch (x) { remState(x.message); } };
  if ($('rwait')) $('rwait').onclick = async () => { try { const s = await subscribe(); remState('Esperando 2 minutos. Cambia ahora a otra app o bloquea el móvil, sin cerrar esta.'); await Nube.call('/espera', { e: s.endpoint, s: 120 }, undefined, 150000); remState('El servidor ha enviado el aviso.'); } catch (x) { remState(x.message); } };
  if ($('roff')) $('roff').onclick = async () => { try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await Nube.call('/baja', { e: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch {} avSet(false); drawRem(); };
}

// ---------- Asistente ----------
const PROV = { openrouter: 'OpenRouter (gratis)', gemini: 'Gemini', deepseek: 'DeepSeek' };
function drawIA() {
  if (framed) { $('iaset').innerHTML = '<h2>Asistente con IA</h2><p class="mut">Solo funciona en la app instalada desde GitHub: dentro de Claude no se puede conectar con otras IA.</p>'; return; }
  const c = IA.get(); $('iaset').innerHTML = `<h2>Asistente con IA</h2><p class="note" id="iast" role="status">${c.key ? `Clave de ${PROV[c.prov]} guardada en este dispositivo.` : 'Sin clave. La app funciona igual sin ella.'}</p>
  <label class="fld">IA que usas<select id="iap">${Object.entries(PROV).map(([k, n]) => `<option value="${k}" ${k === c.prov ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="fld">Clave<input id="iak" type="password" autocomplete="off" placeholder="${c.key ? 'Pega otra para cambiarla' : 'Pégala aquí'}"></label><div class="btns"><button id="ias" class="yes">Guardar clave</button>${c.key ? '<button id="iax" class="bad">Borrar clave</button>' : ''}</div>
  ${c.key && c.prov === 'deepseek' ? gastoHTML() : ''}
  <p class="mut sm" style="margin-top:12px">Con el perfil conectado se guarda también en tu servidor y llega a tus otros dispositivos; no va en la copia de seguridad. La IA recibe tu rutina, tus últimos entrenos y lo que escribas, no tu nombre ni tu peso corporal.</p>`;
  $('ias').onclick = () => { const k = $('iak').value.trim(); if (k.length < 15 || /\s/.test(k)) { $('iast').textContent = 'Eso no parece una clave. Cópiala entera, sin espacios.'; return; } const ok = IA.set($('iap').value, k); Nube.later(); drawIA(); toast(ok ? 'Clave guardada.' : 'Este navegador no deja guardar la clave.'); };
  pintaSaldo();
  if ($('iax')) $('iax').onclick = () => { IA.set(IA.get().prov, ''); Nube.later(); drawIA(); toast(Nube.code() ? 'Clave borrada en tus dispositivos.' : 'Clave borrada de este dispositivo.'); };
}
const usd = n => n > 0 && n < .01 ? 'menos de 0,01 $' : `${n.toFixed(2).replace('.', ',')} $`;
function gastoHTML() { const g = IA.gasto(); return `<p style="margin-top:14px"><b>Saldo que te queda:</b> <span id="saldo">consultando…</span></p><p><b>Gasto de este mes:</b> ${usd(g.usd)} aprox. (${g.n} ${g.n === 1 ? 'consulta' : 'consultas'})</p><p class="mut sm">El gasto cuenta solo lo de DeepGYM en este dispositivo. El saldo es el de toda tu cuenta.</p>`; }
async function pintaSaldo() { if (!$('saldo')) return; const s = await IA.saldo(), el = $('saldo'); if (el) el.innerHTML = s ? (s.moneda === 'USD' ? usd(s.total) : `${num(s.total)} ${esc(s.moneda)}`) : 'no lo puedo leer desde aquí; <a href="https://platform.deepseek.com/usage" target="_blank" rel="noopener">míralo en DeepSeek</a>'; }
let chat = [], busyIA = false;
let visto = null; // el ejercicio desde el que se abrió el asistente
addEventListener('hashchange', e => { const o = new URL(e.oldURL).hash; if (location.hash !== '#asistente') visto = null; else if (o.startsWith('#ex-') && EX[o.slice(4)]) { visto = o.slice(4); if (!S.cur) pick = dayOf(visto).id; } });
function iaContext() { // lo que ve la IA. Nunca el nombre, la altura ni el peso corporal
  const d = hoyDia(), L = S.cur ? ids(S.cur) : exs(d.id), all = id => `${id} = ${EX[id].n}`;
  return `Eres el asistente de una app de gimnasio personal. Hablas español de España, muy sencillo y breve (máximo 120 palabras), sin tecnicismos ni markdown.
Objetivo del usuario: estética y algo de fuerza. Prioridad: pecho, espalda, abdomen, brazos y hombro. Lleva pocos meses entrenando.
REGLAS
- Los pesos y repeticiones los calcula la app: no inventes otros. Puedes explicar los que hay.
- No eres médico ni diagnosticas. Si cuenta una molestia, propone quitar o cambiar lo que duela. Si el dolor es fuerte, repentino, no se va o hay hormigueo o pérdida de fuerza, dile que pare y que lo vea un médico o fisioterapeuta, y no propongas entrenar esa zona. Si dice dolor en el pecho, mareo o falta de aire, dile que pare y llame al 112.
- No cambias nada tú: propones, y él pulsa Aplicar o No. No digas que ya está hecho.
- Solo puedes proponer lo de la lista PROPUESTAS, con ids que aparezcan abajo. Si basta con contestar, deja propuestas vacío.
Responde SOLO con JSON: {"texto": "...", "propuestas": [{"tipo": "...", "ejercicio": "id", "por": "id"}]}
PROPUESTAS
- cambiar: hacer solo hoy el ejercicio "por" en lugar de "ejercicio". Solo parejas de ALTERNATIVAS.
- quitar: no hacer hoy "ejercicio". - menos_series: una serie menos hoy en "ejercicio".
- dia_flojo: una serie menos en todo hoy, mismo peso; no cuenta para los próximos pesos.
- subir_nivel: cambiar para siempre "ejercicio" por su versión más difícil. Solo los de SIGUIENTE NIVEL.
- descarga: 7 días con la mitad de series. Solo si lleva unas 2 semanas muy cansado o bajando.
- no_recuperar: esta semana no recuperar el día perdido.
HOY: ${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}. Entreno que se está mirando: ${d.name}, ${d.focus}.${S.cur ? ` Abierto${S.cur.flo ? ', marcado como día flojo' : ''}.` : ' Sin empezar.'}${desOn(iso()) ? ' Está en semana de descarga.' : ''}${has(visto) ? ` Ha abierto el asistente desde ${all(visto)}: si no nombra otro ejercicio, se refiere a ese.` : ''}
RECUPERACIÓN (la hace la app sola, sin propuestas)
- Martes (pecho), miércoles (espalda) y jueves (pierna) son lo principal. Lo que falte se reorganiza entre jueves y domingo sin ir 5 días seguidos. La semana siguiente, rutina normal.\n- Un entreno ya hecho esa semana no se vuelve a pedir.
- Si dice que falta o pregunta qué pasará, contesta con los días concretos de abajo. No tiene que tocar nada: basta con no guardar entreno ese día.
${semana()}
EJERCICIOS (id = nombre | plan | hoy | hechas | descanso)
${L.map(id => `${all(id)} | ${scheme(id)} | ${rows(id).every(s => EX[id].t == null || s.w != null) ? brief(id, rows(id)) : 'primera vez, elige él'} | ${count(S.cur, id)} de ${plan(id).length} | ${EX[id].r} s${advise(id) ? ` | motivo: ${advise(id).t}. ${advise(id).why}` : ''}`).join('\n')}
ALTERNATIVAS
${L.map(id => altsOf(id).length ? `${id} -> ${altsOf(id).map(all).join(', ')}` : '').filter(Boolean).join('\n')}
SIGUIENTE NIVEL
${L.filter(id => CHAIN[id]).map(id => `${id} -> ${EX[CHAIN[id]].n}`).join('\n') || 'ninguno'}
ÚLTIMOS ENTRENOS
${sorted().slice(0, 6).map(l => `${l.date} ${DAYS.find(x => x.id === l.day).name}${l.flo ? ' (flojo)' : l.des ? ' (descarga)' : ''}${l.min ? `, ${l.min} min` : ''}: ${idsOf(l).map(id => `${EX[id].n} ${brief(id, l.ex[id])}`).join('; ')}`).join('\n') || 'ninguno'}`;
}
// Lo que queda de esta semana, según se entrene hoy o no (para que la IA lo pueda explicar)
function semana() {
  const t = iso(), q = (D, h) => { const p = diaPlan(D, h, S.log, S.skip), d = DAYS.find(x => x.id === p.id); return d ? `${d.focus}${p.rec ? ' (reorganizado)' : ''}` : 'descanso'; };
  const resto = h => { const r = []; for (let i = 1; i < 7 && plus(i) < monday(-1); i++) { r.push(`${fmtD(plus(i))}: ${q(plus(i), h)}`); } return r.join(' | ') || 'no quedan días'; };
  if (S.log.some(l => l.date === t)) return `Hoy ya ha entrenado. Resto de la semana: ${resto(t)}`;
  return `Hoy toca: ${q(t, t)}. Si hoy NO entrena, el resto de la semana queda: ${resto(plus(1))}${S.log.length ? '' : ' (sin ningún entreno guardado todavía no hay recuperación)'}`;
}
const DO = { // qué puede proponer la IA: [¿es válido?, texto, qué hace]. Lo que no esté aquí se ignora
  cambiar: [p => has(p.ejercicio) && altsOf(p.ejercicio).includes(p.por), p => `Cambiar ${EX[p.ejercicio].n} por ${EX[p.por].n}, solo hoy`, p => setSub(p.ejercicio, p.por)],
  quitar: [p => has(p.ejercicio) && !count(S.cur, p.ejercicio) && lista().length > 1, p => `Quitar ${EX[p.ejercicio].n}, solo hoy`, p => { start(hoyDia().id); S.cur.omit.push(p.ejercicio); }],
  menos_series: [p => has(p.ejercicio) && plan(p.ejercicio).length > 1 && !S.cur?.menos[p.ejercicio], p => `Una serie menos en ${EX[p.ejercicio].n}, solo hoy`, p => { start(hoyDia().id); S.cur.menos[p.ejercicio] = true; trim(); }],
  dia_flojo: [() => !S.cur?.flo && !desOn(iso()), () => 'Día flojo: mismo peso y una serie menos en todo', () => setFlo(true)],
  descarga: [() => !desOn(iso()), () => 'Semana de descarga: 7 días con la mitad de series', setDes],
  subir_nivel: [p => has(p.ejercicio) && !!CHAIN[p.ejercicio] && !Object.values(S.cur?.sub || {}).includes(p.ejercicio), p => `Pasar a ${EX[CHAIN[p.ejercicio]].n}, a partir de ahora`, p => setLv(p.ejercicio, CHAIN[p.ejercicio])],
  no_recuperar: [() => S.skip !== monday() && !!nextDay()[2], () => 'No recuperar el día perdido esta semana', () => S.skip = monday()] };
const lista = () => S.cur ? ids(S.cur) : exs(hoyDia().id), has = id => typeof id === 'string' && !!EX[id] && lista().includes(id), valid = p => p && Object.hasOwn(DO, p.tipo) && !(S.cur && editing()) && DO[p.tipo][0](p);
const Voz = window.SpeechRecognition || window.webkitSpeechRecognition;
let voz = null;
const vozFuera = () => { const v = voz; voz = null; try { v?.r.abort(); } catch (e) {} };
addEventListener('hashchange', vozFuera);
document.addEventListener('visibilitychange', () => { if (document.hidden && voz) { vozFuera(); if (location.hash === '#asistente') asistente(); } });
function escuchar() {
  if (voz) return voz.r.stop();
  if (busyIA) return;
  const r = new Voz(), v = { r, base: $('askt').value.trim(), oido: '', texto: '', err: '' };
  v.texto = v.base; r.lang = 'es-ES'; r.interimResults = true; r.continuous = false;
  r.onresult = e => { if (voz !== v) return; v.oido = [...e.results].map(x => x[0].transcript).join('').trim(); v.texto = [v.base, v.oido].filter(Boolean).join(' ').slice(0, 600); if ($('askt')) $('askt').value = v.texto; };
  r.onerror = e => { v.err = e.error; };
  r.onend = () => { if (voz !== v) return; voz = null; if (location.hash !== '#asistente') return; asistente(); if (!$('askt')) return; $('askt').value = v.texto;
    if (v.err === 'not-allowed') return toast('Falta el permiso del micrófono. Actívalo en el navegador.');
    if (v.err === 'network') return toast('La voz necesita internet.');
    if (v.err && v.err !== 'no-speech' && v.err !== 'aborted') return toast('Aquí no funciona el botón. Usa el micrófono del teclado.');
    if (!v.oido) return toast('No te he oído. Prueba otra vez.');
    if (!v.err) $('askf').requestSubmit(); };
  voz = v;
  try { r.start(); } catch (e) { voz = null; return toast('No se ha podido abrir el micrófono.'); }
  asistente();
}
function asistente() {
  const k = IA.get().key; view.innerHTML = `<div class="pad"><a href="#hoy" style="text-decoration:none;font-weight:600;min-height:44px;display:inline-flex;align-items:center">‹ Volver</a><h1>Asistente</h1>
  ${framed ? '<p class="note">El asistente solo funciona en la app instalada desde GitHub. Aquí tienes sin IA «Hoy estoy flojo», en Hoy, y «Máquina ocupada», en cada ejercicio.</p>' : !k ? '<p class="note">Falta la clave de la IA. <a href="#ajustes">Pégala en Ajustes</a>. Mientras, tienes sin IA «Máquina ocupada», en cada ejercicio.</p>' : `
  <p class="mut" style="margin-top:6px">Sobre tu entreno: ${hoyDia().name}.${has(visto) ? ` Ejercicio: ${EX[visto].n}.` : ''} No cambia nada sin tu permiso.</p><div class="chat" id="chat" aria-live="polite"></div>
  ${chat.length ? '' : `<div class="tools">${['Tengo molestias', 'Hoy estoy flojo', 'Hay una máquina ocupada', 'Tengo poco tiempo'].map(t => `<button data-q="${t}">${t}</button>`).join('')}</div>`}
  <form class="ask" id="askf"><textarea id="askt" rows="2" maxlength="600" aria-label="Tu pregunta" placeholder="Cuéntale qué te pasa hoy"></textarea><button id="askb">${busyIA ? '…' : 'Enviar'}</button></form>${Voz ? `<button type="button" id="askv" class="hablar${voz ? ' on' : ''}" aria-pressed="${!!voz}">${voz ? 'Escuchando… toca para terminar' : '🎤 Hablar'}</button>` : ''}<p class="mut sm" style="margin-top:10px">Puede equivocarse y no es un médico. Si algo duele, para.${Voz ? ' Al hablar, tu navegador puede enviar el audio a Google o Apple para pasarlo a texto.' : ''}</p>`}</div>`;
  if (!$('chat')) return; if (voz) $('askt').value = voz.texto; if ($('askv')) $('askv').onclick = escuchar; $('chat').innerHTML = chat.map((m, i) => `<div class="msg ${m.yo ? 'yo' : m.er ? 'er' : ''}">${esc(m.t)}</div>${(m.p || []).map((p, n) => `<div class="card"><b>${esc(p.txt)}</b><div class="btns">${p.st === 'si' ? `<span class="mut">Aplicado.</span>${p.undo ? `<button data-un="${i}.${n}">Deshacer</button>` : ''}` : p.st === 'no' ? '<span class="mut">Descartado.</span>' : `<button class="yes" data-ap="${i}.${n}">Aplicar</button><button data-no="${i}.${n}">No</button>`}</div></div>`).join('')}`).join('') + (busyIA ? '<div class="msg mut">Pensando…</div>' : '');
  const at = s => { const [i, n] = s.split('.'); return chat[i].p[n]; };
  $('chat').querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { const p = at(b.dataset.ap); if (!valid(p)) { p.st = 'no'; asistente(); return toast('Eso ya no se puede aplicar: el entreno ha cambiado.'); } for (const m of chat) for (const q of m.p || []) q.undo = null; p.undo = keep(); DO[p.tipo][2](p); p.st = 'si'; save(); asistente(); });
  $('chat').querySelectorAll('[data-no]').forEach(b => b.onclick = () => { at(b.dataset.no).st = 'no'; asistente(); });
  $('chat').querySelectorAll('[data-un]').forEach(b => b.onclick = () => { const p = at(b.dataset.un); p.st = ''; const k = p.undo; p.undo = null; undo(k); });
  view.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { $('askt').value = b.dataset.q + (b.dataset.q === 'Hoy estoy flojo' ? '.' : ': '); $('askt').focus(); });
  $('askf').onsubmit = async ev => { ev.preventDefault(); if (voz) return voz.r.stop(); const t = $('askt').value.trim(); if (!t || busyIA) return; chat.push({ yo: 1, t }); busyIA = true; asistente(); scrollTo(0, document.body.scrollHeight);
    try { const ms = chat.filter(m => !m.er).slice(-8), a = await IA.ask(iaContext(), ms); chat.push({ t: a.texto, p: a.propuestas.filter(valid).slice(0, 4).map(p => ({ tipo: p.tipo, ejercicio: p.ejercicio, por: p.por, txt: DO[p.tipo][1](p), st: '' })) }); }
    catch (x) { chat.push({ er: 1, t: x.mine ? x.message : 'Algo ha fallado. Prueba otra vez.' }); }
    busyIA = false; if (location.hash === '#asistente') { const v = $('askt')?.value; asistente(); if (v) $('askt').value = v; $('chat')?.lastElementChild?.scrollIntoView({ block: 'nearest' }); } };
}

// ---------- Temporizador ----------
let T = null, ac = null, wake = null;
const audio = () => { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch {} };
function beep(kind) { if (!ac) return; const notes = [[0, 659, .35], [.18, 988, .7], ...(kind === 'next' ? [[.42, 1319, .8]] : [])]; // dos notas suaves que suben; una más si toca otro ejercicio
  const veces = kind === 'next' ? 3 : 2; // tres pitidos agudos y fuertes, repetidos; una vez más si toca otro ejercicio
  for (let v = 0; v < veces; v++) for (const [i, f] of [1568, 1568, 2093].entries()) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + .05 + v * .75 + i * .16, len = i === 2 ? .3 : .11; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.001, n); g.gain.exponentialRampToValueAtTime(.85, n + .008); g.gain.setValueAtTime(.85, n + len - .02); g.gain.exponentialRampToValueAtTime(.001, n + len); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + len + .02); } }
addEventListener('pointerdown', () => { if (S.sound) audio(); }); // el navegador solo deja sonar tras un toque
function startT(s, next) { T = { end: Date.now() + s * 1e3, total: s, next }; try { localStorage.setItem(KEY + '.t', JSON.stringify(T)); } catch {} navigator.wakeLock?.request('screen').then(w => T ? wake = w : w.release()).catch(() => {}); avisoServidor(); showT(); }
function stopT() { if (document.visibilityState === 'visible') cancelaAviso(); T = null; $('timer').hidden = true; try { localStorage.removeItem(KEY + '.t'); } catch {} wake?.release().catch(() => {}); wake = null; }
function showT() { if (!T) return; const ms = T.end - Date.now(); if (ms <= 0) { const late = ms < -4000; const nx = EX[T.next] ? T.next : null; stopT(); if (!late) { if (S.sound) beep(nx ? 'next' : 'rest'); try { navigator.vibrate?.(nx ? [150, 80, 150, 80, 400] : [200, 100, 200]); } catch {} } return nx ? toast(`Toca el siguiente: ${EX[nx].n}`, 'Ir', () => location.hash = 'ex-' + nx) : toast('Descanso terminado.'); } $('timer').hidden = false; $('tleft').textContent = mmss(Math.ceil(ms / 1e3)); $('tbar').style.transform = `scaleX(${Math.min(1, ms / 1e3 / T.total)})`; }
setInterval(showT, 200); document.addEventListener('visibilitychange', showT);
const add = s => { if (T) { T.end += s * 1e3; T.total = Math.max(T.total, (T.end - Date.now()) / 1e3); try { localStorage.setItem(KEY + '.t', JSON.stringify(T)); } catch {} avisoServidor(); showT(); } };
$('tless').onclick = () => add(-15); $('tmore').onclick = () => add(15); $('tskip').onclick = stopT;
try { const t = JSON.parse(localStorage.getItem(KEY + '.t')); if (t?.end > Date.now()) T = t; } catch {}

// ---------- Aviso de descanso desde tu servidor (respaldo por si el móvil duerme la app) ----------
let turno = null;
const suscrito = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.endpoint;
async function avisoServidor() {
  if (!canPush() || !Nube.code() || !avOn() || !T) return; const n = turno = String(Date.now()), s = (T.end - Date.now()) / 1e3 + 1.5;
  try { const e = await suscrito(); if (e && n === turno) await Nube.call('/espera', { e, n, s }, undefined, (s + 20) * 1000); } catch {}
}
async function cancelaAviso() { const n = turno; turno = null; if (!n) return; try { const e = await suscrito(); if (e) await Nube.call('/cancela', { e, n }); } catch {} }

// ---------- Repaso de la IA al terminar un entreno ----------
// Ajusta sola pesos y repeticiones (con límites y deshacer). Ejercicios, series y reglas: solo pregunta.
let repasando = 0;
const proximo = id => { const wd = DAYS.find(d => d.id === id[0]).wd; for (let i = 1; i < 9; i++) if (wdDe(plus(i)) === wd) return plus(i); };
const pasos = (id, w) => escalera(id) ? [mover(id, w, -1), w, mover(id, w, 1)] : [Math.max(0, +(w - step(id)).toFixed(2)), w, +(w + step(id)).toFixed(2)];
async function repasar(logId) {
  const l = S.log.find(x => x.id === logId); if (!l || framed || repasando || l.flo || l.des) return;
  if (!IA.get().key) { S.rev = { log: logId, estado: 'sinclave' }; save(); return pintaRepaso(logId); }
  repasando = logId; pintaRepaso(logId);
  const ids = [...new Set(idsOf(l).flatMap(GR))].filter(id => !EX[id].old && !EX[id].up), props = {};
  for (const id of ids) { delete S.aj[id]; const c = adviseOn(id, proximo(id)); if (c) props[id] = c; }
  const system = `Repasas un entreno de gimnasio ya terminado, en español de España, muy sencillo y sin markdown. Objetivo: estética y algo de fuerza.
La app ya calculó la PROPUESTA de la próxima vez de cada ejercicio con reglas fijas. Busca solo cosas raras: un salto demasiado ambicioso o demasiado flojo para lo que hizo.
Puedes corregir pesos y repeticiones SOLO con los PESOS permitidos y dentro del RANGO, con el mismo número de series. Si la propuesta está bien, no la toques.
No cambias ejercicios, series ni reglas: si crees que conviene, escríbelo en "preguntas".
Responde SOLO con JSON: {"texto": "resumen de máximo 60 palabras", "propuestas": [{"tipo": "ajustar", "ejercicio": "id", "series": [{"w": 20, "r": 9}], "motivo": "frase corta"}, {"tipo": "preguntar", "ejercicio": "id", "texto": "pregunta corta"}, {"tipo": "subir_nivel", "ejercicio": "id"}]}`;
  const msg = `HECHO HOY (kg x repeticiones; en dominada asistida el peso es la ayuda):
${idsOf(l).map(id => `${id} ${EX[id].n}: ${l.ex[id].map(s => `${s.w ?? '-'}x${s.r}`).join(', ')}${l.more[id] ? ' (podía hacer más)' : ''}`).join('\n')}
PROPUESTA PARA LA PRÓXIMA VEZ
${Object.entries(props).map(([id, c]) => `${id} ${EX[id].n}: ${c.sets.map(s => `${s.w ?? '-'}x${s.r}`).join(', ')} | RANGO ${plan(id).map(range).join(' / ')} | PESOS ${[...new Set(c.sets.flatMap(s => s.w == null ? [] : pasos(id, s.w)))].sort((a, b) => a - b).join(', ') || 'sin peso'}`).join('\n')}
SIGUIENTE NIVEL POSIBLE: ${ids.filter(id => CHAIN[id]).join(', ') || 'ninguno'}`;
  try {
    const a = await IA.ask(system, [{ yo: 1, t: msg }]), cambios = [], preguntas = [];
    for (const p of a.propuestas) {
      const id = p?.ejercicio; if (typeof id !== 'string' || !Object.hasOwn(EX, id) || !ids.includes(id)) continue;
      if (p.tipo === 'ajustar') { const c = props[id], R = plan(id); if (!c || !Array.isArray(p.series) || p.series.length !== c.sets.length) continue;
        const sets = p.series.map((s, i) => ({ w: c.sets[i].w == null ? null : +s?.w, r: Math.round(+s?.r) }));
        if (!sets.every((s, i) => s.r >= R[i][0] && s.r <= R[i][1] && (s.w == null || pasos(id, c.sets[i].w).includes(s.w)))) continue;
        if (sets.every((s, i) => s.w === c.sets[i].w && s.r === c.sets[i].r)) continue;
        S.aj[id] = { de: src(id)?.log, why: String(p.motivo || '').slice(0, 200), sets }; cambios.push(id); }
      else if (p.tipo === 'subir_nivel' && CHAIN[id]) preguntas.push({ tipo: 'subir_nivel', ejercicio: id, txt: `¿Pasar a ${EX[CHAIN[id]].n.toLowerCase()}?`, st: '' });
      else if (p.tipo === 'preguntar' && p.texto) preguntas.push({ tipo: 'preguntar', ejercicio: id, txt: `${EX[id].n}: ${p.texto}`, st: '' });
    }
    S.rev = { log: logId, estado: 'ok', texto: a.texto, cambios, preguntas };
  } catch (x) { S.rev = { log: logId, estado: 'fallo', texto: x.mine ? x.message : 'No se ha podido repasar.' }; }
  repasando = 0; save(); if (location.hash === '#resumen') resumen();
}
function pintaRepaso(logId) {
  const box = $('rev'); if (!box || location.hash !== '#resumen' || (endId || sorted()[0]?.id) !== logId) return;
  const v = S.rev?.log === logId ? S.rev : null;
  if (repasando === logId) { box.innerHTML = '<h2>Repaso de la IA</h2><p class="mut">Repasando tu entreno…</p>'; return; }
  if (!v) { box.innerHTML = ''; return; }
  if (v.estado !== 'ok') { box.innerHTML = `<h2>Repaso de la IA</h2><p class="note">${v.estado === 'sinclave' ? 'Falta la clave: <a href="#ajustes">ponla en Ajustes</a>.' : esc(v.texto)}</p><div class="btns"><button id="rev-otra">Reintentar</button></div>`; $('rev-otra').onclick = () => repasar(logId); return; }
  box.innerHTML = `<h2>Repaso de la IA</h2><p>${esc(v.texto)}</p>${v.cambios.filter(id => S.aj[id]).map(id => `<div class="card"><b>${EX[id].n}: ${brief(id, S.aj[id].sets)}</b><p>${esc(S.aj[id].why)}</p><div class="btns"><button data-quita="${id}">Deshacer</button></div></div>`).join('')}${v.preguntas.map((p, i) => `<div class="card"><b>${esc(p.txt)}</b>${p.tipo === 'subir_nivel' ? `<div class="btns">${p.st ? `<span class="mut">${p.st === 'si' ? 'Aplicado.' : 'Descartado.'}</span>` : `<button class="yes" data-si="${i}">Sí</button><button data-nop="${i}">No</button>`}</div>` : '<p class="mut sm">No se cambia nada. Si te interesa, lo hablamos.</p>'}</div>`).join('')}`;
  box.querySelectorAll('[data-quita]').forEach(b => b.onclick = () => { delete S.aj[b.dataset.quita]; save(); resumen(); });
  box.querySelectorAll('[data-si]').forEach(b => b.onclick = () => { const p = v.preguntas[b.dataset.si]; p.st = 'si'; setLv(p.ejercicio, CHAIN[p.ejercicio]); save(); resumen(); });
  box.querySelectorAll('[data-nop]').forEach(b => b.onclick = () => { v.preguntas[b.dataset.nop].st = 'no'; save(); resumen(); });
}

// ---------- Navegación ----------
const pages = { hoy, rutina, progreso, historial, ajustes, resumen, asistente };
function route() { const h = location.hash.slice(1), id = h.startsWith('ex-') && EX[h.slice(3)] ? h.slice(3) : null, p = id ? 'hoy' : pages[h] ? h : 'hoy';
  if (id) ejercicio(id); else pages[p](); document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === '#' + (p === 'resumen' ? 'historial' : p === 'asistente' ? 'hoy' : p) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); }
addEventListener('hashchange', () => { route(); scrollTo(0, 0); view.classList.remove('in'); void view.offsetWidth; view.classList.add('in'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', stills); new MutationObserver(stills).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
// Une lo del dispositivo con lo guardado en Claude: por entreno gana el más reciente; los borrados no vuelven.
function merge({ state, logs, profile }) {
  const local = S, newer = state && state.at > local.at, base = newer ? clean({ ...state, log: [] }) : local;
  const gone = new Set([...local.gone, ...(state?.gone || [])]), all = new Map(local.log.map(l => [l.id, l]));
  for (const l of clean({ log: logs }).log) if (!all.has(l.id) || (l.m || 0) > (all.get(l.id).m || 0)) all.set(l.id, l);
  S = { ...base, log: [...all.values()].filter(l => !gone.has(l.id)), gone: [...gone] };
  S.name ||= String(profile?.nombre || '').slice(0, 40); S.height ||= String(profile?.altura || '').slice(0, 20);
  for (const p in PARTS) S.ats[p] = base.ats[p] || 0; save(false); if (!document.activeElement?.matches('input,textarea,select')) route();
}
route(); Sync.start(() => S, merge); if (!framed && 'serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') { if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); navigator.serviceWorker?.register('sw.js').catch(() => {}); }
if (!framed) { navigator.storage?.persist?.(); Nube.start(); }
}
