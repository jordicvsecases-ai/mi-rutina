// Animaciones de ejercicios: un muñeco articulado dibujado en canvas (mundo de 360 x 270).
// Cada escena recibe k (0 = posición inicial, 1 = final) y dibuja esa postura.
const Anim = (() => {
  const V = (x, y) => ({ x, y }), mix = (a, b, k) => a + (b - a) * k;
  const mixV = (a, b, k) => V(mix(a.x, b.x, k), mix(a.y, b.y, k));
  const ease = t => t * t * (3 - 2 * t), rad = g => g * Math.PI / 180;
  let c, P, seen = null;
  const LIGHT = { bg: '#e6e8ea', floor: '#d2d5d8', body: '#c3bbb1', hi: '#dcd6ce', far: '#9d958c', cloth: '#3a3f46', clothFar: '#2b2f35', shoe: '#17191c', metal: '#7d848c', metal2: '#a9b0b7', pad: '#23262a', mus: '#e8351f', fib: '#a81c0c' };
  const DARK = { bg: '#24272a', floor: '#1a1c1e', body: '#b3aaa0', hi: '#cdc5bb', far: '#7f7870', cloth: '#4b525b', clothFar: '#3a4048', shoe: '#0d0e10', metal: '#8b939b', metal2: '#5c646c', pad: '#0f1113', mus: '#ff4a30', fib: '#a81c0c' };

  // Articulación intermedia (codo o rodilla) a partir de los dos extremos.
  function joint(a, b, l1, l2, side) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.min(Math.hypot(dx, dy), l1 + l2 - .01) || .01;
    const h = (l1 * l1 - l2 * l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l1 * l1 - h * h));
    const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
    return V(a.x + ux * h - uy * q * side, a.y + uy * h + ux * q * side);
  }
  const circ = (p, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); };
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const line = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
  // Segmento con volumen: radios al principio, en medio (por cada lado) y al final.
  function limb(a, b, ra, m1, m2, rb, col, hi) {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    const mx = mix(a.x, b.x, .42), my = mix(a.y, b.y, .42), g = m => 2 * m - (ra + rb) / 2;
    circ(a, ra, col); circ(b, rb, col);
    c.fillStyle = col; c.beginPath(); c.moveTo(a.x + nx * ra, a.y + ny * ra);
    c.quadraticCurveTo(mx + nx * g(m1), my + ny * g(m1), b.x + nx * rb, b.y + ny * rb);
    c.lineTo(b.x - nx * rb, b.y - ny * rb);
    c.quadraticCurveTo(mx - nx * g(m2), my - ny * g(m2), a.x - nx * ra, a.y - ny * ra); c.fill();
    if (hi) { // luz desde arriba a la izquierda
      const s = nx * -.5 + ny * -.85 > 0 ? 1 : -1, o = Math.min(ra, rb) * .45 * s;
      line(V(mix(a.x, b.x, .08) + nx * o, mix(a.y, b.y, .08) + ny * o), V(mix(a.x, b.x, .9) + nx * o, mix(a.y, b.y, .9) + ny * o), Math.min(ra, rb) * .5, hi);
    }
  }
  // Músculo que trabaja: se enciende cuanto más se contrae.
  function mus(a, b, f, off, rx, ry, act) {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    c.save(); c.translate(mix(a.x, b.x, f) + nx * off, mix(a.y, b.y, f) + ny * off); c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    c.globalAlpha = .4 + .6 * act; c.fillStyle = P.mus; c.beginPath(); c.ellipse(0, 0, rx, ry * (1 + .16 * act), 0, 0, 7); c.fill();
    c.clip(); c.strokeStyle = P.fib; c.lineWidth = .8; c.globalAlpha *= .55;
    for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(-rx, 0); c.quadraticCurveTo(0, i * ry * 1.1, rx, 0); c.stroke(); }
    c.restore();
  }
  function head(p, r, dir) { // dir: hacia dónde mira (ángulo) o null si está de frente o de espaldas
    circ(p, r, P.body);
    c.save(); c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.clip();
    if (dir == null) circ(V(p.x, p.y - r * .55), r * 1.02, P.cloth);
    else circ(V(p.x - Math.cos(dir) * r * .75 + Math.cos(dir - 1.57) * r * .5, p.y - Math.sin(dir) * r * .75 + Math.sin(dir - 1.57) * r * .5), r * 1.02, P.cloth);
    c.restore();
    if (dir != null) circ(V(p.x + Math.cos(dir) * r * .95 + Math.cos(dir + 1.57) * 2, p.y + Math.sin(dir) * r * .95 + Math.sin(dir + 1.57) * 2), 2.6, P.body);
  }
  function foot(a, dx) { c.fillStyle = P.shoe; c.beginPath(); c.roundRect(Math.min(a.x - 8, a.x - 8 + dx), 234, 32, 12, [8, 9, 3, 3]); c.fill(); }
  function bell(p) { // mancuerna vista por la punta
    c.fillStyle = P.pad; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(p.x + 13 * Math.cos(rad(60 * i + 30)), p.y + 13 * Math.sin(rad(60 * i + 30))); c.fill();
    circ(p, 7, P.metal); circ(p, 3.5, P.metal2);
  }
  const floor = () => { c.fillStyle = P.floor; c.fillRect(0, 246, 360, 24); };
  const shade = (x, w) => { c.globalAlpha = .22; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, 249, w, 4, 0, 0, 7); c.fill(); c.globalAlpha = 1; };
  // Tronco de frente o de espaldas
  function trunk(x, sy, hy, sw, ww, hw) {
    const wy = mix(sy, hy, .68);
    c.fillStyle = P.body; c.beginPath(); c.moveTo(x - 9, sy - 16); c.quadraticCurveTo(x - 12, sy - 10, x - sw, sy - 5);
    c.quadraticCurveTo(x - sw - 2, sy + 24, x - ww, wy); c.lineTo(x - hw, hy); c.lineTo(x + hw, hy); c.lineTo(x + ww, wy);
    c.quadraticCurveTo(x + sw + 2, sy + 24, x + sw, sy - 5); c.quadraticCurveTo(x + 12, sy - 10, x + 9, sy - 16); c.fill();
  }

  const S = {};
  // ---------- Press banca, de lado ----------
  S.m1 = {
    cam: 'Vista de lado', work: 'Pecho, tríceps y hombro delantero', t: [2.4, 1.2], txt: ['Baja controlando hasta el pecho', 'Empuja hacia arriba'],
    draw(k) {
      floor(); shade(175, 105);
      const sh = V(128, 167), hip = V(212, 173), hand = mixV(V(132, 84), V(160, 145), k), el = joint(sh, hand, 44, 42, 1);
      box(84, 66, 9, 180, 2, P.metal2); box(76, 240, 40, 6, 2, P.metal2); box(84, 163, 116, 5, 2, P.metal); c.fillStyle = P.metal; c.fillRect(90, 88, 12, 5);
      box(74, 187, 160, 13, 6, P.pad); box(96, 198, 9, 48, 1, P.metal); box(206, 198, 9, 48, 1, P.metal);
      const kf = V(286, 160), af = V(284, 230); limb(hip, kf, 14, 16, 14, 11, P.clothFar); limb(kf, af, 10, 11, 9, 6, P.far); foot(af, 8);
      const sf = V(131, 163), ef = joint(sf, hand, 44, 42, 1); limb(sf, ef, 11, 11, 11, 8, P.far); limb(ef, hand, 8, 9, 9, 5, P.far);
      limb(V(112, 169), V(100, 169), 9, 9, 9, 9, P.body); head(V(92, 169), 15, rad(-90));
      limb(sh, hip, 18, 19, 23, 15, P.body); 
      limb(V(196, 172), hip, 15, 15, 15, 15, P.cloth);
      mus(sh, hip, .3, -11, 25, 9, .3 + .7 * (1 - Math.abs(k - .5) * .8));
      const kn = V(278, 156), an = V(270, 230); limb(hip, kn, 16, 17, 16, 11, P.cloth); limb(kn, an, 11, 12, 11, 6, P.body, P.hi); foot(an, 8);
      limb(sh, el, 14, 13, 13, 9, P.body, P.hi); mus(sh, el, .55, k > .1 ? 5 : -5, 15, 5, .25 + .5 * (1 - k)); mus(sh, el, .02, 0, 11, 10, .3 + .4 * k);
      limb(el, hand, 9, 10, 10, 5, P.body, P.hi);
      c.globalAlpha = .3; circ(hand, 32, P.mus); c.globalAlpha = 1; c.strokeStyle = P.pad; c.lineWidth = 4; c.beginPath(); c.arc(hand.x, hand.y, 32, 0, 7); c.stroke();
      circ(hand, 8, P.body); circ(hand, 4.5, P.metal);
    }
  };
  // ---------- Peso muerto rumano, de lado ----------
  S.j8 = {
    cam: 'Vista de lado', work: 'Femoral, glúteo y lumbar', t: [2.6, 1.4], txt: ['Lleva la cadera atrás, espalda recta', 'Sube empujando la cadera adelante'],
    draw(k) {
      floor(); shade(180, 42); c.save(); c.translate(172, 246); c.scale(.91, .91); c.translate(-172, -246);
      const an = V(174, 232), hip = mixV(V(171, 114), V(131, 128), k), kn = joint(hip, an, 60, 60, -1), t = rad(mix(3, 72, k));
      const sh = V(hip.x + 72 * Math.sin(t), hip.y - 72 * Math.cos(t)), dx = mix(10, -15, k) - 13 * Math.sin(Math.PI * k);
      const hand = V(sh.x + dx, sh.y + Math.sqrt(77 * 77 - dx * dx)), el = joint(sh, hand, 40, 38, 1);
      const o = (p, x, y) => V(p.x + x, p.y + y), kf = o(kn, 7, -2), af = o(an, 9, -2);
      limb(o(hip, 3, 0), kf, 15, 16, 16, 11, P.clothFar); limb(kf, af, 10, 12, 10, 6, P.far); foot(af, 8);
      const hf = o(hand, 7, -3); limb(o(sh, 4, 0), o(el, 6, -2), 10, 10, 10, 8, P.far); limb(o(el, 6, -2), hf, 8, 8, 8, 5, P.far);
      const nk = V(sh.x + 14 * Math.sin(t), sh.y - 14 * Math.cos(t)), hd = V(sh.x + 31 * Math.sin(t) + 3 * Math.cos(t), sh.y - 31 * Math.cos(t) + 3 * Math.sin(t));
      limb(sh, nk, 10, 9, 9, 8, P.body); head(hd, 14, t * .8);
      limb(hip, sh, 15, 15, 17, 16, P.body, P.hi); mus(hip, sh, .32, -9, 23, 5, .2 + .5 * k);
      limb(hip, kn, 18, 17, 16, 11, P.cloth); mus(hip, kn, .03, 7, 13, 11, .3 + .7 * k); mus(hip, kn, .55, 7, 21, 7, .3 + .7 * k);
      limb(kn, an, 11, 13, 9, 6, P.body, P.hi); foot(an, 8);
      limb(sh, el, 13, 11, 11, 8, P.body, P.hi); limb(el, hand, 8, 9, 9, 5, P.body, P.hi); plateEnd(hand, 25);
      c.setLineDash([4, 5]); c.globalAlpha = .75; const q = V(-21 * Math.cos(t), -21 * Math.sin(t)); line(o(hip, q.x, q.y), o(sh, q.x, q.y), 2, P.mus); c.setLineDash([]); c.globalAlpha = 1; c.restore();
    }
  };
  // ---------- Jalón al pecho, de espaldas ----------
  S.s1 = {
    cam: 'Vista de espaldas', work: 'Dorsal, espalda media y bíceps', t: [1.2, 2.4], txt: ['Lleva los codos hacia abajo', 'Sube despacio y estira'],
    draw(k) {
      floor(); shade(180, 60); const X = 180, sy = mix(128, 134, k), hy = mix(54, 122, k), by = hy - 11;
      box(X - 9, 0, 18, 246, 0, P.metal2); box(X - 44, 239, 88, 7, 2, P.metal); circ(V(X, 12), 10, P.metal); circ(V(X, 12), 4, P.pad);
      line(V(X, 14), V(X, by - 9), 2, P.pad); 
      c.strokeStyle = P.pad; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 62, by - 2); c.lineTo(X - 59, by + 21); c.lineTo(X, by - 8); c.lineTo(X + 59, by + 21); c.lineTo(X + 62, by - 2); c.stroke();
      box(X - 50, 190, 100, 13, 6, P.pad);
      for (const s of [-1, 1]) { limb(V(X + 27 * s, 212), V(X + 31 * s, 236), 10, 10, 10, 6, P.far); box(X + 31 * s - 9, 234, 18, 12, 4, P.shoe); }
      head(V(X, sy - 34), 14, null);
      trunk(X, sy, 208, 33, 23, 26); box(X - 27, 190, 54, 24, 9, P.cloth); box(X - 34, 212, 68, 12, 6, P.pad); box(X - 5, 222, 10, 22, 1, P.metal);
      for (const s of [-1, 1]) { // dorsales y espalda media
        const f = .4 + .6 * k; c.globalAlpha = f; c.fillStyle = P.mus; c.beginPath(); c.moveTo(X + 34 * s, sy + 14); c.quadraticCurveTo(X + (34 - 3 * k) * s, sy + 38, X + 9 * s, 188); c.quadraticCurveTo(X + 4 * s, 170, X + 5 * s, sy + 34); c.quadraticCurveTo(X + 20 * s, sy + 26, X + 34 * s, sy + 14); c.fill();
        c.strokeStyle = P.fib; c.lineWidth = .8; c.globalAlpha = f * .6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X + (31 - i * 2) * s, sy + 19 + i * 5); c.quadraticCurveTo(X + (24 - i * 3) * s, sy + 34 + i * 6, X + (8 - i * .5) * s, 184 - i * 13); c.stroke(); }
        c.globalAlpha = .15 + .4 * k; c.fillStyle = P.mus; c.beginPath(); c.moveTo(X + 3 * s, sy - 4); c.lineTo(X + 23 * s, sy + 4); c.lineTo(X + 4 * s, sy + 29); c.fill(); c.globalAlpha = 1;
        const sh = V(X + 31 * s, sy + 3), hand = V(X + 60 * s, hy), el = joint(sh, hand, 43, 41, s);
        limb(sh, el, 12, 12, 12, 8, P.body, P.hi); mus(sh, el, .5, 0, 13, 5, .1 + .5 * k); limb(el, hand, 8, 10, 10, 5, P.body, P.hi);
        circ(hand, 7.5, P.body); 
      }
      line(V(X, sy - 4), V(X, 186), 1.2, P.far);
    }
  };
  // ---------- Elevaciones laterales, de frente ----------
  S.d1 = {
    cam: 'Vista de frente', work: 'Hombro lateral', t: [1.2, 2.4], txt: ['Sube hasta la altura del hombro', 'Baja despacio, sin balanceo'],
    draw(k) {
      floor(); shade(180, 48); const X = 180, sy = 78;
      for (const s of [-1, 1]) {
        const h = V(X + 13 * s, 142), kn = V(X + 17 * s, 188), an = V(X + 19 * s, 234);
        limb(kn, an, 10, 11, 11, 6, P.body, P.hi); limb(h, kn, 15, 15, 15, 10, P.cloth); box(an.x - 9 + 2 * s, 232, 18, 14, 5, P.shoe);
      }
      trunk(X, sy, 146, 31, 22, 25); box(X - 26, 130, 52, 20, 7, P.cloth);
      c.globalAlpha = .35; line(V(X, sy + 4), V(X, 126), 1.4, P.far); c.strokeStyle = P.far; c.lineWidth = 1.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X + s, sy + 24); c.quadraticCurveTo(X + 20 * s, sy + 29, X + 28 * s, sy + 13); c.stroke(); } c.globalAlpha = 1;
      circ(V(X, sy - 30), 14, P.body); c.save(); c.beginPath(); c.arc(X, sy - 30, 14, 0, 7); c.clip(); circ(V(X, sy - 44), 13, P.cloth); c.restore();
      c.globalAlpha = .6; c.setLineDash([4, 5]); line(V(X - 125, sy + 2), V(X + 125, sy + 2), 1.5, P.metal); c.setLineDash([]); c.globalAlpha = 1;
      for (const s of [-1, 1]) {
        const a = rad(mix(12, 88, k)), f = rad(mix(5, 80, k)), sh = V(X + 32 * s, sy + 3);
        const el = V(sh.x + 38 * Math.sin(a) * s, sh.y + 38 * Math.cos(a)), hand = V(el.x + 36 * Math.sin(f) * s, el.y + 36 * Math.cos(f));
        limb(sh, el, 12, 11, 11, 8, P.body, P.hi); limb(el, hand, 8, 9, 9, 5, P.body, P.hi);
        mus(sh, el, .12, 0, 16, 10, .15 + .85 * k); bell(hand); circ(V(hand.x, hand.y - 1), 5, P.body);
      }
    }
  };

  // ---------- Piezas comunes para el resto de escenas (mirando a la derecha) ----------
  const at = (p, x, y) => V(p.x + x, p.y + y);
  const D = (p, l, g) => V(p.x + l * Math.sin(rad(g)), p.y + l * Math.cos(rad(g))); // ángulo desde abajo, positivo hacia delante
  const U = (p, l, g) => D(p, l, 180 - g); // ángulo desde arriba, positivo hacia delante
  const zoom = (s, x, y, f) => { c.save(); c.translate(x, y); c.scale(s, s); c.translate(-x, -y); f(); c.restore(); };
  const tower = (x, y = -90) => { box(x - 7, y, 14, 246 - y, 2, P.metal2); box(x - 20, 239, 40, 7, 2, P.metal2); };
  const pulley = p => { if (seen) { const m = c.getTransform(); seen.push(V(m.a * p.x + m.e, m.d * p.y + m.f)); } circ(p, 9, P.metal); circ(p, 3.5, P.pad); };
  const cable = (a, b) => line(a, b, 2, P.pad);
  const shoe = (a, g) => { c.save(); c.translate(a.x, a.y); c.rotate(rad(g)); c.fillStyle = P.shoe; c.beginPath(); c.roundRect(-8, 1, 31, 12, [7, 9, 3, 3]); c.fill(); c.restore(); }; // g: inclinación de la suela
  const thigh = (h, k, far) => limb(h, k, far ? 15 : 18, 17, 16, 11, far ? P.clothFar : P.cloth);
  const shin = (k, a, far, g = 0) => { limb(k, a, far ? 10 : 11, 13, 9, 6, far ? P.far : P.body, far ? null : P.hi); shoe(a, g); };
  const upper = (s, e, far) => limb(s, e, far ? 10 : 13, 11, 11, 8, far ? P.far : P.body, far ? null : P.hi);
  const fore = (e, h, far) => limb(e, h, 8, 9, 9, 5, far ? P.far : P.body, far ? null : P.hi);
  const fist = p => circ(p, 7, P.body);
  function torso(hip, sh, look) { // tronco y cabeza de lado
    const a = Math.atan2(sh.y - hip.y, sh.x - hip.x), n = V(sh.x + 14 * Math.cos(a), sh.y + 14 * Math.sin(a));
    limb(sh, n, 10, 9, 9, 8, P.body); head(V(sh.x + 31 * Math.cos(a) - 3 * Math.sin(a), sh.y + 31 * Math.sin(a) + 3 * Math.cos(a)), 14, look ?? a + Math.PI / 2);
    limb(hip, sh, 15, 15, 17, 16, P.body, P.hi);
  }
  function plateEnd(p, r = 20) { c.globalAlpha = .3; circ(p, r, P.mus); c.globalAlpha = 1; c.strokeStyle = P.pad; c.lineWidth = 3.5; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke(); circ(p, 7, P.body); circ(p, 4, P.metal); }
  function bellLong(p, g) { // mancuerna vista a lo largo, g = ángulo del mango
    c.save(); c.translate(p.x, p.y); c.rotate(rad(g)); box(-14, -3, 28, 6, 2, P.metal); box(-22, -10, 11, 20, 3, P.pad); box(11, -10, 11, 20, 3, P.pad); c.restore(); circ(p, 6.5, P.body);
  }
  // Persona de pie de lado: dibuja lo de detrás, el cuerpo, y devuelve el hombro
  function stand(t, back, split = 0) {
    const hip = V(170, 115), sh = U(hip, 72, t), a = V(174 - split, 232), b = V(183 + split, 230);
    const kb = joint(at(hip, 3, 0), b, 60, 60, -1), ka = joint(hip, a, 60, 60, -1);
    thigh(at(hip, 3, 0), kb, 1); shin(kb, b, 1); back?.(sh); torso(hip, sh, rad(t * .4)); thigh(hip, ka); shin(ka, a); return sh;
  }
  // Persona de frente o de espaldas, de pie
  function front(sy, face = true) {
    const X = 180; for (const s of [-1, 1]) { const h = V(X + 13 * s, 142), kn = V(X + 17 * s, 188), an = V(X + 19 * s, 234); limb(kn, an, 10, 11, 11, 6, P.body, P.hi); limb(h, kn, 15, 15, 15, 10, P.cloth); box(an.x - 9 + 2 * s, 232, 18, 14, 5, P.shoe); }
    trunk(X, sy, 146, 31, 22, 25); box(X - 26, 130, 52, 20, 7, P.cloth); chestLines(sy); faceF(V(X, 48), face);
  }
  function chestLines(sy, X = 180) { c.globalAlpha = .4; line(V(X, sy + 4), V(X, sy + 46), 1.4, P.far); c.strokeStyle = P.far; c.lineWidth = 1.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X + s, sy + 24); c.quadraticCurveTo(X + 20 * s, sy + 29, X + 28 * s, sy + 13); c.stroke(); } c.globalAlpha = 1; }
  function faceF(p, face = true) { circ(p, 14, P.body); c.save(); c.beginPath(); c.arc(p.x, p.y, 14, 0, 7); c.clip(); circ(V(p.x, p.y - (face ? 14 : 8)), 14, P.cloth); c.restore(); }
  const pecs = (sy, f, X = 180) => { for (const s of [-1, 1]) mus(V(X + 4 * s, sy + 16), V(X + 29 * s, sy + 9), .5, 0, 14, 10, f); };
  // Persona sentada de frente
  function seatF(sy, back = true) {
    const X = 180; if (back) box(X - 25, sy - 14, 50, 92, 10, P.pad); box(X - 5, 222, 10, 22, 1, P.metal); box(X - 44, 239, 88, 7, 2, P.metal); box(X - 36, 206, 72, 13, 6, P.pad);
    trunk(X, sy, 206, 32, 23, 26); box(X - 27, 184, 54, 24, 9, P.cloth); chestLines(sy); faceF(V(X, sy - 32));
    return () => { for (const s of [-1, 1]) { const kn = V(X + 26 * s, 207), an = V(X + 27 * s, 234); limb(kn, an, 11, 12, 12, 7, P.body, P.hi); limb(V(X + 16 * s, 199), kn, 15, 15, 15, 13, P.cloth); box(an.x - 9, 232, 18, 14, 5, P.shoe); } };
  }

  // ---------- MARTES ----------
  function incline(k, smith) { // press inclinado, de lado
    floor(); shade(180, 90); const hip = V(196, 190), g = smith ? 30 : 25, r = rad(g), sh = V(hip.x - 72 * Math.cos(r), hip.y - 72 * Math.sin(r)), nx = Math.sin(r), ny = -Math.cos(r);
    const hand = smith ? V(sh.x + 24, mix(sh.y - 82, sh.y - 15, k)) : mixV(at(sh, 14, -84), at(sh, 26, -16), k), el = joint(sh, hand, 44, 42, 1);
    if (smith) { box(hand.x - 4, 8, 8, 238, 2, P.metal2); box(hand.x - 26, 239, 52, 7, 2, P.metal2); box(hand.x - 13, 5, 26, 8, 2, P.metal2); box(hand.x - 8, hand.y - 12, 16, 24, 3, P.metal); }
    const o = -24; line(V(sh.x - 34 * Math.cos(r) + nx * o, sh.y - 34 * Math.sin(r) + ny * o), V(hip.x + nx * o - 6, hip.y + ny * o), 13, P.pad); box(188, 206, 44, 12, 6, P.pad);
    line(V(sh.x + 10, sh.y + 42), V(sh.x + 10, 244), 8, P.metal); line(V(212, 218), V(212, 244), 8, P.metal);
    const kf = V(262, 178), af = V(266, 231); thigh(hip, kf, 1); shin(kf, af, 1);
    const sf = at(sh, 3, -3), ef = joint(sf, at(hand, 3, -2), 44, 42, 1); upper(sf, ef, 1); fore(ef, at(hand, 3, -2), 1); if (!smith) bell(at(hand, 6, -4));
    torso(hip, sh, rad(-90 + g)); mus(hip, sh, .74, 10, 22, 9, .3 + .6 * (1 - Math.abs(k - .5) * .8));
    const kn = V(253, 174), an = V(252, 232); thigh(hip, kn); shin(kn, an); upper(sh, el); mus(sh, el, .02, 0, 11, 10, .35 + .5 * k); mus(sh, el, .58, k > .1 ? 4 : -4, 14, 5, .2 + .4 * (1 - k)); fore(el, hand);
    smith ? plateEnd(hand, 28) : (bell(hand), circ(hand, 5, P.body));
  }
  S.m2 = { cam: 'Vista de lado', work: 'Pecho alto, hombro delantero y tríceps', t: [2.4, 1.2], txt: ['Baja controlando a la parte alta del pecho', 'Empuja hacia arriba'], draw: k => incline(k, 1) };
  S.s2 = { ...S.m2, draw: k => incline(k, 0) };

  function fly(k, back) { // pec deck (de frente) y aperturas inversas (de espaldas)
    floor(); shade(180, 62); const X = 180, sy = 122, f = rad(back ? mix(100, 4, k) : mix(2, 100, k)), near = Math.sin(f);
    box(X - 8, 14, 16, 232, 2, P.metal2); box(X - 88, 14, 176, 9, 4, P.metal2);
    const arms = () => { for (const s of [-1, 1]) { const sh = V(X + 31 * s, sy + 5), e = V(sh.x + 39 * Math.cos(f) * s, sh.y + 4), h = V(e.x + 37 * Math.cos(f + rad(12)) * s, sh.y + 1 + (back ? 0 : 3 * near));
      line(V(h.x, h.y - 26), V(h.x, h.y + 22), 6, P.metal); line(V(h.x, h.y - 26), V(X + mix(60, 40, near) * s, 20), 5, P.metal);
      upper(sh, e); fore(e, h); circ(h, 7 + (back ? -1 : 1.5) * near, P.body); if (!back) mus(sh, e, .05, 0, 10, 9, .2 + .3 * k); } };
    if (back) { arms(); box(X - 20, sy + 6, 40, 70, 8, P.pad); }
    if (back) { box(X - 5, 222, 10, 22, 1, P.metal); box(X - 44, 239, 88, 7, 2, P.metal); for (const s of [-1, 1]) { limb(V(X + 27 * s, 212), V(X + 31 * s, 236), 10, 10, 10, 6, P.far); box(X + 31 * s - 9, 234, 18, 12, 4, P.shoe); }
      faceF(V(X, sy - 32), false); trunk(X, sy, 206, 32, 23, 26); box(X - 27, 186, 54, 24, 9, P.cloth); box(X - 34, 208, 68, 12, 6, P.pad); line(V(X, sy - 4), V(X, 182), 1.2, P.far);
      for (const s of [-1, 1]) { mus(V(X + 24 * s, sy + 2), V(X + 42 * s, sy + 7), .5, 0, 13, 9, k); c.globalAlpha = .2 + .5 * k; c.fillStyle = P.mus; c.beginPath(); c.moveTo(X + 3 * s, sy - 4); c.lineTo(X + 21 * s, sy + 5); c.lineTo(X + 4 * s, sy + 32); c.fill(); c.globalAlpha = 1; }
    } else { const legs = seatF(sy); pecs(sy, k); legs(); arms(); }
  }
  S.m3 = { cam: 'Vista de frente', work: 'Pecho', t: [1.2, 2.4], txt: ['Junta los brazos delante del pecho', 'Abre despacio, sin forzar el hombro'], draw: k => fly(k, 0) };
  S.x4 = { cam: 'Vista de espaldas', work: 'Hombro posterior y espalda media', t: [1.2, 2.4], txt: ['Abre los brazos hacia atrás', 'Vuelve despacio'], draw: k => fly(k, 1) };

  S.m4 = { cam: 'Vista de frente', work: 'Hombro y tríceps', t: [1.2, 2.4], txt: ['Empuja hacia arriba', 'Baja controlando hasta el hombro'],
    draw(k) {
      floor(); shade(180, 62); const X = 180, sy = 130, hy = mix(112, 50, k); box(X - 9, 10, 18, 236, 2, P.metal2);
      for (const s of [-1, 1]) { line(V(X + 98 * s, 236), V(X + 98 * s, 96), 9, P.metal2); line(V(X + 98 * s, 150), V(X + 88 * s, hy), 7, P.metal); line(V(X + 88 * s, hy), V(X + 50 * s, hy), 6, P.metal); }
      const legs = seatF(sy); legs();
      for (const s of [-1, 1]) { const sh = V(X + 31 * s, sy + 3), h = V(X + mix(54, 48, k) * s, hy), e = joint(sh, h, 43, 41, s); upper(sh, e); mus(sh, e, .08, 0, 15, 10, .35 + .65 * k); mus(sh, e, .62, 4 * s, 12, 4.5, .15 + .5 * k); fore(e, h); fist(h); }
    } };
  S.m5 = { cam: 'Vista de frente, un brazo', work: 'Hombro lateral', t: [1.2, 2.4], txt: ['Sube hasta la altura del hombro', 'Baja despacio, frenando el cable'],
    draw(k) {
      floor(); shade(180, 48); const X = 180, sy = 78, p = V(76, 226); tower(62); pulley(p); front(sy);
      const o = V(X - 32, sy + 3), oh = V(X - 27, 132), oe = joint(o, oh, 38, 36, 1); upper(o, oe); fore(oe, oh); fist(oh);
      const a = mix(8, 88, k), sh = V(X + 32, sy + 3), e = D(sh, 38, a), h = D(e, 36, mix(-14, 80, k)); cable(p, h); upper(sh, e); fore(e, h); mus(sh, e, .12, 0, 16, 10, .15 + .85 * k);
      c.globalAlpha = .6; c.setLineDash([4, 5]); line(V(X + 40, sy + 2), V(X + 125, sy + 2), 1.5, P.metal); c.setLineDash([]); c.globalAlpha = 1; box(h.x - 4, h.y - 10, 8, 20, 3, P.pad); fist(h);
    } };
  S.m6 = { cam: 'Vista de lado, un brazo', work: 'Tríceps, sobre todo la cabeza larga', t: [1.2, 2.6], txt: ['Estira el codo sin moverlo del sitio', 'Dobla despacio y nota el estiramiento'],
    draw(k) {
      floor(); shade(180, 46); zoom(.76, 180, 246, () => { const p = V(46, 78); tower(30); pulley(p);
        const sh = stand(8, s => { const e = D(s, 40, 14), h = D(e, 37, 60); upper(s, e, 1); fore(e, h, 1); }, 12);
        const e = U(sh, 41, mix(14, 22, k)), h = U(e, 39, mix(-128, 34, k)); cable(p, h); upper(sh, e); mus(sh, e, .5, 5, 17, 6, .3 + .7 * k); fore(e, h); fist(h); });
    } };
  function push(k, rope) { // tríceps en polea, de lado
    floor(); shade(178, 46); const p = V(rope ? 236 : 234, -8); zoom(.88, 176, 246, () => { tower(256); pulley(p); const g = mix(118, rope ? 10 : 4, k);
      const far = s => { if (rope) { const e = at(s, 3, 40), h = D(e, 38, g + 3); upper(s, e, 1); fore(e, h, 1); } else { const e = D(s, 40, 8), h = D(e, 37, 12); upper(s, e, 1); fore(e, h, 1); } };
      const sh = stand(8, far), e = at(sh, -3, 41), h = D(e, 39, g); if (rope) { const q = V(h.x + 5, h.y - 17); cable(p, q); line(q, at(h, 3, 8), 4.5, P.metal2); } else cable(p, h);
      upper(sh, e); mus(sh, e, .5, 5, 17, 6, .3 + .7 * k); fore(e, h); if (rope) circ(D(h, 9, g - 5), 4, P.pad); else circ(h, 9, P.metal); fist(h); });
  }
  S.m7 = { cam: 'Vista de lado, un brazo', work: 'Tríceps', t: [1.2, 2.2], txt: ['Estira el codo, pegado al cuerpo', 'Sube despacio'], draw: k => push(k, 0) };

  // ---------- MIÉRCOLES ----------
  S.x1 = { cam: 'Vista de espaldas', work: 'Dorsal, espalda media y bíceps', t: [1.4, 2.6], txt: ['Sube llevando los codos abajo', 'Baja despacio hasta estirar'],
    draw(k) {
      floor(); shade(180, 70); zoom(.84, 180, 246, () => { const X = 180, sy = mix(105, 56, k), hy = sy + 74, by = 26, ky = hy + 44;
        for (const s of [-1, 1]) box(X + 96 * s - 6, -10, 12, 256, 2, P.metal2); box(X - 102, by - 14, 204, 8, 3, P.metal2); line(V(X - 80, by - 4), V(X + 80, by - 4), 6, P.metal);
        for (const s of [-1, 1]) { line(V(X + 96 * s, ky + 14), V(X + 30 * s, ky + 14), 6, P.metal); } box(X - 38, ky + 6, 76, 14, 6, P.pad);
        faceF(V(X, sy - 32), false); for (const s of [-1, 1]) { const h = V(X + 13 * s, hy - 4), kn = V(X + 15 * s, ky); limb(h, kn, 15, 15, 15, 11, P.cloth); limb(at(kn, 0, 1), at(kn, 1 * s, 14), 10, 10, 10, 8, P.body); box(kn.x - 8, ky + 10, 16, 19, 6, P.shoe); }
        trunk(X, sy, hy, 33, 22, 25); box(X - 26, hy - 16, 52, 20, 7, P.cloth);
        for (const s of [-1, 1]) { const f = .35 + .65 * k; c.globalAlpha = f; c.fillStyle = P.mus; c.beginPath(); c.moveTo(X + 34 * s, sy + 12); c.quadraticCurveTo(X + 31 * s, sy + 34, X + 8 * s, hy - 18); c.quadraticCurveTo(X + 3 * s, hy - 34, X + 5 * s, sy + 30); c.quadraticCurveTo(X + 20 * s, sy + 23, X + 34 * s, sy + 12); c.fill();
          c.globalAlpha = .15 + .4 * k; c.beginPath(); c.moveTo(X + 3 * s, sy - 4); c.lineTo(X + 22 * s, sy + 4); c.lineTo(X + 4 * s, sy + 27); c.fill(); c.globalAlpha = 1;
          const sh = V(X + 31 * s, sy + 2), h = V(X + 64 * s, by), e = joint(sh, h, 46, 44, s); upper(sh, e); mus(sh, e, .5, 0, 13, 5, .1 + .5 * k); fore(e, h); fist(h); }
        line(V(X, sy - 4), V(X, hy - 18), 1.2, P.far); });
    } };
  S.x2 = { cam: 'Vista de lado', work: 'Dorsal y espalda media', t: [1.2, 2.4], txt: ['Tira con los codos pegados', 'Estira despacio, pecho en el apoyo'],
    draw(k) {
      floor(); shade(180, 82); const hip = V(132, 184), sh = U(hip, 72, 8), a = mixV(at(sh, 78, 14), at(sh, 14, 40), .5), pv = V(a.x + 32, a.y + 79), f = mix(Math.atan2(sh.y + 14 - pv.y, sh.x + 78 - pv.x), Math.atan2(sh.y + 40 - pv.y, sh.x + 14 - pv.x), k), h = V(pv.x + mix(92.2, 90.7, k) * Math.cos(f), pv.y + mix(92.2, 90.7, k) * Math.sin(f)), e = joint(sh, h, 41, 39, 1), pl = V(pv.x + 52 * Math.cos(f + 1.75), pv.y + 52 * Math.sin(f + 1.75));
      box(106, 201, 56, 12, 6, P.pad); box(128, 212, 10, 32, 1, P.metal); box(100, 239, 196, 7, 2, P.metal2); line(V(176, 240), V(176, 150), 8, P.metal2); box(166, 104, 13, 60, 6, P.pad); line(V(pv.x, 242), pv, 10, P.metal2); line(pv, h, 7, P.metal); line(pv, pl, 7, P.metal); circ(pl, 21, P.pad); circ(pl, 14, P.mus); circ(pl, 5, P.metal2); circ(pv, 7, P.metal);
      const kf = V(192, 180), af = V(204, 231); thigh(at(hip, 2, 0), kf, 1); shin(kf, af, 1); const ef = joint(at(sh, 3, 0), at(h, 5, -2), 41, 39, 1); upper(at(sh, 3, 0), ef, 1); fore(ef, at(h, 5, -2), 1);
      torso(hip, sh); mus(hip, sh, .6, -6, 21, 10, .3 + .7 * k); thigh(hip, V(190, 184)); shin(V(190, 184), V(196, 232)); upper(sh, e); mus(sh, e, .5, -4, 13, 5, .1 + .4 * k); mus(sh, e, .02, 3, 10, 9, .15 + .5 * k); fore(e, h); box(h.x - 3.5, h.y - 13, 7, 26, 3, P.metal); fist(h);
    } };
  function row(k, wide) { // remo sentado en polea
    floor(); shade(180, 100); const hip = V(110, 196), t = mix(12, -3, k), sh = U(hip, 72, t), p = V(322, wide ? 150 : 168);
    const h = mixV(at(sh, 77, wide ? 18 : 26), wide ? at(sh, 25, 26) : at(sh, 22, 50), k), e = wide ? mixV(at(sh, 38, 12), at(sh, -20, 17), k) : joint(sh, h, 41, 39, 1);
    tower(334, 90); pulley(p); box(84, 212, 78, 11, 5, P.pad); box(100, 222, 10, 22, 1, P.metal); box(80, 239, 262, 7, 2, P.metal); c.save(); c.translate(250, 206); c.rotate(rad(14)); box(0, -26, 8, 56, 3, P.metal); c.restore();
    const kf = V(170, 180), af = V(228, 198); thigh(at(hip, 2, -1), kf, 1); shin(kf, af, 1, -76); if (!wide) { const ef = joint(at(sh, 3, 0), h, 41, 39, 1); upper(at(sh, 3, 0), ef, 1); fore(ef, h, 1); }
    torso(hip, sh, 0); wide ? mus(hip, sh, .78, -7, 15, 9, .3 + .7 * k) : mus(hip, sh, .58, -6, 22, 9, .3 + .7 * k);
    const kn = V(167, 184), an = V(226, 203); thigh(hip, kn); shin(kn, an, 0, -76); cable(p, at(h, 6, 0)); upper(sh, e); mus(sh, e, .04, wide ? 2 : 3, 11, 9, (wide ? .3 : .15) + .5 * k); mus(sh, e, .55, -4, 12, 4.5, .1 + .4 * k); fore(e, h);
    wide ? circ(h, 9, P.metal) : (line(at(h, 6, 0), at(h, 0, -9), 4, P.metal), line(at(h, 6, 0), at(h, 0, 9), 4, P.metal)); fist(h);
  }
  S.x3 = { cam: 'Vista de lado', work: 'Dorsal y espalda media', t: [1.2, 2.4], txt: ['Lleva las manos al abdomen', 'Estira despacio, espalda recta'], draw: k => row(k, 0) };
  S.x5 = { cam: 'Vista de lado, un brazo', work: 'Bíceps', t: [1.2, 2.6], txt: ['Sube sin adelantar el codo', 'Baja despacio hasta estirar'],
    draw(k) {
      floor(); shade(180, 52); const p = V(70, 226); tower(54); pulley(p); zoom(.91, 180, 246, () => { const sh = stand(6, s => { const e = D(s, 40, 14), h = D(e, 37, 55); upper(s, e, 1); fore(e, h, 1); }, 13);
        const e = D(sh, 41, -26), h = D(e, 39, mix(-20, 128, k)); cable(V(59, 224), h); upper(sh, e); mus(sh, e, .5, -5, 16, 6 + 1.5 * k, .3 + .7 * k); fore(e, h); circ(h, 8.5, P.metal); fist(h); });
    } };
  S.x6 = { cam: 'Vista de lado, un brazo', work: 'Bíceps', t: [1.2, 2.6], txt: ['Sube sin despegar el brazo', 'Baja despacio, casi hasta estirar'],
    draw(k) {
      floor(); shade(180, 76); const hip = V(130, 184), sh = U(hip, 70, 14), e = D(sh, 42, 46), h = D(e, 39, mix(54, 158, k));
      box(104, 201, 56, 12, 6, P.pad); box(126, 212, 10, 32, 1, P.metal); box(100, 239, 140, 7, 2, P.metal2); line(V(205, 242), V(190, 168), 9, P.metal);
      thigh(at(hip, 2, 0), V(186, 194), 1); shin(V(186, 194), V(188, 231), 1); torso(hip, sh, rad(14));
      line(at(sh, 25, 30), at(sh, 62, 66), 15, P.pad); upper(sh, e); mus(sh, e, .5, 5, 16, 6 + 1.5 * k, .3 + .7 * k); thigh(hip, V(184, 198)); shin(V(184, 198), V(178, 232)); fore(e, h); bell(h); circ(h, 5, P.body);
    } };
  S.x7 = { cam: 'Vista de frente', work: 'Trapecio', t: [.9, 1.8], txt: ['Sube los hombros hacia las orejas', 'Baja despacio, brazos relajados'],
    draw(k) {
      floor(); shade(180, 48); const X = 180, sy = 80 - 11 * k; front(sy);
      for (const s of [-1, 1]) { const f = .3 + .7 * k; c.globalAlpha = f; c.fillStyle = P.mus; c.beginPath(); c.moveTo(X + 6 * s, 61); c.quadraticCurveTo(X + 12 * s, sy - 9, X + 30 * s, sy - 4); c.quadraticCurveTo(X + 16 * s, sy + 5, X + 5 * s, sy + 1); c.fill(); c.globalAlpha = 1;
        const sh = V(X + 32 * s, sy + 3), e = D(sh, 38, 8 * s), h = D(e, 36, 3 * s); upper(sh, e); fore(e, h); bell(h); circ(h, 5, P.body); }
      for (const s of [-1, 1]) { c.globalAlpha = .7 * k; line(V(X + 62 * s, 96), V(X + 62 * s, 74), 3, P.mus); line(V(X + 62 * s, 74), V(X + 57 * s, 81), 3, P.mus); line(V(X + 62 * s, 74), V(X + 67 * s, 81), 3, P.mus); c.globalAlpha = 1; }
    } };

  // ---------- JUEVES ----------
  S.j1 = { cam: 'Vista de lado', work: 'Cuádriceps y glúteo', t: [2.6, 1.3], txt: ['Baja controlando, espalda pegada', 'Empuja sin bloquear las rodillas'],
    draw(k) {
      floor(); shade(180, 110); const hip = V(128, 200), sh = V(74, 152), g = V(.76, -.65), d = mix(113, 66, k), an = V(hip.x + g.x * d, hip.y + g.y * d - 6 * k), kn = joint(hip, an, 60, 60, -1);
      line(V(128, 236), V(314, 77), 7, P.metal2); line(V(300, 88), V(300, 244), 8, P.metal2); box(90, 239, 226, 7, 2, P.metal2);
      line(V(46, 146), V(118, 216), 13, P.pad); line(V(118, 219), V(150, 222), 12, P.pad); line(V(92, 200), V(92, 242), 8, P.metal);
      const n = V(.65, .76), f = V(an.x + g.x * 13, an.y + g.y * 13), q = V(f.x + g.x * 24, f.y + g.y * 24); // plataforma y discos
      line(V(f.x + g.x * 6 - n.x * 40, f.y + g.y * 6 - n.y * 40), V(f.x + g.x * 6 + n.x * 26, f.y + g.y * 6 + n.y * 26), 9, P.metal); circ(at(q, 2, 6), 24, P.pad); circ(at(q, 2, 6), 17, P.mus); circ(at(q, 2, 6), 6, P.metal2);
      thigh(at(hip, 2, -3), at(kn, 5, -4), 1); shin(at(kn, 5, -4), at(an, 4, -3), 1, -131); torso(hip, sh, rad(-40)); const el = at(sh, 26, 34), h = V(138, 205); thigh(hip, kn); mus(hip, kn, .55, k > -1 ? -7 : 7, 23, 7, .4 + .6 * k); mus(hip, kn, .02, 7, 12, 10, .3 + .6 * k); shin(kn, an, 0, -131);
      upper(sh, el); fore(el, h); line(V(138, 196), V(138, 216), 6, P.metal); fist(h);
    } };
  S.j3 = { cam: 'Vista de lado', work: 'Cuádriceps', t: [1.2, 2.4], txt: ['Estira las rodillas', 'Baja despacio'],
    draw(k) {
      floor(); shade(180, 80); const hip = V(136, 172), sh = U(hip, 72, -10), kn = V(195, 170), g = mix(-14, 84, k), an = D(kn, 58, g), r = D(kn, 48, g);
      line(at(sh, -23, -6), at(hip, -25, 8), 13, P.pad); box(118, 190, 78, 13, 6, P.pad); box(146, 202, 11, 42, 1, P.metal); box(110, 239, 100, 7, 2, P.metal2);
      thigh(at(hip, 2, -2), at(kn, 4, -2), 1); shin(at(kn, 4, -2), at(an, 4, -2), 1, -g * .85); torso(hip, sh, 0); thigh(hip, kn); mus(hip, kn, .55, -7, 24, 7, .3 + .7 * k); const q = at(kn, 0, 4); line(q, D(q, 46, g), 6, P.metal); circ(q, 7, P.metal);
      shin(kn, an, 0, -g * .85); circ(V(r.x + 13 * Math.cos(rad(g)), r.y - 13 * Math.sin(rad(g))), 8, P.pad); const e = D(sh, 41, -12), h = V(140, 190); upper(sh, e); fore(e, h); line(at(h, 0, -8), at(h, 0, 10), 5, P.metal); fist(h);
    } };
  S.j4 = { cam: 'Vista de lado, sentado', work: 'Femoral', t: [1.2, 2.6], txt: ['Lleva los talones hacia abajo y atrás', 'Vuelve despacio hasta casi estirar'],
    draw(k) {
      floor(); shade(180, 80); const hip = V(136, 172), sh = U(hip, 72, -14), kn = V(196, 170), g = mix(82, -26, k), an = D(kn, 58, g), r = D(kn, 47, g), back = rad(g);
      line(at(sh, -23, -6), at(hip, -25, 8), 13, P.pad); box(116, 190, 66, 13, 6, P.pad); box(128, 202, 11, 42, 1, P.metal); box(100, 239, 150, 7, 2, P.metal2); line(V(222, 240), V(222, 128), 8, P.metal2);
      thigh(at(hip, 2, -2), at(kn, 4, -2), 1); shin(at(kn, 4, -2), at(an, 4, -2), 1, -g * .85); torso(hip, sh, 0); thigh(hip, kn); mus(hip, kn, .52, 8, 24, 7, .3 + .7 * k);
      const q = at(kn, 0, 4); line(q, D(q, 46, g), 6, P.metal); circ(q, 7, P.metal); shin(kn, an, 0, -g * .85); circ(V(r.x - 15 * Math.cos(back), r.y + 15 * Math.sin(back)), 8, P.pad);
      line(V(222, 130), V(178, 140), 6, P.metal); box(162, 138, 34, 13, 6, P.pad); // apoyo que sujeta los muslos
      const h = V(176, 134), e = joint(sh, h, 41, 39, 1); upper(sh, e); fore(e, h); fist(h);
    } };
  S.j5 = { cam: 'Vista de lado, de pie', work: 'Gemelo', t: [1, 2.2], txt: ['Sube los talones todo lo que puedas', 'Baja despacio y estira'],
    draw(k) {
      floor(); shade(190, 64); zoom(.84, 180, 246, () => { const an = V(172, mix(217, 204, k)), kn = V(174, an.y - 59), hip = V(170, an.y - 118), sh = U(hip, 72, 2), ang = mix(-10, 24, k), top = sh.y - 11;
        tower(276, 0); box(140, 239, 150, 7, 2, P.metal2); box(180, 226, 52, 18, 2, P.metal); line(V(276, 58), V(sh.x + 6, top), 8, P.metal); circ(V(276, 58), 8, P.metal); const w = V(mix(276, sh.x, .42), mix(58, top, .42)); circ(w, 19, P.pad); circ(w, 13, P.mus); circ(w, 5, P.metal2);
        thigh(at(hip, 3, 0), at(kn, 5, 0), 1); shin(at(kn, 5, 0), at(an, 5, 0), 1, ang); const h = V(sh.x + 34, top + 22), h2 = at(h, 4, -2), e2 = joint(at(sh, 3, 0), h2, 41, 39, 1); upper(at(sh, 3, 0), e2, 1); fore(e2, h2, 1);
        torso(hip, sh, 0); thigh(hip, kn); shin(kn, an, 0, ang); mus(kn, an, .34, 5, 19, 7.5, .3 + .7 * k); box(sh.x - 13, top - 5, 32, 11, 5, P.pad); line(V(h.x, top - 2), V(h.x, h.y + 6), 5, P.metal);
        const e = joint(sh, h, 41, 39, 1); upper(sh, e); fore(e, h); fist(h); });
    } };
  S.j6 = { cam: 'Vista de lado', work: 'Abdominales', t: [1.1, 2], txt: ['Despega los hombros, lumbar en el suelo', 'Baja despacio'], draw: k => crunch(k, 0) };
  function crunch(k, disc) { // disc: con un disco abrazado al pecho
      floor(); box(48, 240, 250, 7, 3, P.cloth); const hip = V(196, 222), mid = V(158, 223), g = mix(1, 40, k), sh = V(mid.x - 36 * Math.cos(rad(g)), mid.y - 36 * Math.sin(rad(g)) + 1), kn = V(236, 176), an = V(268, 226);
      thigh(at(hip, 2, -2), at(kn, 6, -1), 1); shin(at(kn, 6, -1), at(an, 7, 0), 1); const a = rad(180 + g + 8), hd = V(sh.x + 30 * Math.cos(a), sh.y + 30 * Math.sin(a)); limb(sh, V(sh.x + 15 * Math.cos(a), sh.y + 15 * Math.sin(a)), 10, 9, 9, 8, P.body); head(hd, 14, rad(-88 + g));
      limb(hip, mid, 15, 15, 15, 15, P.body, P.hi); limb(mid, sh, 15, 16, 16, 15, P.body, P.hi); mus(hip, mid, .5, 8, 21, 6, .3 + .7 * k); mus(mid, sh, .3, 9, 15, 6, .3 + .7 * k); thigh(hip, kn); shin(kn, an);
      const u = rad(g), e = V(sh.x + 32 * Math.cos(u) + 5 * Math.sin(u), sh.y + 32 * Math.sin(u) - 5 * Math.cos(u)), h = V(sh.x + 6 * Math.cos(u) + 21 * Math.sin(u), sh.y + 6 * Math.sin(u) - 21 * Math.cos(u)); if (disc) { const q = V(mix(h.x, mid.x, .12), mix(h.y, mid.y, .12)); c.save(); c.translate(q.x, q.y); c.rotate(rad(g)); box(-24, -6, 48, 12, 5, P.pad); box(-9, -9, 18, 5, 2, P.metal); c.restore(); }
      upper(sh, e); fore(e, h); fist(h);
  }
  S.j7 = { cam: 'Vista de lado', work: 'Abdominales y flexores de cadera', t: [1.2, 2.2], txt: ['Sube las rodillas hacia el pecho', 'Baja despacio, sin balanceo'], draw: k => raise(k, 0) };
  function raise(k, lv) { // lv 0: rodillas; 1: piernas semiestiradas; 2: estiradas
      floor(); shade(150, 60); zoom(.9, 170, 246, () => { const hip = V(162, 132), sh = U(hip, 72, 2), g = mix(4, [108, 98, 90][lv], k), kn = D(hip, 58, g), an = D(kn, 56, lv ? mix(0, [0, 62, 86][lv], k) : mix(-6, 8, k)), e = D(sh, 40, 4), h = at(e, 40, -2);
        box(118, 20, 10, 226, 2, P.metal2); box(98, 239, 120, 7, 2, P.metal2); box(130, 44, 13, 92, 6, P.pad); line(V(124, 118), V(214, 118), 6, P.metal2);
        thigh(at(hip, 3, 0), at(kn, 6, -2), 1); shin(at(kn, 6, -2), at(an, 6, -2), 1, 14); torso(hip, sh, 0); thigh(hip, kn); mus(hip, sh, .3, 9, 17, 6.5, .3 + .7 * k); mus(hip, kn, .12, -6, 11, 7, .15 + .5 * k); shin(kn, an, 0, 14);
        box(e.x - 12, e.y + 8, 58, 12, 5, P.pad); line(at(h, 4, 14), at(h, 4, -12), 6, P.metal); upper(sh, e); fore(e, h); fist(at(h, 3, 0)); });
  }
  S.j72 = { cam: 'Vista de lado', work: 'Abdominales y flexores de cadera', t: [1.3, 2.4], txt: ['Sube las piernas, rodillas algo dobladas', 'Baja despacio, sin balanceo'], draw: k => raise(k, 1) };
  S.j73 = { cam: 'Vista de lado', work: 'Abdominales y flexores de cadera', t: [1.4, 2.6], txt: ['Sube las piernas estiradas a la horizontal', 'Baja despacio, sin balanceo'], draw: k => raise(k, 2) };
  S.j62 = S.s82 = { cam: 'Vista de lado', work: 'Abdominales', t: [1.1, 2], txt: ['Abraza el disco y despega los hombros', 'Baja despacio'], draw: k => crunch(k, 1) };

  // ---------- SÁBADO ----------
  S.s3 = { cam: 'Vista de lado', work: 'Espalda alta y hombro posterior', t: [1.2, 2.4], txt: ['Tira al pecho con los codos abiertos', 'Estira despacio, espalda recta'], draw: k => row(k, 1) };
  S.s4 = { cam: 'Vista de frente', work: 'Pecho, sobre todo la parte baja', t: [1.3, 2.5], txt: ['Junta las manos abajo y delante', 'Abre despacio, codos algo doblados'],
    draw(k) {
      floor(); shade(180, 48); const X = 180, sy = 80; for (const s of [-1, 1]) { tower(X + 162 * s, 0); pulley(V(X + 150 * s, 22)); } front(sy); pecs(sy, .25 + .75 * k);
      for (const s of [-1, 1]) { const sh = V(X + 32 * s, sy + 4), e = D(sh, mix(38, 33, k), mix(98, 16, k) * s), h = D(e, mix(36, 33, k), mix(118, -46, k) * s); cable(V(X + 150 * s, 22), h); upper(sh, e); mus(sh, e, .03, 0, 10, 9, .2 + .3 * k); fore(e, h); line(at(h, -5, -5 * s), at(h, 5, 5 * s), 5, P.pad); fist(h); }
    } };
  S.s5 = { cam: 'Vista de lado', work: 'Dorsal', t: [1.3, 2.5], txt: ['Baja la barra a los muslos, brazos rectos', 'Sube despacio y estira'],
    draw(k) {
      floor(); shade(178, 48); zoom(.84, 165, 246, () => { const p = V(272, -22); tower(290); pulley(p); const g = mix(122, 17, k); const sh = stand(20, s => { const e = D(at(s, 3, 0), 41, g + 1), h = D(e, 38, g + 7); upper(at(s, 3, 0), e, 1); fore(e, h, 1); });
        const e = D(sh, 41, g - 3), h = D(e, 39, g + 6); mus(V(170, 115), sh, .58, -4, 24, 10, .3 + .7 * k); cable(p, h); upper(sh, e); mus(sh, e, .5, 5, 13, 4, .1 + .3 * k); fore(e, h); circ(h, 9, P.metal); fist(h); });
    } };
  S.s6 = { cam: 'Vista de lado', work: 'Hombro posterior y espalda alta', t: [1.2, 2.2], txt: ['Lleva la cuerda a la cara, codos altos', 'Estira despacio'],
    draw(k) {
      floor(); shade(172, 48); zoom(.9, 150, 246, () => { const p = V(318, 20); tower(334); pulley(p); const arms = (s, far) => { const h = mixV(at(s, 78, -14), at(s, 12, -29), k), e = mixV(at(s, 40, -5), at(s, -20, -9), k); return [e, h]; };
        c.save(); c.translate(-26, 0); const sh = stand(-3, s => { const [e, h] = arms(at(s, 4, -2)); upper(at(s, 4, 0), e, 1); fore(e, h, 1); }, 10), [e, h] = arms(sh), q = at(h, mix(16, 26, k), mix(-2, 2, k)); cable(V(344, 20), q); line(q, at(h, -3, 6), 4.5, P.metal2); line(q, at(h, -2, -7), 4.5, P.metal2);
        mus(V(170, 115), sh, .84, -8, 13, 7, .2 + .6 * k); upper(sh, e); mus(sh, e, .1, 2, 12, 9, .3 + .7 * k); fore(e, h); fist(h); c.restore(); });
    } };
  S.s8 = S.j6;

  // ---------- DOMINGO ----------
  function curl(k, kind) { // curl de pie, de lado
    floor(); shade(180, 46); zoom(.91, 172, 246, () => { const g = mix(8, kind === 'inv' ? 124 : 136, k), far = s => { const e = at(s, 3, 40), h = D(e, 38, g + 2); upper(s, e, 1); fore(e, h, 1); if (kind === 'mar') bellLong(at(h, 5, -2), 90 - g - 90); }, rest = s => { const e = D(s, 40, 8), h = D(e, 37, 14); upper(s, e, 1); fore(e, h, 1); };
      const sh = stand(2, kind === 'uni' ? rest : far), e = at(sh, -2, 41), h = D(e, 39, g); upper(sh, e); if (kind !== 'inv') mus(sh, e, .5, -5, 16, 6 + 1.5 * k, .3 + .7 * k); else mus(sh, e, .55, -4, 13, 4.5, .1 + .35 * k); fore(e, h); if (kind !== 'bar') mus(e, h, .3, -3, 14, 5, .3 + .7 * k);
      kind === 'mar' ? bellLong(h, -g) : kind === 'uni' ? (bell(h), circ(h, 5, P.body)) : plateEnd(h, 19); });
  }
  S.d2 = { cam: 'Vista de lado', work: 'Bíceps', t: [1.2, 2.4], txt: ['Sube con los codos quietos', 'Baja despacio, sin balanceo'], draw: k => curl(k, 'bar') };
  S.d9 = { cam: 'Vista de lado, un brazo', work: 'Bíceps', t: [1.2, 2.4], txt: ['Sube con el codo quieto', 'Baja despacio, sin balanceo'], draw: k => curl(k, 'uni') };
  S.d10 = S.m7;
  S.d3 = { cam: 'Vista de lado', work: 'Tríceps', t: [1.2, 2.2], txt: ['Estira los codos y separa la cuerda', 'Sube despacio, codos pegados'], draw: k => push(k, 1) };
  S.d4 = { cam: 'Vista de lado', work: 'Bíceps y antebrazo', t: [1.2, 2.4], txt: ['Sube con las palmas enfrentadas', 'Baja despacio, sin balanceo'], draw: k => curl(k, 'mar') };
  S.d5 = { cam: 'Vista de lado', work: 'Antebrazo y bíceps', t: [1.2, 2.4], txt: ['Sube con las palmas hacia abajo', 'Baja despacio, muñeca recta'], draw: k => curl(k, 'inv') };
  S.d6 = { cam: 'Vista de lado', work: 'Antebrazo', t: [.9, 1.8], txt: ['Sube doblando solo la muñeca', 'Baja despacio y estira'],
    draw(k) {
      floor(); zoom(1.32, 150, 246, () => { shade(150, 74); const hip = V(98, 188), sh = U(hip, 66, 24), kn = V(156, 186), an = V(160, 232), e = V(116, 164), w = V(166, 167), g = mix(48, 142, k), h = D(w, 11, g);
        box(66, 204, 70, 11, 5, P.pad); box(88, 214, 9, 30, 1, P.metal); box(116, 214, 9, 30, 1, P.metal); thigh(at(hip, 2, -2), at(kn, 4, -2), 1); shin(at(kn, 4, -2), at(an, 6, -2), 1); torso(hip, sh, rad(50)); thigh(hip, kn); shin(kn, an);
        upper(sh, e); limb(e, w, 8, 9, 9, 5.5, P.body, P.hi); mus(e, w, .36, -2, 17, 5.5, .3 + .7 * k); limb(w, h, 5.5, 6, 6, 6, P.body); const q = D(w, 15, g); circ(at(q, 0, 0), 11, P.pad); circ(q, 6, P.metal); circ(q, 3, P.metal2); });
    } };
  let flip = false; // alterna el lado en cada repetición
  S.d8 = { cam: 'Vista de frente', work: 'Oblicuos y abdominales', alt: 1, t: [1.2, 2.2], txt: ['Sube las rodillas hacia un lado', 'Baja despacio y cambia de lado'], draw: k => side(k, 0) };
  S.d82 = { cam: 'Vista de frente', work: 'Oblicuos y abdominales', alt: 1, t: [1.3, 2.4], txt: ['Sube las piernas hacia un lado', 'Baja despacio y cambia de lado'], draw: k => side(k, 1) };
  function side(k, lv) {
      floor(); shade(180, 70); zoom(.9, 180, 246, () => { const X = 180, sy = 62, m = flip ? -1 : 1, q = k * m, hy = 132;
        for (const s of [-1, 1]) { box(X + 74 * s - 5, 96, 10, 150, 2, P.metal2); box(X + 74 * s - 24, 239, 48, 7, 2, P.metal2); } box(X - 80, 150, 160, 7, 2, P.metal2); box(X - 26, 40, 52, 96, 8, P.pad);
        trunk(X, sy, hy + 2, 31, 22, 25); chestLines(sy); faceF(V(X, sy - 31));
        for (const s of [-1, 1]) mus(V(X + 23 * s, sy + 36), V(X + (19 + 3 * k) * s, hy - 14), .5, 0, 17, 7, s === m ? .3 + .7 * k : .15 + .15 * k);
        for (const s of [-1, 1]) mus(V(X + 6 * s, sy + 32), V(X + 6 * s, hy - 16), .5, 0, 18, 5.5, .15 + .45 * k);
        box(X - 26 + 3 * q, hy - 14, 52, 20, 7, P.cloth);
        for (const s of (m > 0 ? [-1, 1] : [1, -1])) { const h = V(X + 13 * s + 2 * q, hy), kn = V(X + mix(15 * s, 12 * s + 46 * m, k), hy + mix(56, -2, k)), an = V(kn.x + mix(1 * s, (lv ? 34 : -5) * m, k), kn.y + mix(48, lv ? 26 : 47, k));
          limb(kn, an, 10, 11, 11, 6, P.body, P.hi); limb(h, kn, 15, 16, 16, mix(11, 14, k), P.cloth); box(an.x - 9, an.y - 2, 18, 15, 5, P.shoe); }
        for (const s of [-1, 1]) { const sh = V(X + 31 * s, sy + 3), e = V(X + 56 * s, sy + 33); box(X + 74 * s - 26, sy + 40, 46, 12, 5, P.pad); upper(sh, e); limb(e, V(X + 74 * s, sy + 32), 8, 9, 9, 7, P.body, P.hi); line(V(X + 78 * s, sy + 40), V(X + 78 * s, sy + 16), 6, P.metal); fist(V(X + 78 * s, sy + 27)); }
      });
  }

  // ---------- Pestaña «Agarre»: manos y accesorio vistos por quien entrena ----------
  // Una mano centrada en p, con el mango a lo largo del eje x girado `turn` grados. s = -1 izquierda, 1 derecha.
  function palm(p, s, kind, turn = 0) {
    const g = rad(turn), rot = (x, y) => V(p.x + x * Math.cos(g) - y * Math.sin(g), p.y + x * Math.sin(g) + y * Math.cos(g));
    const w = kind === 'n' ? V(p.x + 34 * s, p.y + 40) : rot(3 * s, 44), el = kind === 'n' ? V(p.x + 78 * s, p.y + 96) : V(p.x + 24 * s, 236);
    limb(w, el, 12, 17, 17, 18, P.body); limb(kind === 'n' ? V(p.x + 6 * s, p.y + 6) : rot(0, 14), w, 17, 16, 16, 12, P.body);
    c.save(); c.translate(p.x, p.y); c.rotate(g); c.lineCap = 'round';
    const fing = (x, y, h, col) => { box(x, y, 11, h, 5.5, col); c.strokeStyle = P.far; c.lineWidth = 1.3; c.beginPath(); c.roundRect(x, y, 11, h, 5.5); c.stroke(); };
    if (kind === 'p') { // dorso: se ven los nudillos, el pulgar pasa por debajo hacia dentro
      line(V(-20 * s, 16), V(-27 * s, 9), 11, P.far); box(-23, -13, 46, 44, 13, P.body);
      for (let i = 0; i < 4; i++) { fing(-23 + i * 11.6, -17, 17, P.body); c.strokeStyle = P.far; c.lineWidth = 2; c.beginPath(); c.arc(-17.500 + i * 11.6, 5, 4, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    } else if (kind === 's') { // palma: los dedos se cierran hacia ti y el pulgar queda por fuera
      box(-23, -4, 46, 36, 13, P.hi); for (let i = 0; i < 4; i++) fing(-23 + i * 11.6, -15, 30, P.body);
      line(V(24 * s, 20), V(27 * s, 1), 11, P.body); line(V(27 * s, 1), V(15 * s, -4), 10, P.body);
    } else { // neutro: mango vertical, pulgar arriba, dedos cerrados hacia dentro
      c.rotate(-g); box(-17, -20, 34, 46, 12, P.body); for (let i = 0; i < 4; i++) { c.save(); c.translate(-3 * s, -14 + i * 11.4); c.rotate(rad(90)); fing(-5.5, -17, 34, P.body); c.restore(); }
      line(V(13 * s, -14), V(-1 * s, -25), 12, P.body); line(V(-1 * s, -25), V(-10 * s, -23), 11, P.body);
    }
    c.restore();
  }
  // tipo de agarre: [accesorio, mano (p, s, n), separación desde el centro (0 = una mano)]
  const GR = { m1: ['bar', 'p', 92], m2: ['bar', 'p', 92], m3: ['mach', 'n', 62], m4: ['mach', 'n', 78], m5: ['asa', 'n', 0], m6: ['asa', 'n', 0], m7: ['asa', 'p', 0],
    x1: ['wide', 'p', 112], x2: ['mach', 'n', 46], x3: ['tri', 'n', 21], x4: ['mach', 'n', 70], x5: ['asa', 's', 0], x6: ['db', 's', 0], x7: ['db', 'n', 86],
    j1: ['feet'], j8: ['bar', 'p', 74], s1: ['zig', 'n', 88], s2: ['db', 'p', 84, 40], s3: ['bar', 'p', 108], s4: ['asa', 'n', 44], s5: ['bar', 'p', 62], s6: ['rope', 'n', 30],
    d1: ['db', 'n', 86], d2: ['ez', 's', 48], d3: ['rope', 'n', 30], d9: ['db', 's', 0], d10: ['asa', 'n', 0], d4: ['db', 'n', 66], d5: ['ez', 'p', 48], d6: ['db', 's', 72] };
  function gripDraw(id) {
    const [kind, h, d, tw = 0] = GR[id], X = 180, Y = 112;
    if (kind === 'feet') { box(62, 34, 236, 156, 12, P.metal); box(70, 42, 220, 140, 8, P.metal2); c.setLineDash([5, 6]); for (const s of [-1, 1]) line(V(X + 48 * s, 24), V(X + 48 * s, 204), 2, P.mus); c.setLineDash([]);
      for (const s of [-1, 1]) { c.save(); c.translate(X + 48 * s, 112); c.rotate(rad(7 * s)); c.fillStyle = P.shoe; c.beginPath(); c.ellipse(0, -18, 19, 30, 0, 0, 7); c.fill(); box(-14, 0, 28, 46, 13, P.shoe); c.strokeStyle = P.metal; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-10, -30 + i * 9); c.lineTo(10, -30 + i * 9); c.stroke(); } c.restore(); } return; }
    if (d >= 60 || kind === 'ez') { // silueta de hombros para comparar la anchura
      c.globalAlpha = .55; c.fillStyle = P.floor; c.beginPath(); c.arc(X, 34, 21, 0, 7); c.fill(); c.beginPath(); c.moveTo(X - 13, 48); c.quadraticCurveTo(X - 16, 66, X - 58, 72); c.quadraticCurveTo(X - 72, 78, X - 70, 110); c.lineTo(X - 52, 236); c.lineTo(X + 52, 236); c.lineTo(X + 70, 110); c.quadraticCurveTo(X + 72, 78, X + 58, 72); c.quadraticCurveTo(X + 16, 66, X + 13, 48); c.fill(); c.globalAlpha = 1; }
    const hs = d ? [-1, 1] : [1];
    if (kind === 'bar') { line(V(X - 160, Y), V(X + 160, Y), 9, P.metal); if (id === 's3' || id === 's5') { line(V(X, Y), V(X, 0), 2.5, P.pad); box(X - 5, Y - 22, 10, 22, 3, P.metal2); } else for (const s of hs) box(X + 150 * s - 9, Y - 42, 18, 84, 5, P.pad); }
    if (kind === 'wide') { c.strokeStyle = P.metal; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - 158, Y + 16); c.lineTo(X - 78, Y); c.lineTo(X + 78, Y); c.lineTo(X + 158, Y + 16); c.stroke(); }
    if (kind === 'zig') { line(V(X, Y - 66), V(X, 0), 2.5, P.pad); c.strokeStyle = P.pad; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(X + d + 5, Y - 42); c.lineTo(X + d - 2, Y + 40); c.lineTo(X, Y - 54); c.lineTo(X - d + 2, Y + 40); c.lineTo(X - d - 5, Y - 42); c.stroke(); circ(V(X, Y - 60), 7, P.metal2); }
    if (kind === 'tri') { line(V(X, 0), V(X, 34), 2.5, P.pad); c.strokeStyle = P.metal; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X, 36); c.lineTo(X - d - 3, Y - 34); c.lineTo(X - d - 3, Y + 38); c.moveTo(X, 36); c.lineTo(X + d + 3, Y - 34); c.lineTo(X + d + 3, Y + 38); c.stroke(); circ(V(X, 36), 7, P.metal2); }
    if (kind === 'ez') { c.strokeStyle = P.metal; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); [[-150, 0], [-84, 0], [-68, -9], [-28, 9], [0, -7], [28, 9], [68, -9], [84, 0], [150, 0]].forEach(([x, y]) => c.lineTo(X + x, Y + (h === 's' ? y : -y))); c.stroke(); for (const s of hs) box(X + 142 * s - 9, Y - 36, 18, 72, 5, P.pad); }
    if (kind === 'rope') { line(V(X, 0), V(X, 40), 2.5, P.pad); circ(V(X, 40), 7, P.metal2); for (const s of hs) { line(V(X, 44), V(X + d * s, Y + 38), 10, P.metal2); } }
    for (const s of hs) { const p = V(X + d * s, Y);
      const turn = kind === 'ez' ? (h === 's' ? -24 : 24) * s : kind === 'wide' ? 11 * s : tw * s;
      if (kind === 'mach') { line(V(p.x, Y - 46), V(p.x, Y + 40), 9, P.metal); line(V(p.x, Y - 46), V(p.x + 40 * s, Y - 62), 8, P.metal2); }
      if (kind === 'asa') { const top = V(p.x - (d ? 0 : 0), Y - 72), v = h === 'n'; cable(V(d ? X + 150 * s : X, d ? 0 : -4), top); c.strokeStyle = P.pad; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); if (v) { c.moveTo(p.x, Y - 36); c.lineTo(top.x, top.y); c.lineTo(p.x - 26 * s, Y - 30); c.lineTo(p.x - 26 * s, Y + 34); c.lineTo(p.x, Y + 38); } else { c.moveTo(p.x - 36, Y); c.lineTo(top.x, top.y); c.lineTo(p.x + 36, Y); } c.stroke(); circ(top, 6, P.metal2); v ? line(V(p.x, Y - 36), V(p.x, Y + 38), 10, P.metal) : line(V(p.x - 36, Y), V(p.x + 36, Y), 10, P.metal); }
      if (kind === 'db') { c.save(); c.translate(p.x, p.y); c.rotate(rad(h === 'n' ? 90 : turn)); box(-34, -4.500, 68, 9, 3, P.metal); for (const q of [-1, 1]) { box(q * 41 - 10, -23, 20, 46, 5, P.pad); box(q * 52 - 4, -16, 8, 32, 3, P.pad); } c.restore(); }
      palm(p, s, h, turn); }
    if (d >= 60 && h !== 'n' && kind !== 'db') { c.setLineDash([4, 5]); for (const s of [-1, 1]) line(V(X + 66 * s, 78), V(X + 66 * s, 232), 1.6, P.mus); c.setLineDash([]); }
  }
  // Altura de la polea sobre la postura inicial del propio ejercicio
  const LV = { m5: 'Abajo', m6: 'Pecho', m7: 'Arriba', x3: 'Abdomen', x5: 'Abajo', s1: 'Arriba', s3: 'Pecho', s4: 'Arriba', s5: 'Arriba', s6: 'Cara', d3: 'Arriba', d10: 'Arriba' };
  function heightDraw(id) {
    seen = []; S[id].draw(id === 's6' || id === 'x3' || id === 's3' ? .9 : .15); const u = c.canvas.width / 360, q = id === 's1' ? [V(180, 12)] : seen.map(p => V(p.x / u, p.y / u)); seen = null;
    c.globalAlpha = .9; c.setLineDash([6, 6]); line(V(8, q[0].y), V(352, q[0].y), 2, P.mus); c.setLineDash([]); c.globalAlpha = 1;
    for (const p of q) { c.strokeStyle = P.mus; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.stroke(); }
    c.font = '700 17px "Barlow Condensed",system-ui'; const t = LV[id], w = c.measureText(t).width + 18, x = q.length > 1 ? 180 : id === 'x3' || id === 's3' ? 238 : q[0].x > 200 ? 60 : q[0].x < 120 ? 300 : 290, y = Math.min(Math.max(q[0].y, 18), 232) - (id === 'x3' || id === 's3' ? 24 : 0);
    box(x - w / 2, y - 13, w, 26, 8, P.mus); c.fillStyle = '#17191c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1);
  }

  let live = []; const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  function paint(cv, id, k, mode) {
    const w = cv.clientWidth, R = mode === 'grip' ? .64 : .75, d = Math.min(devicePixelRatio || 1, 2.5); if (!w) return;
    const W = Math.round(w * d), H = Math.round(w * R * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    c = cv.getContext('2d'); P = isDark() ? DARK : LIGHT; c.setTransform(W / 360, 0, 0, W / 360, 0, 0); c.globalAlpha = 1; c.fillStyle = P.bg; c.fillRect(0, 0, 360, 270); mode === 'grip' ? gripDraw(id) : mode === 'height' ? heightDraw(id) : S[id].draw(k);
  }
  const HOLD = .35;
  function step(o, dt) {
    const [a, b] = S[o.id].t, H2 = S[o.id].hold || HOLD, T = HOLD + H2 + a + b; if (o.play && (o.t += dt * o.speed) >= T) { o.t %= T; o.flip = !o.flip; } flip = !!(S[o.id].alt && o.flip);
    let t = o.t, k, ph;
    if (t < HOLD) { k = 0; ph = 0; } else if ((t -= HOLD) < a) { k = ease(t / a); ph = 0; } else if ((t -= a) < H2) { k = 1; ph = 1; } else { k = 1 - ease((t - H2) / b); ph = 1; }
    paint(o.cv, o.id, k); flip = false; if (o.cap && o.ph !== ph) { o.ph = ph; o.cap.textContent = S[o.id].txt[ph]; }
  }
  let last = 0, run = false;
  function loop(n) { const dt = Math.min(.05, (n - last) / 1000); last = n; live = live.filter(o => o.cv.isConnected); live.forEach(o => step(o, dt)); if (live.length) requestAnimationFrame(loop); else run = false; }
  for (const [a, b] of [['d1', 'm5'], ['m2', 's2'], ['d9', 'x6'], ['s3', 'x3']]) for (const o of [S, GR, LV]) { if (o[b] !== undefined) o[a] = o[b]; else delete o[a]; }
  return {
    scenes: S, has: id => id in S, paint, hasGrip: id => id in GR,
    add(cv, id, cap) { const o = { cv, id, cap, t: quiet.matches ? 1.2 : 0, play: !quiet.matches, speed: 1 }; live.push(o); if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } return o; }
  };
})();
