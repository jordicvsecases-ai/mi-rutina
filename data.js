// La rutina. Los id (m1, x1...) enlazan con el historial guardado: no cambiarlos.
// warm: [fracción del peso de la 1.ª serie, reps] o [texto, reps]. sets: [mín, máx] por serie.
const R3 = (a, b, n = 3) => Array.from({ length: n }, () => [a, b]);
const DAYS = [
  { id: 'm', wd: 2, name: 'Martes', focus: 'Pecho, hombro y tríceps', cuff: 1 },
  { id: 'x', wd: 3, name: 'Miércoles', focus: 'Espalda y bíceps' },
  { id: 'j', wd: 4, name: 'Jueves', focus: 'Pierna y abs' },
  { id: 's', wd: 6, name: 'Sábado', focus: 'Espalda y pecho', cuff: 1 },
  { id: 'd', wd: 0, name: 'Domingo', focus: 'Hombro, brazos, antebrazo y abs', cuff: 1 }
];
// u: kg | ayuda (kg que quita la máquina) | reps (sin peso) | seg
const EX = {
  m1: { n: 'Press banca con barra', g: 'Prono, algo más ancho que los hombros', warm: [[.6, 6], [.8, 3]], min: 20, sets: [[4, 6], [6, 8], [8, 10]], r: 180, t: 'PI', u: 'kg', bar: 20, note: 'Usa topes de seguridad o pide ayuda en la serie pesada. Si en la primera no llegas a 4 limpias, baja un poco el peso.' },
  m2: { n: 'Press inclinado en Smith (30º)', g: 'Prono, algo más ancho que los hombros', warm: [[.6, 6]], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg' },
  m3: { n: 'Pec deck', g: 'Neutro', warm: [], sets: R3(10, 12), r: 90, t: 'MP', u: 'kg' },
  m4: { n: 'Press de hombros en máquina', g: 'Neutro si lo hay', warm: [[.5, 10]], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg' },
  m5: { n: 'Elevación lateral en polea', g: 'Neutro', side: 1, warm: [[.5, 10]], sets: R3(12, 15), r: 60, t: 'MP', u: 'kg' },
  m6: { n: 'Tríceps sobre la cabeza en polea', g: 'Neutro', side: 1, warm: [], sets: R3(10, 12), r: 60, t: 'MP', u: 'kg' },
  m7: { n: 'Extensión de tríceps en polea', g: 'Prono', side: 1, warm: [], sets: R3(12, 15, 2), r: 60, t: 'MP', u: 'kg' },
  x1: { n: 'Dominada asistida en máquina', g: 'El más abierto de la máquina', warm: [['Con mucha ayuda', 8]], sets: [[4, 6], [6, 8], [8, 10]], r: 180, t: 'PI', u: 'ayuda', note: 'La primera serie es la que lleva menos ayuda.' },
  x2: { n: 'Remo en máquina Row, pecho apoyado', g: 'Neutro, codos pegados', warm: [[.6, 8]], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg', per: 1, note: 'Va con discos: apunta los kilos de un lado.' },
  x3: { n: 'Remo sentado en polea', g: 'Neutro cerrado', warm: [], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg' },
  x4: { n: 'Aperturas inversas en pec deck', g: 'Neutro', warm: [], sets: R3(12, 15), r: 90, t: 'MP', u: 'kg' },
  x5: { n: 'Curl Bayesian en polea baja', g: 'Supino', side: 1, warm: [[.5, 10]], sets: R3(10, 12), r: 60, t: 'MP', u: 'kg' },
  x6: { n: 'Curl predicador con mancuerna', g: 'Supino', side: 1, warm: [], sets: R3(10, 12, 2), r: 60, t: 'MP', u: 'kg' },
  x7: { n: 'Encogimientos con mancuernas', g: 'Neutro', warm: [], sets: R3(10, 12, 2), r: 90, t: 'MP', u: 'kg' },
  j1: { n: 'Prensa', g: 'Pies a la anchura de los hombros', gl: 'Posición', leg: 1, warm: [[.6, 6], [.8, 3]], sets: R3(8, 10), r: 150, t: 'MP', u: 'kg', per: 1, note: 'Apunta los kilos de discos de un lado.' },
  j8: { n: 'Peso muerto rumano con barra', g: 'Prono, espalda recta', leg: 1, warm: [[.5, 8]], min: 20, sets: R3(8, 10), r: 120, t: 'MP', u: 'kg', bar: 20 },
  j3: { n: 'Extensión de cuádriceps', leg: 1, warm: [], sets: R3(12, 15, 2), r: 90, t: 'MP', u: 'kg' },
  j4: { n: 'Curl femoral', g: 'Sentado', gl: 'Posición', leg: 1, warm: [[.5, 10]], sets: R3(10, 12, 2), r: 90, t: 'MP', u: 'kg' },
  j5: { n: 'Gemelo en máquina', g: 'De pie', gl: 'Posición', leg: 1, warm: [], sets: R3(10, 15), r: 60, t: 'MP', u: 'kg' },
  j6: { n: 'Crunch en el suelo (esterilla)', g: 'Manos cruzadas sobre el pecho', gl: 'Posición', warm: [], sets: R3(12, 20, 4), r: 60, u: 'reps' },
  j7: { n: 'Elevación de rodillas', g: 'Antebrazos apoyados', gl: 'Posición', warm: [], sets: R3(8, 15), r: 60, u: 'reps' },
  s1: { n: 'Jalón al pecho', g: 'Neutro, barra en zigzag', warm: [[.5, 10]], sets: [[6, 8], [8, 10], [10, 12]], r: 150, t: 'PI', u: 'kg' },
  s2: { n: 'Press inclinado con mancuernas (15-30º)', g: 'Semineutro', warm: [[.5, 10]], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg' },
  s3: { n: 'Remo sentado en polea', g: 'Prono ancho, codos abiertos', warm: [], sets: R3(10, 12), r: 120, t: 'MP', u: 'kg' },
  s4: { n: 'Cruce de poleas, de arriba abajo', g: 'Neutro', warm: [], sets: R3(12, 15), r: 90, t: 'MP', u: 'kg' },
  s5: { n: 'Jalón con brazos rectos', g: 'Prono', warm: [], sets: R3(12, 15, 2), r: 90, t: 'MP', u: 'kg' },
  s6: { n: 'Face pull', g: 'Neutro, cuerda', warm: [], sets: R3(12, 15), r: 60, t: 'MP', u: 'kg' },
  s8: { n: 'Crunch en el suelo (esterilla)', g: 'Manos cruzadas sobre el pecho', gl: 'Posición', warm: [], sets: R3(12, 20, 2), r: 60, u: 'reps', like: 'j6' },
  d1: { n: 'Elevaciones laterales con mancuernas', g: 'Neutro', warm: [[.5, 12]], sets: R3(12, 15, 4), r: 75, t: 'MP', u: 'kg', st: 1 },
  d9: { n: 'Curl con mancuerna, un brazo', g: 'Supino', side: 1, warm: [[.5, 10]], sets: R3(8, 10), r: 90, t: 'MP', u: 'kg', st: 1, note: 'Empieza por el brazo más flojo y haz con el otro las mismas repeticiones, con el mismo peso.' },
  d10: { n: 'Tríceps en polea, un brazo', g: 'Neutro', side: 1, warm: [[.5, 10]], sets: R3(10, 12, 4), r: 90, t: 'MP', u: 'kg', note: 'Empieza por el brazo más flojo y haz con el otro las mismas repeticiones, con el mismo peso.' },
  d4: { n: 'Curl martillo', g: 'Neutro', warm: [], sets: R3(8, 10, 2), r: 90, t: 'MP', u: 'kg' },
  d5: { n: 'Curl inverso con barra Z', g: 'Prono', warm: [], sets: R3(12, 15, 2), r: 60, t: 'MP', u: 'kg' },
  d6: { n: 'Curl de muñeca', g: 'Supino', warm: [], sets: R3(12, 15), r: 60, t: 'MP', u: 'kg', st: 1 },
  d8: { n: 'Elevación de rodillas hacia los lados', g: 'Antebrazos apoyados', gl: 'Posición', side: 1, warm: [], sets: R3(8, 15), r: 60, u: 'reps', note: 'Una vez a cada lado, alternando. Las repeticiones son de cada lado.' },
  // Versiones más difíciles: la app las propone al progresar y sustituyen a la anterior (up: no salen solas en la rutina).
  j72: { n: 'Elevación de piernas semiestiradas', g: 'Antebrazos apoyados', gl: 'Posición', up: 1, warm: [], sets: R3(8, 15), r: 60, u: 'reps', note: 'Rodillas un poco dobladas todo el rato. Si te balanceas, vuelve a la versión anterior.' },
  j73: { n: 'Elevación de piernas estiradas', g: 'Antebrazos apoyados', gl: 'Posición', up: 1, warm: [], sets: R3(8, 15), r: 60, u: 'reps', note: 'Piernas casi rectas, hasta la horizontal. Sin balanceo.' },
  d82: { n: 'Elevación de piernas semiestiradas hacia los lados', g: 'Antebrazos apoyados', gl: 'Posición', up: 1, side: 1, warm: [], sets: R3(8, 15), r: 60, u: 'reps', note: 'Una vez a cada lado, alternando. Las repeticiones son de cada lado.' },
  j62: { n: 'Crunch en el suelo con disco', g: 'Disco abrazado sobre el pecho', gl: 'Posición', up: 1, warm: [], sets: R3(12, 20, 4), r: 60, t: 'MP', u: 'kg', note: 'Empieza con el disco más ligero que haya.' },
  s82: { n: 'Crunch en el suelo con disco', g: 'Disco abrazado sobre el pecho', gl: 'Posición', up: 1, warm: [], sets: R3(12, 20, 2), r: 60, t: 'MP', u: 'kg', like: 'j62', note: 'Empieza con el disco más ligero que haya.' },
  // Ejercicios que ya no están en la rutina: solo para que el historial antiguo se siga viendo.
  d2: { n: 'Curl con barra Z', g: 'Supino', old: 1, warm: [[.5, 10]], sets: R3(8, 10), r: 90, t: 'MP', u: 'kg' },
  d3: { n: 'Tríceps en polea con cuerda', g: 'Neutro', old: 1, warm: [[.5, 10]], sets: R3(10, 12, 4), r: 90, t: 'MP', u: 'kg' },
  j2: { n: 'Peso muerto rumano con mancuernas', old: 1, leg: 1, warm: [], sets: R3(8, 10), r: 120, t: 'MP', u: 'kg' },
  s7: { n: 'Extensión lumbar en banco', old: 1, warm: [], sets: R3(12, 15, 2), r: 60, t: 'MP', u: 'kg' },
  d7: { n: 'Plancha lateral', old: 1, side: 1, warm: [], sets: R3(30, 45), r: 60, u: 'seg' }
};
// Aquí no van datos personales: tus pesos de partida viven solo en tus datos guardados.
// Fechas de esos puntos de partida. Reps null = solo se sabe el peso.
const BASE_DATES = { s3: '2026-12-26' };
const BASE_DAY = '2026-12-24', BASE_BW = null;
const BASE = {};
// Hasta este día (sin incluirlo) la pierna va a 2 series con peso ligero; los abs no se reducen.
const LEG_LIGHT_UNTIL = '2027-01-07';
const RULES = [
  'Empieza con 5 min de cardio suave. Martes, sábado y domingo, además, 2 x 15 de rotación externa con goma o polea muy ligera (sáltala si molesta).',
  'PI, pirámide invertida: la primera serie es la más pesada y se baja un 10% en cada una. MP: mismo peso en todas las series.',
  '«Por lado»: se descansa tras hacer los dos lados.',
  'El calentamiento va marcado en otro color y no cuenta como trabajo. Se descansa 45 s entre esas series y 1:30 antes de la primera de trabajo.',
  'La primera vez de cada ejercicio eliges tú peso y repeticiones: que te sobren 1 o 2. Desde la segunda, los pone la app.',
  'Haz las repeticiones que te pide la app, sin llegar al fallo. Si en la última serie podías hacer más, pulsa el botón. Corrige el número solo si no has hecho lo que ponía.',
  'Al llegar al máximo de repeticiones en todas las series, la app sube el peso mínimo posible. Si no llegas al mínimo, lo baja un poco.',
  'El entreno dura 80-90 min. Si te pasas, quita una serie del último ejercicio.',
  'Pierna: las dos primeras semanas, 2 series por ejercicio y peso ligero. Los abs no se reducen.',
  'Si un ejercicio duele en el hombro, para y cámbialo, y que lo mire un fisio.'
];
const CM = 'https://commons.wikimedia.org/wiki/', G = 'GeorgeStepanek', B3 = 'CC BY-SA 3.0', B2 = 'CC BY 2.0';
const LIC = { 'CC BY-SA 3.0': 'by-sa/3.0/', 'CC BY-SA 4.0': 'by-sa/4.0/', 'CC BY 2.0': 'by/2.0/', 'CC BY 3.0': 'by/3.0/' };
const CC0 = 'CC0', B4 = 'CC BY-SA 4.0', TE = 'Teemeah', WI = 'Wikideas1';
// Fotos sin gente: [archivo de la app, qué se ve, página en Commons, autor, licencia]
const CRED = [
  ['Press banca', 'File:Bench_press.webp', WI, CC0], ['Máquina Smith', 'File:Smith_machine.webp', WI, CC0], ['Poleas, cuerda y barra recta', 'File:Weight_machine.webp', WI, CC0], ['Banco inclinable', 'File:Weight_benches.webp', WI, CC0],
  ['Multiestación con pec deck', 'File:This_gym_room_showcases_various_workout_machines.jpg', 'Shixart1985', B2], ['Press de hombros y mancuernas', 'File:J%C3%B5usaal.jpg', 'Gustav Ilves', B4],
  ['Dominada asistida, remo y agarre en V', 'File:Multifunctional_cable_and_row_machines_in_a_gym.jpg', 'San Francisco Foghorn', B2], ['Jalón y asas individuales', 'File:SPORTEC%C2%AE_Fitnesscenter.jpg', 'Hausey', B4],
  ['Prensa', 'File:Leg_press_machine.jpg', TE, B4], ['Extensión de cuádriceps', 'File:Leg_extender_machine.jpg', TE, B4], ['Banco predicador', 'File:GymNation_gym_interior_2024.jpg', 'GymNation', B4],
  ['Barra Z', 'File:Curl-Hantel_-_SZ-Hantel.jpg', 'ch ivk', 'CC BY 3.0'], ['Barra olímpica', 'File:Olympic_barbell.jpg', 'Tomáš Pilík', B3]
];
// Foto de la máquina o el material de cada ejercicio. Los que faltan no tienen foto libre o no usan máquina.
const PIC = { m1: 'banca', m2: 'smith', m3: 'pecdeck', m4: 'hombro', m5: 'polea', m6: 'polea', m7: 'polea', x1: 'dominada', x3: 'remo', x5: 'polea', x6: 'scott', x7: 'mancuernas', j1: 'prensa', j8: 'g-olimpica', j3: 'cuadriceps',
  s1: 'jalon', s2: 'banco', s3: 'remo', s4: 'polea', s5: 'polea', s6: 'polea', d1: 'mancuernas', d2: 'barraz', d3: 'polea', d9: 'mancuernas', d10: 'polea', d4: 'mancuernas', d5: 'barraz', d6: 'mancuernas' };
const PNOTE = { m3: 'Es una multiestación: el pec deck son los dos brazos con almohadilla. En tu gimnasio será una máquina aparte.', s1: 'En la foto cuelgan dos asas; tú usas la barra en zigzag de tu gimnasio (mira la pestaña de agarre).', s3: 'En la foto lleva el agarre en V; tú pones la barra larga.', s2: 'Banco inclinable, regulado a 15-30º, y dos mancuernas.', x6: 'Banco predicador, también llamado banco Scott.' };
// Foto del accesorio en la pestaña de agarre
const GPIC = { m1: 'g-olimpica', m4: 'g-hombro', m5: 'g-asa', m6: 'g-asa', m7: 'g-asa', x1: 'g-dominada', x3: 'g-v', x5: 'g-asa', x6: 'mancuernas', x7: 'mancuernas', j8: 'g-olimpica', s1: 'g-zigzag', s2: 'mancuernas', s4: 'g-asa', s5: 'g-recta', s6: 'g-cuerda', d1: 'mancuernas', d2: 'barraz', d3: 'g-cuerda', d9: 'mancuernas', d10: 'g-asa', d4: 'mancuernas', d5: 'barraz', d6: 'mancuernas' };
// Ejercicios de polea: [accesorio que se engancha, altura de la polea]. Orientativo: la rutina original solo fija el agarre.
const CABLE = {
  m5: ['Asa individual', 'Abajo del todo, en el lado contrario al brazo que trabaja'],
  m6: ['Asa individual', 'A la altura del pecho, a tu espalda'],
  m7: ['Asa individual', 'Arriba del todo'],
  x3: ['Agarre en V (triángulo)', 'La fija de la máquina de remo; si se regula, a la altura del abdomen'],
  x5: ['Asa individual', 'Abajo del todo, a tu espalda'],
  s1: ['Barra en zigzag', 'La fija de la máquina, arriba'],
  s3: ['Barra larga', 'La fija de la máquina de remo; si se regula, a la altura del pecho'],
  s4: ['Dos asas individuales', 'Las dos arriba del todo'],
  s5: ['Barra recta corta', 'Arriba del todo'],
  s6: ['Cuerda', 'A la altura de la cara'],
  d3: ['Cuerda', 'Arriba del todo'],
  d10: ['Asa individual', 'Arriba del todo']
};
// Explicación de cada agarre y altura de asiento o manerales en máquinas.
const HOW = { p: 'Prono: ves el dorso de tus manos.', s: 'Supino: ves tus palmas.', n: 'Neutro: pulgares arriba, palmas enfrentadas.' };
const GRIP = {
  m1: ['p', 'Manos algo más abiertas que los hombros (líneas rojas). Pulgar cerrado alrededor de la barra.'], m2: ['p', 'Manos algo más abiertas que los hombros (líneas rojas).'],
  m3: ['n', 'Codos un poco doblados.', 'Asiento: agarres a la altura del pecho'], m4: ['n', 'Si la máquina no tiene agarre neutro, usa el que traiga.', 'Asiento: agarres más o menos a la altura de los hombros'],
  m5: ['n', 'Una sola mano.'], m6: ['n', 'Una sola mano.'], m7: ['p', 'Una sola mano, con la palma hacia el suelo.'],
  x1: ['', 'El más abierto de la máquina. Lo dibujo con las palmas hacia delante, que es lo habitual en el agarre ancho.'], x2: ['n', 'Codos pegados al cuerpo.', 'Asiento: agarres a la altura de la parte baja del pecho. En el tuyo, el 6'],
  x3: ['n', 'Manos juntas.'], x4: ['n', 'Codos un poco doblados.', 'Asiento: agarres a la altura de los hombros'], x5: ['s', 'Una sola mano.'], x6: ['s', 'Una sola mano, por el centro del mango.'], x7: ['n', 'Una mancuerna a cada lado del cuerpo.'],
  j1: ['', 'Pies a la anchura de los hombros (líneas rojas), con toda la planta apoyada.'], j8: ['p', 'Manos algo más abiertas que las piernas. La barra baja rozando los muslos.'],
  s1: ['n', 'Una mano en cada punta de la barra.'], s2: ['', 'Semineutro: a medio camino entre prono y neutro, con las mancuernas en diagonal.', 'Banco: inclinado 15-30º'], s3: ['p', 'Manos más abiertas que los hombros (líneas rojas), codos abiertos.'],
  s4: ['n', 'Un asa en cada mano.'], s5: ['p', 'Manos más o menos a la anchura de los hombros (líneas rojas).'], s6: ['n', 'Una punta de la cuerda en cada mano.'],
  d1: ['n', 'Una mancuerna a cada lado del cuerpo.'], d2: ['s', 'Manos en la parte inclinada de la barra.'], d9: ['s', 'Una sola mano, por el centro del mango.'], d10: ['n', 'Una sola mano, con la palma hacia el cuerpo.'], d3: ['n', 'Una punta de la cuerda en cada mano.'], d4: ['n', 'El mango queda vertical, como un martillo.'],
  d5: ['p', 'Manos en la parte inclinada de la barra.'], d6: ['s', 'Antebrazos apoyados y muñecas por fuera de las rodillas.']
};
// Nombre para buscar cada accesorio: [nombre, otros nombres, en inglés].
const NAME = {
  asa: ['Asa individual', 'agarre en D, estribo, maneral simple', 'D-handle, single stirrup handle'], v: ['Agarre en V', 'triángulo, agarre cerrado, doble D', 'V-bar, close grip row handle'],
  zig: ['Barra en zigzag', 'barra MAG, agarre neutro ancho para jalón', 'MAG grip, wide neutral grip lat pulldown bar'], larga: ['Barra larga', 'barra de jalón, barra de dorsales', 'lat pulldown bar'],
  recta: ['Barra recta corta', 'barra recta para polea', 'straight bar cable attachment'], cuerda: ['Cuerda', 'cuerda de tríceps', 'triceps rope'], olim: ['Barra olímpica', 'barra recta de 20 kg', 'olympic barbell'],
  smith: ['Barra de la multipower', 'máquina Smith, barra guiada', 'Smith machine'], z: ['Barra Z', 'barra EZ', 'EZ curl bar'], man: ['Mancuernas', '', 'dumbbells'], maq: ['Agarre vertical de la máquina', 'agarre neutro', 'neutral grip handles'],
  dom: ['Agarre ancho de la máquina', 'barra de dominadas ancha', 'wide grip pull-up bar']
};
const TOOL = { m1: 'olim', m2: 'smith', m3: 'maq', m4: 'maq', m5: 'asa', m6: 'asa', m7: 'asa', x1: 'dom', x2: 'maq', x3: 'v', x4: 'maq', x5: 'asa', x6: 'man', x7: 'man', j8: 'olim', s1: 'zig', s2: 'man', s3: 'larga', s4: 'asa', s5: 'recta', s6: 'cuerda', d1: 'man', d2: 'z', d3: 'cuerda', d9: 'man', d10: 'asa', d4: 'man', d5: 'z', d6: 'man' };
const HAND = { p: 'agarre prono (overhand grip)', s: 'agarre supino (underhand grip)', n: 'agarre neutro (neutral grip)' };
// Músculos que trabaja cada ejercicio: 1 = principal, .5 = ayuda. Sirve para el mapa muscular.
const MUS = { pecho: 'Pecho', dorsal: 'Dorsal', alta: 'Espalda alta y trapecio', hombro: 'Hombro', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazo', abdomen: 'Abdomen', lumbar: 'Lumbar', gluteo: 'Glúteo', cuadriceps: 'Cuádriceps', femoral: 'Femoral', gemelo: 'Gemelo' };
const WORK = {
  m1: { pecho: 1, triceps: .5, hombro: .5 }, m2: { pecho: 1, triceps: .5, hombro: .5 }, m3: { pecho: 1 }, m4: { hombro: 1, triceps: .5 }, m5: { hombro: 1 }, m6: { triceps: 1 }, m7: { triceps: 1 },
  x1: { dorsal: 1, alta: .5, biceps: .5 }, x2: { dorsal: 1, alta: 1, biceps: .5 }, x3: { dorsal: 1, alta: 1, biceps: .5 }, x4: { hombro: 1, alta: .5 }, x5: { biceps: 1 }, x6: { biceps: 1 }, x7: { alta: 1 },
  j1: { cuadriceps: 1, gluteo: .5 }, j8: { femoral: 1, gluteo: 1, lumbar: .5 }, j2: { femoral: 1, gluteo: 1, lumbar: .5 }, j3: { cuadriceps: 1 }, j4: { femoral: 1 }, j5: { gemelo: 1 }, j6: { abdomen: 1 }, j7: { abdomen: 1 },
  s1: { dorsal: 1, alta: .5, biceps: .5 }, s2: { pecho: 1, triceps: .5, hombro: .5 }, s3: { alta: 1, dorsal: .5, hombro: .5, biceps: .5 }, s4: { pecho: 1 }, s5: { dorsal: 1 }, s6: { hombro: 1, alta: .5 }, s8: { abdomen: 1 }, s7: { lumbar: 1, gluteo: .5, femoral: .5 },
  d1: { hombro: 1 }, d2: { biceps: 1 }, d3: { triceps: 1 }, d9: { biceps: 1 }, d10: { triceps: 1 }, d4: { biceps: 1, antebrazo: .5 }, d5: { antebrazo: 1, biceps: .5 }, d6: { antebrazo: 1 }, d8: { abdomen: 1 }, d82: { abdomen: 1 }, j72: { abdomen: 1 }, j73: { abdomen: 1 }, j62: { abdomen: 1 }, s82: { abdomen: 1 }, d7: { abdomen: 1 }
};
// Niveles: mejora media respecto a tu primera marca en los ejercicios principales de cada músculo.
const LEVELS = [[50, 'Diamante'], [35, 'Platino'], [20, 'Oro'], [10, 'Plata'], [5, 'Bronce'], [-1e9, 'Inicio']];

// Ejercicios repetidos en dos días: comparten historial y progreso. Cada día mantiene sus series y repeticiones.
const GRUPOS = [['m5', 'd1'], ['s2', 'm2'], ['x3', 's3'], ['x6', 'd9'], ['j6', 's8']];
const GR = id => GRUPOS.find(g => g.includes(id)) || [id];
const igual = (id, de) => { // el ejercicio «id» pasa a verse como «de»
  for (const o of [PIC, GRIP, GPIC, CABLE, TOOL, PNOTE, WORK]) { if (o[de] !== undefined) o[id] = o[de]; else delete o[id]; } };
Object.assign(EX.d1, { n: EX.m5.n, g: EX.m5.g, side: 1, note: 'Empieza por el brazo más flojo y haz con el otro las mismas repeticiones, con el mismo peso.' }); delete EX.d1.st; igual('d1', 'm5');
Object.assign(EX.m2, { n: EX.s2.n, g: EX.s2.g }); igual('m2', 's2');
Object.assign(EX.d9, { n: EX.x6.n, g: EX.x6.g }); delete EX.d9.st; igual('d9', 'x6');
Object.assign(EX.s3, { n: EX.x3.n, g: EX.x3.g }); igual('s3', 'x3');
// Pesos que existen de verdad en el gimnasio
const MANCUERNAS = [...Array.from({ length: 10 }, (_, i) => i + 1), ...Array.from({ length: 15 }, (_, i) => 12 + 2 * i)];
const MINIPESAS = Array.from({ length: 25 }, (_, k) => [7 * k, 7 * k + 2.5, 7 * k + 5]).flat(); // placas de 7 y una o dos mini pesas de 2,5
const escalera = id => TOOL[id] === 'man' ? MANCUERNAS : id === 'x1' || id === 'x4' ? MINIPESAS : null;
const cerca = (L, w) => L.reduce((a, v, i) => Math.abs(v - w) < Math.abs(L[a] - w) ? i : a, 0);
