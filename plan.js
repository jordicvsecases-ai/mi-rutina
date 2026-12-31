// Reglas fijas del plan: funcionan sin conexión y sin IA. Son funciones puras: solo dependen de lo que reciben.
// Alternativas para cuando la máquina está ocupada. La IA solo puede elegir de esta lista.
const ALT = { m1: ['s2', 'm2', 'm3'], m2: ['s2', 'm1', 'm3'], m3: ['s4', 's2'], m4: ['d1'], m5: ['d1'], m6: ['d10', 'd3'], m7: ['d10', 'd3'], x1: ['s1'], x2: ['s3', 'x3'], x3: ['s3', 'x2'], x4: ['s6'], x5: ['d9', 'd2', 'x6'], x6: ['d9', 'd2', 'x5'], x7: ['s6'],
  j1: ['j3'], j8: ['j2', 'j4'], j3: ['j1'], j4: ['j2', 'j8'], j7: ['d8'], j72: ['d8'], j73: ['d8'], s1: ['x1'], s2: ['m2', 'm1', 'm3'], s3: ['x2', 'x3'], s4: ['m3'], s5: ['s1'], s6: ['x4'], d1: ['m5'], d9: ['x5', 'x6', 'd2'], d10: ['m7', 'd3', 'm6'], d4: ['d2', 'x6'], d8: ['j7'], d82: ['j7'] };
// Versión más difícil de cada ejercicio sin peso.
const CHAIN = { j7: 'j72', j72: 'j73', d8: 'd82', j6: 'j62', s8: 's82' };
// DIA-PLAN (este trozo se copia también en el servidor, para que los avisos sigan la misma regla)
function diaPlan(D, hoy, logs, skip) { // qué entreno toca el día D. Devuelve { id, rec } o { id: null } si se descansa
  const sum = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const wdOf = s => new Date(s + 'T00:00:00Z').getUTCDay(), mon = sum(D, -((wdOf(D) + 6) % 7)), DEF = { 2: 'm', 3: 'x', 4: 'j', 6: 's', 0: 'd' };
  // Martes, miércoles y jueves son el tronco. Se repasa la semana día a día; la siguiente empieza de cero.
  const hechos = new Set(), libre = skip === mon || !logs.length; let perdidos = 0, piernaSabado = false, viernes = false;
  for (let dia = mon; ; dia = sum(dia, 1)) {
    const wd = wdOf(dia), def = DEF[wd] || null, falta = id => !hechos.has(id), pend = ['m', 'x', 'j'].filter(falta), alto = pend.includes('m') || pend.includes('x');
    let id = def && falta(def) ? def : null; // lo ya hecho no se vuelve a pedir
    if (wd === 4) perdidos = ['m', 'x'].filter(falta).length;
    if (!libre) {
      if (wd === 4) id = perdidos === 1 ? pend[0] : falta('j') ? 'j' : pend[0] || null; // si faltan los dos, el sábado ya los cubre
      else if (wd === 5) id = perdidos === 2 && !falta('j') ? null : pend[0] || null;
      else if (wd === 6) id = perdidos === 2 && !falta('j') ? id : pend.length === 3 ? 'j' : pend[0] || (perdidos && viernes ? null : id); // solo descansa si el viernes se recuperó
      else if (wd === 0) id = alto && falta('s') ? 's' : pend.includes('j') ? 'j' : !perdidos && piernaSabado && falta('s') ? 's' : id;
    }
    if (dia === D) return id && id !== def ? { id, rec: true } : { id };
    const reales = logs.filter(l => l.date === dia && !l.corto).map(l => l.day), van = dia < hoy ? reales : [...reales, ...(id ? [id] : [])]; // lo que viene se da por hecho
    if (wd === 6 && van.includes('j')) piernaSabado = true;
    if (wd === 5 && van.length) viernes = true;
    for (const x of van) hechos.add(x);
  }
}
// FIN-DIA-PLAN
const soft = l => !!(l.flo || l.des); // días que no cuentan para calcular los próximos pesos
const daysTo = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function subida(id, logs, sets) { // ¿dos veces seguidas al máximo en todas las series? logs: del más nuevo al más viejo
  if (!CHAIN[id]) return null; const L = logs.filter(l => !soft(l) && l.ex[id]?.some(s => s.ok)).slice(0, 2);
  return L.length === 2 && L.every(l => { const k = l.ex[id].filter(s => s.ok); return k.length >= sets.length && k.every((s, i) => s.r >= (sets[i] || sets.at(-1))[1]); }) ? CHAIN[id] : null;
}
function descarga(logs, hoy, last, no) { // 2 semanas seguidas bajando en 3 o más ejercicios, o muchos días flojos
  if (last && daysTo(last, hoy) < 35 || no && daysTo(no, hoy) < 14) return null;
  const old = [...logs].sort((a, b) => a.date.localeCompare(b.date)), win = d => { const n = daysTo(d, hoy); return n < 0 ? -1 : n < 7 ? 0 : n < 14 ? 1 : -1; }, drops = [new Set(), new Set()], flo = [0, 0], prev = {};
  const top = (id, l) => { const k = l.ex[id].filter(s => s.ok && s.r); if (!k.length) return null; const u = EX[id].u; return u === 'kg' ? { v: Math.max(...k.map(s => (s.w || 0) * (1 + Math.min(s.r, 15) / 30))) } : u === 'ayuda' ? k.reduce((a, s) => s.w < a.w || s.w === a.w && s.r > a.r ? s : a) : { v: Math.max(...k.map(s => s.r)) }; };
  for (const l of old) { const w = win(l.date); if (l.flo && w >= 0) flo[w]++; if (soft(l)) continue;
    for (const id in l.ex) { const b = top(id, l), a = prev[id]; if (!b) continue; prev[id] = b; if (!a || w < 0) continue; const u = EX[id].u;
      if (u === 'kg' ? b.v < a.v * .96 : u === 'ayuda' ? b.w > a.w || b.w === a.w && b.r <= a.r - 2 : b.v <= a.v - 2) drops[w].add(id); } }
  if (drops[0].size >= 3 && drops[1].size >= 3) return `Llevas 2 semanas seguidas bajando en varios ejercicios (${drops[0].size} esta semana).`;
  if (flo[0] && flo[1] && flo[0] + flo[1] >= 3) return `Has tenido ${flo[0] + flo[1]} días flojos en 2 semanas.`;
  return null;
}
// Con los ejercicios repetidos ya unificados
Object.assign(ALT, { m1: ['s4', 'm3'], m2: ['s4', 'm1'], m3: ['s4'], s2: ['m1', 'm3'], m5: [], d1: [], x2: ['x3'], x3: ['x2'], s3: ['x2'], x5: ['d2', 'x6'], x6: ['x5', 'd2'], d9: ['x5', 'd2'] });
if (typeof module !== 'undefined') module.exports = { ALT, CHAIN, diaPlan, soft, subida, descarga };
