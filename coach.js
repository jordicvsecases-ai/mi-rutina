// El entrenador: a partir de la última vez decide peso y repeticiones de hoy. Son reglas fijas, funcionan sin conexión.
// prev: { date, sets: [{w, r}], more } · o: { R: rangos por serie, step, bw, light, today, follow(w, i) }
function coach(id, prev, o) {
  const e = EX[id], R = o.R, up = e.u === 'ayuda' ? -1 : 1, kg = e.u === 'kg' || e.u === 'ayuda', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const P = prev.sets, nm = n => String(+n.toFixed(2)).replace('.', ','), lbl = w => `${nm(w)} kg${e.u === 'ayuda' ? ' de ayuda' : e.per ? ' por lado' : ''}`;
  const full = P.length >= R.length, out = (sets, t, why, kind) => ({ sets, t, why, kind }), at = i => P[i] || P[P.length - 1];
  // Sube una repetición: con margen en todas las series; sin margen, solo en la más floja.
  const add = (b, cap) => { if (prev.more) return b.map((r, i) => Math.max(r, Math.min(cap(i), r + 1))); let k = -1; b.forEach((r, i) => { if (r < cap(i) && (k < 0 || r - R[i][0] < b[k] - R[k][0])) k = i; }); return b.map((r, i) => i === k ? r + 1 : r); };
  if (!kg) {
    const b = R.map((_, i) => at(i).r), top = full && b.every((r, i) => r >= R[i][1]), cap = i => R[i][1] + (top ? 10 : 0), u = e.u === 'seg' ? 5 : 1, n = add(b, cap).map((r, i) => r > b[i] ? b[i] + u : r).map((r, i) => b[i] < R[i][0] ? Math.max(r, b[i] + 1) : r), low = b.some((r, i) => r < R[i][0]);
    return out(n.map(r => ({ w: null, r })), n.some((r, i) => r > b[i]) ? 'Hoy, alguna repetición más' : 'Hoy repites', top ? 'Ya llegas al máximo en todas. Hazlas más lentas: baja en 3 segundos.' : low ? `Poco a poco hasta llegar a ${R[0][0]} en todas las series.` : prev.more ? 'La última vez te quedaban repeticiones: una más en cada serie.' : 'Una más en la serie que más te costó.', 'reps');
  }
  const L = w => e.u === 'ayuda' ? o.bw - w : w, est = (s, w) => L(w) > 0 && L(s.w) > 0 ? 30 * (L(s.w) * (1 + s.r / 30) / L(w) - 1) : s.r;
  // Peso de referencia. Si usó varios pesos en un ejercicio de peso fijo, el más alto con el que llegó al mínimo.
  let w = P[0].w; if (e.t !== 'PI') { const ok = P.filter(s => s.r >= R[0][0]); w = (ok.length ? ok : P).reduce((a, s) => ok.length ? (L(s.w) > L(a.w) ? s : a) : (L(s.w) < L(a.w) ? s : a)).w; }
  const W = R.map((_, i) => o.follow(w, i) ?? at(i).w), same = P.filter(s => s.w === w), roof = Math.max(...same.map(s => s.r)) + 1;
  const b = R.map((r, i) => { const s = at(i); return Math.abs(s.w - W[i]) < .01 ? (P[i] ? s.r : clamp(s.r, r[0], r[1])) : clamp(Math.round(est(s, W[i])), r[0], e.t === 'PI' ? r[1] : clamp(roof, r[0], r[1])); });
  const lad = o.ladder, move = n => lad ? Math.max(e.min || 0, lad[clamp(cerca(lad, w) + up * n, 0, lad.length - 1)]) : Math.max(e.u === 'ayuda' ? 0 : e.min || o.step, +(w + up * n * o.step).toFixed(2)), st = lad ? Math.abs(move(1) - w) || 1 : o.step, goal = (v, hold) => R.map((r, i) => { const x = o.follow(v, i) ?? v; return { w: x, r: clamp(Math.floor(est({ w: W[i], r: b[i] }, x) + 1e-6), r[0], hold ? Math.min(r[1], Math.max(r[0], b[i])) : r[1]) }; });
  const days = Math.round((new Date(o.today) - new Date(prev.date)) / 864e5), keep = n => n.map((r, i) => ({ w: W[i], r }));
  if (prev.otro && days < 21) { // viene del otro día, con otro rango de repeticiones
    const s = same.reduce((a, x) => x.r > a.r ? x : a), lo = R[0][0], hi = R[0][1], goalR = s.r < lo ? lo : s.r > hi ? hi : null;
    let v = w; if (goalR != null) { const x = L(w) * (1 + s.r / 30) / (1 + goalR / 30), peso = e.u === 'ayuda' ? o.bw - x : x; v = lad ? lad[cerca(lad, peso)] : +(Math.round(peso / o.step) * o.step).toFixed(2); if (est(s, v) < lo - .5) v = lad ? lad[clamp(cerca(lad, v) - up, 0, lad.length - 1)] : v - up * o.step; v = Math.max(e.min || 0, v); }
    return out(R.map((r, i) => ({ w: o.follow(v, i) ?? v, r: clamp(Math.round(est(s, v)), r[0], r[1]) })), `Hoy, ${lbl(v)}`, 'Sigues desde el otro día que hiciste este ejercicio, ajustado a las repeticiones de hoy.', 'igual'); }
  { const n = P.length, a = P[0], z = P[n - 1]; // solo subió la última serie: pasan al peso nuevo la 2.ª y siguientes
    if (e.t !== 'PI' && !o.light && days < 21 && full && n > 1 && R.length > 1 && P.slice(0, -1).every(s => s.w === a.w && s.r >= R[0][0]) && L(z.w) > L(a.w) && z.r >= R[0][0])
      return out(R.map((r, i) => i ? { w: z.w, r: clamp(z.r, r[0], r[1]) } : { w: a.w, r: clamp(a.r + 1, r[0], r[1]) }), `Hoy, ${lbl(z.w)} desde la 2.ª serie`, 'La última vez subiste solo en la última serie. Ahora subes una serie más, poco a poco.', 'sube'); }
  if (days >= 21) { const v = move(-Math.max(1, Math.round(L(w) * .1 / st))); if (v !== w) return out(goal(v, true), `Hoy vuelves con ${lbl(v)}`, `Hace ${days} días que no lo haces: un poco menos para retomarlo sin pasarte.`, 'baja'); }
  const short = b.filter((r, i) => r < R[i][0]).length;
  if (b[0] < R[0][0] || short > 1) {
    let n = 1; while (n < 6 && R.some((r, i) => { const v = move(-n), x = o.follow(v, i) ?? v; return est({ w: W[i], r: b[i] }, x) < r[0]; }) && Math.abs(L(move(-n - 1))) >= L(w) * .8) n++;
    const v = move(-n); if (v !== w) return out(goal(v).map((s, i) => ({ w: s.w, r: Math.max(R[i][0], s.r - 1) })), e.u === 'ayuda' ? `Hoy, más ayuda: ${nm(v)} kg` : `Hoy bajas a ${lbl(v)}`, `La última vez no llegaste a ${R[0][0]} repeticiones. Con este peso harás las series completas.`, 'baja');
    return out(keep(b.map((r, i) => r < R[i][0] ? r + 1 : r)), 'Hoy, mismo peso', 'Es el peso mínimo. Busca una repetición más donde no llegaste.', 'igual');
  }
  if (o.light) return out(keep(b), 'Hoy, mismo peso', 'Semanas de adaptación: sin forzar, aunque te sobren repeticiones.', 'igual');
  if (short) return out(keep(b.map((r, i) => Math.max(r, R[i][0]))), 'Hoy, mismo peso', 'Falta completar una serie. Cuando la tengas, avanzamos.', 'igual');
  const top = full && b.every((r, i) => r >= R[i][1] - (prev.more ? 1 : 0)), v = move(1);
  if (top) {
    const big = v === w || est({ w, r: b[0] }, v) < R[0][0] - 1.5 && b[0] < R[0][1] + 8;
    if (!big) return out(goal(v), e.u === 'ayuda' ? `Hoy quitas ayuda: ${lbl(v)}` : `Hoy subes a ${lbl(v)}`, prev.more && !b.every((r, i) => r >= R[i][1]) ? 'Casi llegaste al máximo y te quedaban repeticiones.' : 'Llegaste al máximo de repeticiones en todas las series.', 'sube');
    return out(keep(add(b, i => R[i][1] + 8)), 'Hoy, más repeticiones', v === w ? 'Ya no usas ayuda: ahora toca sumar repeticiones.' : 'El siguiente peso es un salto grande, así que antes sumas repeticiones.', 'reps');
  }
  if (!full && b.every((r, i) => r >= R[i][1])) return out(keep(b), 'Hoy, mismo peso', 'Completa todas las series y la próxima vez subes.', 'igual');
  return out(keep(add(b, i => R[i][1])), 'Hoy, mismo peso y más repeticiones', prev.more ? 'La última vez te quedaban repeticiones: una más en cada serie.' : 'Una más en la serie que más te costó.', 'reps');
}
if (typeof module !== 'undefined') module.exports = coach;
