import {T, textura, mundo, estrellas, nave, luces, rayas, rocas, bandera, PUNTOS, ANILLOS} from './escena.js?v=5';
import {MUNDOS, POR} from './datos.js?v=5';
import {HECHOS} from './hechos.js?v=5';
import {sonidos} from './sonido.js?v=5';
const A = window.Astronomy, $ = id => document.getElementById(id), raiz = document.documentElement, LANG = 'es-GT', D = Math.PI / 180, DIA = 864e5, UA = 149597870.7;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, movil = matchMedia('(pointer:coarse),(max-width:600px)'), bajo = matchMedia('(max-height:460px) and (min-aspect-ratio:21/20)');
const sujeta = (x, a, b) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t, suave = t => t * t * t * (t * (t * 6 - 15) + 10), num = (x, d = 0) => x.toLocaleString(LANG, {maximumFractionDigits: d});
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), may = s => s[0].toUpperCase() + s.slice(1);
const guarda = {lee(k, d) { try { return JSON.parse(localStorage.getItem('cosmoexplorer.' + k)) ?? d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem('cosmoexplorer.' + k, JSON.stringify(v)); } catch {} }};

/* ---------- estado ---------- */
const S = {modo: 'inicio', id: 'Earth', t: Date.now(), corre: false, real: 0, luz: false, mision: null, sellos: guarda.lee('pasaporte', {}), peso: guarda.lee('peso', 130), unidad: guarda.lee('unidad', 'lb')};
const son = sonidos(guarda.lee('sonido', true));

/* ---------- astronomía: posiciones verdaderas ---------- */
const E0 = 23.4392911 * D, eje = ([x, y, z]) => new T.Vector3(x, z * Math.cos(E0) - y * Math.sin(E0), -(y * Math.cos(E0) + z * Math.sin(E0))); // ecuatorial J2000 -> escena, con la eclíptica acostada
const vec = v => eje([v.x, v.y, v.z]);
// Ceres no viene en Astronomy Engine: órbita de Kepler con los elementos del 21 de noviembre de 2025 (JD 2461000.5).
const CE = {a: 2.7656157, e: .0795763, i: 10.587887 * D, O: 80.249631 * D, w: 73.299755 * D, M: 231.539733 * D, n: .9856076686 / 2.7656157 ** 1.5 * D, t0: Date.UTC(2025, 10, 21)};
function ceres(t) { const M = CE.M + CE.n * (t - CE.t0) / DIA; let E = M; for (let k = 0; k < 8; k++) E -= (E - CE.e * Math.sin(E) - M) / (1 - CE.e * Math.cos(E)); const x = CE.a * (Math.cos(E) - CE.e), y = CE.a * Math.sqrt(1 - CE.e ** 2) * Math.sin(E), c = Math.cos, z = Math.sin, {O, w, i} = CE;
  return new T.Vector3(x * (c(O) * c(w) - z(O) * z(w) * c(i)) - y * (c(O) * z(w) + z(O) * c(w) * c(i)), x * z(w) * z(i) + y * c(w) * z(i), -(x * (z(O) * c(w) + c(O) * z(w) * c(i)) - y * (z(O) * z(w) - c(O) * c(w) * c(i)))); }
const ejeCeres = t => { const a = 291.418 * D, d = 66.764 * D; return {ra: 291.418 / 15, spin: 170.65 + 952.1532 * (t - Date.UTC(2000, 0, 1, 12)) / DIA, north: {x: Math.cos(d) * Math.cos(a), y: Math.cos(d) * Math.sin(a), z: Math.sin(d)}}; };
const helio = (id, t) => { const f = new Date(t); if (id === 'Ceres') return ceres(t); if (id === 'Sun') return new T.Vector3(); if (id === 'Moon') return vec(A.HelioVector('Earth', f)).add(vec(A.GeoMoon(f))); return vec(A.HelioVector(id, f)); }; // en UA
function giro(id, t) { // cómo está orientado el mundo: polo y meridiano cero
  const e = id === 'Ceres' ? ejeCeres(t) : A.RotationAxis(id, new Date(t)), n = eje([e.north.x, e.north.y, e.north.z]).normalize(), a = (e.ra * 15 + 90) * D, q = eje([Math.cos(a), Math.sin(a), 0]).normalize(), w = e.spin % 360 * D;
  const x = q.clone().multiplyScalar(Math.cos(w)).add(new T.Vector3().crossVectors(n, q).multiplyScalar(Math.sin(w))).normalize(), y = new T.Vector3().crossVectors(n, x);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, y.negate()));
}
const lugar = (lat, lon) => new T.Vector3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D));

/* ---------- escenas ---------- */
const lienzo = $('lienzo'), r3 = new T.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: 'high-performance'}); r3.setClearColor('#060a19');
const cam = new T.PerspectiveCamera(40, 1, .005, 600), mapa = new T.Scene(), cerca = new T.Scene(); luces(mapa); luces(cerca);
const TX = {}; for (const [k, img] of Object.entries(window.carga.imagenes)) TX[k] = textura(img);
const cielos = [mapa, cerca].map(e => { const o = estrellas(window.carga.datos['estrellas.json'], eje, 300); e.add(o); return o; });
const NODOS = [[.387, 3.2], [.723, 4.5], [1, 6], [1.524, 7.7], [2.77, 10.1], [5.2, 12.7], [9.55, 16], [19.2, 20.3], [30.07, 24], [39.5, 27.3], [55, 30.5]].map(([r, d]) => [Math.log(r), d]);
const F = r => { const x = Math.log(r); let i = 1; while (i < NODOS.length - 1 && x > NODOS[i][0]) i++; const [a, b] = [NODOS[i - 1], NODOS[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }, K = F(30.07) / 30.07; // distancia cómoda y factor de la escala real (mismo tamaño total)
const enMapa = {}; for (const m of MUNDOS) { const g = enMapa[m.id] = mundo(m.id, TX[m.archivo], m.id === 'Earth' && TX.nubes, 48); g.userData.id = m.id; mapa.add(g); }
const orbitas = MUNDOS.filter(m => m.anio && m.id !== 'Moon').map(m => { const pts = Array.from({length: 241}, (_, i) => helio(m.id, S.t + m.anio * DIA * i / 240)); pts[240].copy(pts[0]); const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color: m.color, transparent: true, opacity: .34})); mapa.add(l); return {l, pts}; });
const escala = (v, k) => { const r = v.length(); return r ? v.multiplyScalar(Math.exp(mez(Math.log(F(r) / r), Math.log(K), k))) : v; };
let ponOrbitas = k => { for (const {l, pts} of orbitas) { const p = l.geometry.attributes.position; pts.forEach((q, i) => { const w = escala(q.clone(), k); p.setXYZ(i, w.x, w.y, w.z); }); p.needsUpdate = true; } };
// Cinturones: posiciones de ejemplo dentro de los límites reales
const cinturones = [['Cinturón de asteroides', 2600, 2.1, 3.3, .13, '#d8c3a0', .62], ['Cinturón de Kuiper', 2600, 31, 52, .11, '#a9c4ff', .5]].map(([n, N, a, b, gr, color, op], j) => { const azar = k => { const x = Math.sin(k * 127.1 + j * 31) * 43758.5453; return x - Math.floor(x); }, campana = k => (azar(k) + azar(k + .37) + azar(k + .71)) / 1.5 - 1;
  const pts = Array.from({length: N}, (_, i) => { const ang = azar(i) * Math.PI * 2, r = mez(a, b, (azar(i + .2) + azar(i + .4)) / 2); return new T.Vector3(Math.cos(ang) * r, campana(i + .6) * gr * r, Math.sin(ang) * r); }), o = new T.Points(new T.BufferGeometry().setFromPoints(pts), new T.PointsMaterial({color, size: 1.7, sizeAttenuation: false, transparent: true, opacity: op, depthWrite: false})); o.frustumCulled = false; mapa.add(o);
  const b2 = document.createElement('span'); b2.textContent = n; b2.style.setProperty('--c', color); $('rotulos').append(b2); return {o, pts, b: b2, r: (a + b) / 2, az: 0}; });
{ const antes = ponOrbitas; ponOrbitas = k => { antes(k); for (const {o, pts} of cinturones) { const p = o.geometry.attributes.position; pts.forEach((q, i) => { const w = escala(q.clone(), k); p.setXYZ(i, w.x, w.y, w.z); }); p.needsUpdate = true; } }; } ponOrbitas(0);
function ponPlanetas() {
  const k = S.real, tierra = escala(helio('Earth', S.t), k);
  for (const m of MUNDOS) {
    const g = enMapa[m.id], h = helio(m.id, S.t); if (m.id === 'Moon') g.position.copy(vec(A.GeoMoon(new Date(S.t)))).normalize().multiplyScalar(Math.exp(mez(Math.log(.8), Math.log(.00257 * K), k))).add(tierra); else g.position.copy(escala(h, k));
    g.scale.setScalar(Math.exp(mez(Math.log(m.mapa), Math.log(m.km / UA * K), k))); g.cuerpo.quaternion.copy(giro(m.id, S.t)); g.updateMatrixWorld(true); g.luz = .5; g.actualiza(g.position.clone().negate().normalize());
  }
}
const naveM = nave(); naveM.scale.setScalar(.2); mapa.add(naveM);
mapa.add(cam); const estela = rayas(); cam.add(estela); const naveC = nave(); cam.add(naveC); // naveC acompaña a la cámara junto a cada mundo
const naveD = nave(); naveD.scale.setScalar(.035); naveD.visible = false; cerca.add(naveD);
const piedras = rocas(); piedras.visible = false; cerca.add(piedras);
let actual = null; const marca = new T.Mesh(new T.RingGeometry(.075, .092, 48), new T.MeshBasicMaterial({color: '#FFF4DE', side: T.DoubleSide, transparent: true, depthTest: true})); marca.visible = false;
const bander = Object.fromEntries(MUNDOS.map((m, i) => [m.id, null])); let puesta = null;
function planta(id, dir) { // dir: hacia dónde va, en el sistema del mundo que gira
  if (puesta) puesta.removeFromParent(); puesta = null; if (!dir || id === 'Sun') return; const b = puesta = bander[id] ||= bandera(PUNTOS[MUNDOS.findIndex(m => m.id === id) % 6]), n = dir.clone().normalize(), f = {Jupiter: .065, Saturn: .098, Uranus: .023, Neptune: .017}[id] || 0;
  b.position.copy(n).multiplyScalar(POR[id].gas ? 1.03 : 1.002); b.position.y *= 1 - f; const norte = new T.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(); b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(norte.clone().cross(n), norte, n)); b.rotateX(.95); b.scale.setScalar(.13); actual.cuerpo.add(b); }
function plantaSi(id) { if (!S.sellos[id]?.m) { planta(id, null); return; } const q = POR[id].mision; if (q.tipo === 'lugar') planta(id, lugar(q.lat, q.lon)); else { const c = deFrente(id), v = new T.Vector3(Math.cos(c.alt) * Math.sin(c.az - .35), Math.sin(c.alt) + .25, Math.cos(c.alt) * Math.cos(c.az - .35)); planta(id, v.applyQuaternion(actual.cuerpo.quaternion.clone().invert())); } }
const vistas = {}; function acerca(id) { if (actual) cerca.remove(actual); actual = vistas[id] ||= mundo(id, TX[POR[id].archivo], id === 'Earth' && TX.nubes, 128); cerca.add(actual); piedras.visible = id === 'Ceres'; actual.cuerpo.quaternion.copy(giro(id, S.t)); actual.cuerpo.add(marca); marca.visible = false;
  if (id === 'Neptune') { const c = deFrente(id), v = new T.Vector3(Math.sin(c.az) * Math.cos(c.alt), Math.sin(c.alt), Math.cos(c.az) * Math.cos(c.alt)).applyQuaternion(actual.cuerpo.quaternion.clone().invert()); actual.anillos.rotation.y = Math.atan2(-v.z, v.x) - 5 * D; } } // arcos ilustrativos, del lado que se ve al llegar
const solDe = id => id === 'Sun' ? new T.Vector3(1, 0, 0) : helio(id, S.t).negate().normalize();
let solFijo = null; // solo en la bienvenida y el despegue, para que Guatemala amanezca

/* ---------- cámara ---------- */
const C = {az: 0, alt: .5, d: 40, foco: new T.Vector3(), corr: [0, 0], libre: false}; let anim = null, W = 1, H = 1, primero = true, lado = [0, 0];
const mover = (a, dur = 1500) => { if (a.d === undefined && anim?.a.d) a.d = anim.a.d; const de = {az: C.az, alt: C.alt, d: C.d, corr: [...C.corr], foco: C.foco.clone()}; if (a.az !== undefined) a.az = de.az + ((a.az - de.az + Math.PI * 3) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; anim = {de, a, t0: performance.now(), dur: calma ? 1 : dur}; };
const anchoUtil = () => Math.min(W / H, 1), radioDe = id => ANILLOS[id] ? ANILLOS[id] + (id === 'Saturn' ? 0 : .04) : id === 'Sun' ? 1.5 : 1.12;
const distMundo = id => radioDe(id) / Math.sin(20 * D) / Math.min(1, W / H * 1.02) * 1.06, distMapa = () => Math.max(50, 56 / (W / H));
const alLado = () => bajo.matches && suelto() && !raiz.classList.contains('sinTexto'); // teléfono acostado: texto a la izquierda, mundo a la derecha
function ponCamara() {
  cam.up.set(0, 1, 0); const ca = Math.cos(C.alt); cam.position.set(C.foco.x + C.d * ca * Math.sin(C.az), C.foco.y + C.d * Math.sin(C.alt), C.foco.z + C.d * ca * Math.cos(C.az)); cam.lookAt(C.foco);
  const [x, y] = lado = alLado() ? [.46, 0] : C.corr; cam.setViewOffset(W, H, -x * W / 2, y * H / 2, W, H); cam.updateMatrixWorld(); // lado: dónde queda el mundo dentro del cuadro (-1 a 1), sin deformarlo
}
const mira = v => ({az: Math.atan2(v.x, v.z), alt: sujeta(Math.asin(v.y / v.length()), -1.4, 1.4)});
const caraAnillos = (abre, hacia, id = 'Saturn') => { const n = new T.Vector3(0, 1, 0).applyQuaternion(giro(id, S.t)), s = solDe(id); return mira(n.multiplyScalar(Math.sign(n.dot(s)) * abre).addScaledVector(s, hacia)); }; // el lado de los anillos que recibe luz
const deFrente = id => { if (ANILLOS[id]) { const v = caraAnillos(.32, 1, id); v.az += .5; return v; } const s = solDe(id); return {az: Math.atan2(s.x, s.z) + .75, alt: .2}; };
new ResizeObserver(() => { const b = $('cielo').getBoundingClientRect(); if (!b.width || !b.height) return; const ref = () => S.modo === 'mapa' ? distMapa() : distMundo(S.id), vieja = ref(); naveC.position.x *= b.width / b.height / (W / H); W = b.width; H = b.height; const dpr = Math.min(devicePixelRatio || 1, 2); r3.setPixelRatio(dpr); r3.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); cielos.forEach(c => { c.material.uniforms.dpr.value = dpr; });
  if (S.modo === 'inicio') portada(); else if (S.modo === 'mapa' || S.modo === 'mundo') { const k = ref() / vieja; C.d *= k; if (anim?.a.d) { anim.a.d *= k; anim.de.d *= k; } ponCamara(); } if (!primero) { rotulos(); r3.render(S.modo === 'mapa' || S.modo === 'viaje' ? mapa : cerca, cam); } }).observe($('cielo'));

/* ---------- texto de abajo: en teléfonos se esconde solo ---------- */
const texto = (() => {
  let abierto = true, fijo = false, reloj = 0;
  const pintar = () => { const m = movil.matches; raiz.classList.toggle('sinTexto', m && !abierto); $('verTexto').hidden = !m; $('verTexto').textContent = abierto ? 'Ocultar' : 'Texto'; $('verTexto').setAttribute('aria-label', abierto ? 'Ocultar texto' : 'Ver texto'); $('verTexto').setAttribute('aria-expanded', abierto); };
  const cuenta = () => { clearTimeout(reloj); if (movil.matches && abierto && !fijo) reloj = setTimeout(() => raiz.classList.contains('portada') ? cuenta() : ocultar(), 2500); };
  const ocultar = () => { clearTimeout(reloj); fijo = false; if (movil.matches && abierto) { abierto = false; pintar(); } };
  $('panel').addEventListener('pointerdown', e => { if (!e.target.closest('button')) { fijo = true; clearTimeout(reloj); } });
  $('verTexto').onclick = () => { if (abierto) ocultar(); else { if (S.modo === 'mundo' && S.ver !== 'texto') { ficha(); } abierto = fijo = true; clearTimeout(reloj); pintar(); } };
  movil.addEventListener('change', () => { abierto = true; pintar(); cuenta(); });
  return {pon(html, quieto) { $('panel').innerHTML = html; $('panel').scrollTop = 0; abierto = true; fijo = !!quieto; pintar(); cuenta(); }, ocultar, cuenta, get fijo() { return fijo; }};
})();

/* ---------- modos ---------- */
const velo = async f => { if (calma) { f(); return; } $('velo').classList.add('on'); await new Promise(r => setTimeout(r, 330)); f(); requestAnimationFrame(() => $('velo').classList.remove('on')); };
function modo(m) { S.modo = m; son.ambiente(m === 'mundo' ? S.id : m === 'mapa' || m === 'viaje' ? 'mapa' : null); raiz.dataset.modo = m; $('ira').hidden = m !== 'mundo'; $('filaMapa').hidden = m !== 'mapa'; $('filaMundo').hidden = m !== 'mundo'; $('viaje').hidden = !(m === 'viaje' || m === 'despegue'); $('mapaBtn').setAttribute('aria-pressed', m === 'mapa'); raiz.classList.toggle('portada', m === 'inicio'); $('abajo').inert = $('barra').inert = m === 'viaje' || m === 'despegue' || m === 'inicio'; pintaTira(); }
const fecha = t => new Intl.DateTimeFormat(LANG, {day: 'numeric', month: 'long', year: 'numeric'}).format(t), iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function textoMapa() {
  if (S.real > .5) { const km = 1 / K * UA; texto.pon(`<h1>Así de vacío es el espacio</h1><p>Ahora tamaños y distancias usan la misma escala. Los planetas siguen ahí, pero son más pequeños que un punto de tu pantalla; las etiquetas marcan dónde están.</p><p class="mas">Si el Sol fuera una naranja, la Tierra sería un granito de arena a unos 8 metros, y Neptuno estaría a unos 250 metros.</p>`); }
  else texto.pon(`<h1>Sistema solar</h1><p>Los planetas están donde se encuentran el ${esc(fecha(S.t))}. Toca uno y Pandita te lleva.</p><p class="mas">Tamaños y distancias están ajustados para que quepan. Prueba «Escala real» para ver lo vacío que es el espacio.</p>`);
}
function irMapa(desde) { autoFin(); solFijo = null; S.mision = null; luz(false); cerca.remove(cam); mapa.add(cam); naveC.visible = false; naveD.visible = false; naveM.visible = true; actual && (marca.visible = false); modo('mapa'); ponPlanetas(); C.foco.set(0, 0, 0); C.corr = [0, 0]; C.libre = false;
  const p = enMapa[S.id].position; C.az = S.id === 'Sun' ? .4 : Math.atan2(p.x, p.z) + (p.length() > 21 ? Math.PI - .5 : .35); C.alt = W / H < .8 ? .95 : .55; C.d = desde ? distMapa() * .55 : distMapa(); mover({d: distMapa()}, 1800); textoMapa(); }
function irMundo(id) { S.id = id; solFijo = null; S.mision = null; S.corre && corre(false); mapa.remove(cam); cerca.add(cam); naveC.visible = true; naveD.visible = false; acerca(id); plantaSi(id); luz(false); modo('mundo'); C.foco.set(0, 0, 0); C.corr = [0, 0]; C.libre = false; const f = deFrente(id); C.az = f.az - .5; C.alt = f.alt + .15; C.d = distMundo(id) * 2.4; mover({...f, d: distMundo(id)}, 2200);
  const nuevo = !S.sellos[id]; if (nuevo) { S.sellos[id] = {f: Date.now(), m: 0}; guarda.pon('pasaporte', S.sellos); aviso(`Sello nuevo: ${POR[id].n}`); son.sello(); } else son.llegada(); pintaTira(); ficha(); }
function ficha() {
  S.ver = 'texto'; const m = POR[S.id], h = helio(m.id, S.t), t = helio('Earth', S.t).distanceTo(h) * UA, luzT = t / 299792.458; if (S.mision) S.mision = null;
  const lejos = m.id === 'Earth' ? '' : m.id === 'Moon' ? `Hoy está a ${num(t)} km de la Tierra` : `Hoy está a ${UAtxt(t)} UA de la Tierra (${kmTxt(t)}); la luz tarda ${reloj(luzT)}`;
  texto.pon(`<h1>${m.n}</h1><p class="lema">${m.lema}</p><p>${m.texto}</p><p class="mas">${[...m.datos, lejos].filter(Boolean).join('. ')}.</p>${m.nota ? `<p class="mas nota">${m.nota}</p>` : ''}`, !!S.auto); botonMision();
}
const tiempo = s => s < 90 ? `${num(s, 1)} segundos` : s < 5400 ? `${num(s / 60)} minutos` : `${num(s / 3600, 1)} horas`;
const reloj = s => { if (s < 60) return `${num(s, 1)} segundos`; const m = Math.round(s / 60); return s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.floor(m / 60)} h ${m % 60} min`; }, UAtxt = km => num(km / UA, km < UA * .1 ? 4 : 2), kmTxt = km => km > 2e6 ? `${num(km / 1e6, km < 1e8 ? 1 : 0)} millones de km` : `${num(km)} km`;
const largo = d => d < 2 ? `${num(d * 24)} horas` : d < 60 ? `${num(d)} días` : d < 700 ? `${num(d / 30.44)} meses` : `${num(d / 365.25, 1)} años`;

/* ---------- viaje ---------- */
let vuelo = null, cambio = null;
// Ruta que rodea todos los mundos. La cámara va detrás de la nave y tampoco puede entrar en ninguno.
const ARRIBA = new T.Vector3(0, 1, 0), cuerpos = () => MUNDOS.map(m => ({id: m.id, c: enMapa[m.id].position, r: enMapa[m.id].scale.x, aro: (ANILLOS[m.id] || 0) * enMapa[m.id].scale.x, n: ARRIBA.clone().applyQuaternion(enMapa[m.id].cuerpo.quaternion)}));
// Radio que ocupa un mundo en la dirección v. Con anillos es una lenteja: ancha en el plano de los anillos y baja hacia los polos.
const bulto = (o, v) => { if (!o.aro) return o.r; const l = v.length() || 1, c = v.dot(o.n) / l; return 1 / Math.sqrt((1 - c * c) / o.aro ** 2 + c * c / (1.3 * o.r) ** 2); };
const _v = new T.Vector3(), _w = new T.Vector3(), aireDe = (p, o) => { _v.copy(p).sub(o.c); return _v.length() - bulto(o, _v); }, fuera = (p, o, d) => { const h = aireDe(p, o); if (h < d) { const l = _v.length(); p.addScaledVector(l ? _v.divideScalar(l) : ARRIBA, d - h); } return p; };
const VN = 240, suaviza = (a, sigma) => { const n = Math.ceil(sigma * 3), k = Array.from({length: 2 * n + 1}, (_, i) => Math.exp(-(((i - n) / sigma) ** 2) / 2)), t = k.reduce((x, y) => x + y); return a.map((_, i) => k.reduce((x, y, j) => x + y * a[sujeta(i + j - n, 0, a.length - 1)], 0) / t); };
const PLANO = [.15, .5], LIMITE = {cabeceo: 20 * D, balanceo: 12 * D}; // primer plano de perfil hasta PLANO[0]; en PLANO[1] la cámara ya está detrás
// Todo el vuelo se calcula antes de salir: posición, orientación (cuaterniones) y cámara, ya suavizados. La vertical nunca cambia, así que la nave no puede voltearse.
function ruta(de, id) {
  const os = cuerpos(), A0 = os.find(o => o.id === de), B0 = os.find(o => o.id === id), l = A0.c.distanceTo(B0.c), dir = B0.c.clone().sub(A0.c).normalize();
  for (const o of os) o.libre = sujeta(Math.min(...os.filter(x => x !== o).map(x => { _w.copy(x.c).sub(o.c); const d = _w.length(); return d - bulto(o, _w) - bulto(x, _w); })) * .45, .11, .42);
  const hueco = Math.max(0, l - bulto(A0, dir) - bulto(B0, dir)), sale = dir.clone().multiplyScalar(.55).addScaledVector(ARRIBA, .85).normalize(), entra = dir.clone().multiplyScalar(-.75).addScaledVector(ARRIBA, .66).normalize();
  const p0 = A0.c.clone().addScaledVector(sale, bulto(A0, sale) + A0.libre), p2 = B0.c.clone().addScaledVector(entra, bulto(B0, entra) + B0.libre + Math.min(B0.r * .7, hueco * .25)), p1 = p0.clone().add(p2).multiplyScalar(.5).addScaledVector(ARRIBA, Math.max(.1, l * .2));
  const pts = new T.QuadraticBezierCurve3(p0, p1, p2).getPoints(80);
  for (let n = 0; n < 60; n++) for (let i = 1; i < 80; i++) { pts[i].lerp(_w.copy(pts[i - 1]).add(pts[i + 1]).multiplyScalar(.5), n < 45 ? .5 : .2); for (const o of os) if (aireDe(pts[i], o) < o.libre) { pts[i].y += o.libre * .02; fuera(pts[i], o, o.libre); } }
  const c = new T.CatmullRomCurve3(pts); c.arcLengthDivisions = 500; const U = Array.from({length: VN + 1}, (_, i) => i / VN), P = U.map(u => c.getPointAt(suave(u)));
  for (let n = 0; n < 12; n++) for (let i = 1; i < VN; i++) { P[i].lerp(_w.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(.5), .5); for (const o of os) fuera(P[i], o, o.libre * .9); }
  const s0 = P.map(p => sujeta(Math.min(...os.map(o => aireDe(p, o))) * .5, .04, .2)), escalas = suaviza(s0, 8).map((s, i) => Math.min(s, s0[i] * 1.05));
  let rumbo = Math.atan2(dir.x, dir.z); const Y = [], X = [];
  U.forEach((u, i) => { const t = c.getTangentAt(sujeta(suave(u), .002, .998)), b = _w.copy(B0.c).sub(P[i]), d = b.length(); t.addScaledVector(b.divideScalar(d), .6 * suave(sujeta((d / bulto(B0, _w) - 1.6) / 3, 0, 1))).normalize(); // hacia el destino
    if (Math.hypot(t.x, t.z) > .15) { const y = Math.atan2(t.x, t.z); rumbo += ((y - rumbo + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; } const giraMax = mez(20, 80, sujeta(l / 7, 0, 1)) * D, base = Math.atan2(dir.x, dir.z); Y.push(base + giraMax * Math.tanh((rumbo - base) / giraMax)); X.push(sujeta(Math.asin(sujeta(t.y, -1, 1)) * .6, -LIMITE.cabeceo, LIMITE.cabeceo)); });
  const yaw = suaviza(Y, 12), cab = suaviza(X, 12), rol = suaviza(yaw.map((y, i) => sujeta(-(yaw[Math.min(VN, i + 1)] - yaw[Math.max(0, i - 1)]) * 6, -LIMITE.balanceo, LIMITE.balanceo)), 8), giros = U.map((_, i) => new T.Quaternion().setFromEuler(new T.Euler(-cab[i], yaw[i], rol[i], 'YXZ')));
  const alto = W / H < .8, cerca = alto ? 4.6 : 3.5, lejos = alto ? 7.8 : 6.2, camara = [], vista = [];
  U.forEach((u, i) => { const s = escalas[i], g = suave(sujeta((u - PLANO[0]) / (PLANO[1] - PLANO[0]), 0, 1)), a = g * Math.PI / 2, d = s * mez(cerca, lejos, g), fx = Math.sin(yaw[i]), fz = Math.cos(yaw[i]); // la derecha de Pandita es (-fz, 0, fx)
    camara.push(new T.Vector3(-fz * Math.cos(a) - fx * Math.sin(a), 0, fx * Math.cos(a) - fz * Math.sin(a)).multiplyScalar(d).addScaledVector(ARRIBA, s * mez(1.15, 2.7, g)));
    const h = new T.Vector3(fx, Math.sin(cab[i]) * .5, fz), b = B0.c.clone().sub(P[i]).normalize(); vista.push(new T.Vector3(0, s * mez(.92, .6, g), 0).addScaledVector(h.addScaledVector(b, .45).normalize(), s * 8 * suave(sujeta((g - .74) / .26, 0, 1)))); }); // mira a la nave hasta que la cámara ya casi está detrás
  for (const e of ['x', 'y', 'z']) suaviza(vista.map(p => p[e]), 10).forEach((x, i) => { vista[i][e] = x; });
  const q = new T.Vector3(), w = new T.Vector3(), x = new T.Vector3();
  for (let n = 0; n < 14; n++) for (let i = 0; i <= VN; i++) { const s = escalas[i]; if (n) camara[i].lerp(w.copy(camara[Math.max(0, i - 1)]).add(camara[Math.min(VN, i + 1)]).multiplyScalar(.5), .5); q.copy(P[i]).add(camara[i]);
    for (const o of os) { if (aireDe(q, o) > 9 * s) continue; fuera(q, o, 1.7 * s); for (let k = .2; k < .95; k += .2) { x.copy(P[i]).lerp(q, k); const a = aireDe(x, o); if (a < .7 * s) q.addScaledVector(_v.normalize(), (.7 * s - a) / k); } } camara[i].copy(q).sub(P[i]); } // nada tapa a la nave
  return {l, os, P, giros, camara, vista, escalas};
}
const enTabla = (a, u) => { const x = sujeta(u, 0, 1) * VN, i = Math.min(VN - 1, Math.floor(x)); return [a[i], a[i + 1], x - i]; }, punto = (a, u) => { const [x, y, k] = enTabla(a, u); return x.clone().lerp(y, k); };
function enRuta(v, u) { // nave y cámara en el momento u (0 a 1)
  const p = punto(v.P, u), [g0, g1, k] = enTabla(v.giros, u), [s0, s1] = enTabla(v.escalas, u), s = mez(s0, s1, k), giro = g0.clone().slerp(g1, k);
  return {p, giro, tan: new T.Vector3(0, 0, 1).applyQuaternion(giro), q: punto(v.camara, u).add(p), mira: punto(v.vista, u).add(p), vel: 4 * u * (1 - u), f: s / .2, s};
}
let yendo = false; // durante el fundido de salida no se acepta otro viaje
async function viajar(id, auto) {
  if (yendo || S.modo === 'viaje' || S.modo === 'despegue') return; if (!auto) autoFin(); if (id === S.id) { if (S.modo === 'mundo') ficha(); else { cerrarMenus(); corre(false); yendo = true; await velo(() => { yendo = false; S.real = S.realA = 0; cambio = null; ponOrbitas(0); escalaBtn(); irMundo(id); }); } return; } // ya está ahí: sin viaje
  cerrarMenus(); const de = S.id, km = helio(de, S.t).distanceTo(helio(id, S.t)) * UA; corre(false);
  const origen = id === 'Earth' ? de : 'Earth', kt = helio('Earth', S.t).distanceTo(helio(origen === 'Earth' ? id : origen, S.t)) * UA, dias = kt / 58000 / 24, avion = kt / 900 / 24; $('viajeT').textContent = `Rumbo ${POR[id].al}`;
  const nm = MUNDOS.indexOf(POR[id]), luzS = kt / 299792.458, nota = (nm % 2 ? `En avión, a 900 km/h, tardarías cerca de ${largo(avion).replace(/^([\d,]{2,})\.\d/, "$1")}.` : `Una sonda a 58,000 km/h tardaría cerca de ${largo(dias)} en línea recta.`) + ' ' + ['1 UA es la distancia media de la Tierra al Sol: 149.6 millones de km.', `Los mensajes de radio viajan a la velocidad de la luz: saludar y recibir respuesta tomaría ${reloj(luzS * 2)}.`, id === 'Earth' ? 'Pandita vuelve a casa.' : `Desde la Tierra se ve como era hace ${reloj(luzS)}, cuando salió su luz.`][nm % 3];
  $('viajeD').innerHTML = `<span class="desde">${id === 'Earth' ? `De ${POR[de].el} a la Tierra` : 'Desde la Tierra'}, hoy${POR[id].zona ? '. ' + POR[id].zona : ''}</span><span class="cifras"><span><b>${UAtxt(kt)} UA</b>unidades astronómicas</span><span><b>${kmTxt(kt)}</b>en kilómetros</span><span><b>${reloj(kt / 299792.458)}</b>viajando a la luz</span></span><span class="mas">${nota}</span>`; $('tramo').hidden = false; $('tramoA').textContent = POR[de].n; $('tramoB').textContent = POR[id].n;
  const arranca = () => { yendo = false;
    if (S.modo === 'mundo') { cerca.remove(cam); mapa.add(cam); } S.real = S.realA = 0; cambio = null; ponOrbitas(0); escalaBtn(); luz(false); modo('viaje'); son.salida(); ponPlanetas(); naveC.visible = naveD.visible = false; naveM.visible = true; texto.ocultar();
    const v = ruta(de, id); vuelo = {...v, id, t0: performance.now(), dur: 9000 + Math.min(2500, v.l * 90)};
  };
  if (calma) { S.real = S.realA = 0; cambio = null; ponOrbitas(0); escalaBtn(); irMundo(id); return; }
  yendo = true; await velo(arranca);
}
const llegar = () => { if (!vuelo || vuelo.fin) return; const id = vuelo.id; vuelo.fin = true; velo(() => { vuelo = null; estela.corre(0, 0); irMundo(id); }); };
function pasoVuelo(ahora, dt) {
  const v = vuelo, u = sujeta((ahora - v.t0) / v.dur, 0, 1), {p, giro, q, mira, vel, s} = enRuta(v, u);
  $('tramoI').style.left = suave(u) * 100 + '%'; naveM.position.copy(p); naveM.quaternion.copy(giro); naveM.scale.setScalar(s); naveM.anima(ahora / 1000, .35 + .65 * vel); naveM.pandita.rotation.set(0, 0, 0);
  cam.up.copy(ARRIBA); cam.position.copy(q); cam.lookAt(mira); estela.corre(dt, vel * .9); if (u >= 1 && !v.fin) llegar();
}

/* ---------- explorador automático: del Sol a Plutón ---------- */
const TXT1 = 11, TXT2 = 22, ESTANCIA = 26; let vigilia = null;
const despierta = async on => { try { if (on) vigilia ||= await navigator.wakeLock?.request('screen'); else { await vigilia?.release(); vigilia = null; } } catch {} }; // que el teléfono no se apague a medio recorrido
function pintaAuto() { const a = S.auto; raiz.classList.toggle('auto', !!a); $('auto').hidden = !a; if (!a) return; $('autoN').innerHTML = `<i>Automático </i>${a.n + 1} de ${MUNDOS.length}`; $('autoPausa').textContent = a.pausa ? 'Seguir' : 'Pausar'; $('autoPausa').setAttribute('aria-pressed', a.pausa); }
function autoIr(n) { if (yendo) return; if (n >= MUNDOS.length) { autoFin(); velo(() => { irMapa(); aviso('Recorrido completo: del Sol a Plutón'); son.logro(true); }); return; } S.auto = {n, s: 0, fase: 0, pausa: false}; pintaAuto(); despierta(true); viajar(MUNDOS[n].id, true); }
function autoFin() { if (!S.auto) return; S.auto = null; pintaAuto(); despierta(false); }
const autoPausa = on => { if (S.auto) { S.auto.pausa = on; pintaAuto(); } };
function pasoAuto(dt) { const a = S.auto; if (!a || a.pausa || S.modo !== 'mundo' || document.querySelector('dialog[open]')) return; a.s += dt; if (a.fase === 0 && a.s > TXT1) { a.fase = 1; hechos(Math.max(0, HECHOS[S.id].temas.findIndex(x => x[0] === 'Anillos'))); } if (a.fase === 1 && a.s > TXT2) { a.fase = 2; if (movil.matches) texto.ocultar(); } if (a.s > ESTANCIA) autoIr(a.n + 1); }
$('autoBtn').onclick = () => autoIr(0); $('autoPausa').onclick = () => autoPausa(!S.auto?.pausa); $('autoSale').onclick = () => { autoFin(); texto.cuenta(); };
$('autoSig').onclick = () => { if (S.modo === 'viaje') { if (vuelo && !vuelo.fin) llegar(); } else if (S.auto && S.modo === 'mundo') autoIr(S.auto.n + 1); };

/* ---------- bienvenida y despegue desde Guatemala ---------- */
const G = () => lugar(14.63, -90.51).applyQuaternion(actual.cuerpo.quaternion), este = g => new T.Vector3().crossVectors(new T.Vector3(0, 1, 0).applyQuaternion(actual.cuerpo.quaternion), g).normalize();
function portada() { const v = W / H < 1.05; C.foco.set(0, 0, 0); C.d = v ? 6 : 4.6; C.corr = v ? [.2, -.74] : [.6, -.42]; const g = G(); C.az = Math.atan2(g.x, g.z) - (v ? .1 : .25); C.alt = Math.asin(g.y) + .1; anim = null; }
function bienvenida() { autoFin(); vuelo = null; cambio = null; S.real = S.realA = 0; ponOrbitas(0); escalaBtn(); corre(false); S.mision = null; $('bienvenida').hidden = false; cerrarMenus(); S.id = 'Earth'; mapa.remove(cam); cerca.add(cam); acerca('Earth'); planta('Earth', null); const g = G(); solFijo = g.clone().multiplyScalar(.8).addScaledVector(este(g), .75).normalize(); luz(false); naveC.visible = true; naveD.visible = false; estela.corre(0, 0); modo('inicio'); portada(); $('despegar').focus({preventScroll: true}); }
let salida = null;
function despegar() {
  $('bienvenida').classList.add('sale'); setTimeout(() => { $('bienvenida').hidden = true; $('bienvenida').classList.remove('sale'); }, calma ? 0 : 500);
  if (calma) { sello('Earth'); irMapa(); return; }
  modo('despegue'); $('viajeT').textContent = 'Guatemala, plataforma de lanzamiento'; $('viajeD').textContent = 'Pandita se abrocha el cinturón.'; $('tramo').hidden = true; naveC.visible = false; naveD.visible = true; salida = {t0: performance.now(), dur: 8200, n: -1}; texto.ocultar();
}
const sello = id => { if (!S.sellos[id]) { S.sellos[id] = {f: Date.now(), m: 0}; guarda.pon('pasaporte', S.sellos); pintaTira(); } };
function finDespegue() { if (!salida || salida.fin) return; salida.fin = true; velo(() => { salida = null; estela.corre(0, 0); sello('Earth'); irMapa(true); }); }
function pasoDespegue(ahora, dt) {
  const s = (ahora - salida.t0) / 1000, g = G(), e = este(g), n = new T.Vector3().crossVectors(g, e), k = sujeta((s - 3) / 5.2, 0, 1), alto = 1.03 + 3.2 * k ** 2.6, seg = Math.floor(s);
  if (seg !== salida.n) { salida.n = seg; if (seg < 3) { $('viajeT').textContent = String(3 - seg); son.cuenta(); } else if (seg === 3) { son.despegue(); $('viajeT').textContent = '¡Despegue!'; $('viajeD').textContent = 'Adiós, Guatemala. Próxima parada: el sistema solar.'; } }
  const p = g.clone().multiplyScalar(alto).addScaledVector(e, k * k * .5); naveD.position.copy(p); naveD.up.copy(g).addScaledVector(e, k * .25); naveD.lookAt(p.clone().addScaledVector(n, -.75).addScaledVector(e, .5)); if (s > 2 && s < 4) naveD.position.addScaledVector(e, Math.sin(ahora / 14) * .0006); naveD.anima(s, s < 2 ? 0 : s < 3 ? (s - 2) * .6 : 1, true);
  const l = mez(.42, .62, k), q = p.clone().addScaledVector(n, -l * .72).addScaledVector(e, l * .5).addScaledVector(g, l * mez(.42, 1.1, k)); cam.up.copy(g); cam.position.copy(q); cam.lookAt(p.clone().addScaledVector(g, -l * mez(.1, .55, k))); estela.corre(dt, sujeta((k - .55) * 1.6, 0, .7)); if (s > 8.2) finDespegue();
}

/* ---------- misiones ---------- */
function luz(on) { S.luz = on; $('luz').setAttribute('aria-pressed', on); }
const botonMision = () => { const h = S.sellos[S.id]?.m; $('mision').textContent = h ? 'Misión ★' : 'Misión'; $('mision').setAttribute('aria-label', h ? 'Misión cumplida. Ver de nuevo' : 'Misión'); $('mision').classList.toggle('go', !h); };
function mision() {
  const m = POR[S.id], q = m.mision; S.ver = 'mision'; S.mision = {tries: 0, hecha: false}; marca.visible = false;
  if (q.tipo === 'lugar') { luz(true); }
  if (q.tipo === 'noche') luz(false);
  const cuerpo = q.tipo === 'pregunta' ? `<div class="op">${q.op.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div>` : '<div class="op"><button id="pista">Pista</button></div>';
  texto.pon(`<h2>Misión: ${m.n}</h2><p>${q.texto}</p>${cuerpo}<p id="resp" role="status"></p>`, true);
  $('panel').querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { if (S.mision?.hecha) return; if (+b.dataset.i === q.ok) { b.classList.add('bien'); logro(); } else { b.disabled = true; $('resp').textContent = 'Esa no es. Prueba otra.'; son.error(); } }; });
  if ($('pista')) $('pista').onclick = () => { C.libre = true;
    if (q.tipo === 'lugar') { const v = lugar(q.lat, q.lon).applyQuaternion(actual.cuerpo.quaternion); mover({az: Math.atan2(v.x, v.z) + .25, alt: sujeta(Math.asin(v.y) + .12, -1.4, 1.4)}, 1600); $('resp').textContent = 'Ya lo tienes de frente, cerca del centro. Tócalo.'; }
    else if (q.tipo === 'noche') { const s = solDe(S.id).negate(); mover({az: Math.atan2(s.x, s.z) - .9, alt: .15}, 1600); $('resp').textContent = 'La luz viene del Sol. Busca el lado contrario.'; }
    else { luz(true); mover({...caraAnillos(1, .8), d: distMundo(S.id) * .95}, 1600); $('resp').textContent = 'Es la línea oscura entre el anillo ancho y brillante y el de afuera.'; } };
}
function logro() {
  const m = POR[S.id], primera = !S.sellos[S.id]?.m; S.mision.hecha = true; S.sellos[S.id] = {...(S.sellos[S.id] || {f: Date.now()}), m: 1}; guarda.pon('pasaporte', S.sellos); botonMision(); pintaTira(); $('resp').innerHTML = `<strong>¡Misión cumplida!</strong> ${m.mision.bien}`; $('pista')?.remove(); naveC.fiesta = performance.now(); plantaSi(S.id);
  const n = MUNDOS.filter(x => S.sellos[x.id]?.m).length; son.logro(primera && n === MUNDOS.length); if (primera) { aviso(n === MUNDOS.length ? `¡Completaste las ${MUNDOS.length} misiones!` : `Estrella ganada: ${n} de ${MUNDOS.length} misiones`); }
}
const rayo = new T.Raycaster();
function toque(x, y) { // en el mundo: revisa la misión; en el mapa: lo más cercano
  if (S.modo === 'mapa') { const c = cercano(x, y); if (c) viajar(c); else texto.ocultar(); return; } if (S.modo !== 'mundo') return; const q = POR[S.id].mision, M = S.mision; if (!M || M.hecha || q.tipo === 'pregunta') { texto.ocultar(); return; }
  rayo.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const resp = t => { if ($('resp')) $('resp').textContent = t; };
  if (q.tipo === 'anillo') { const h = rayo.intersectObjects([actual.bola, actual.aro])[0]; if (!h || h.object !== actual.aro) { resp('Toca sobre los anillos.'); son.error(); return; } const r = actual.cuerpo.worldToLocal(h.point.clone()).length(); const m = Math.min(.12, 12 / (H / 2 / Math.tan(20 * D) / C.d)); r >= q.de - m && r <= q.a + m ? logro() : (resp(r < q.de ? 'Un poco más hacia afuera.' : 'Un poco más hacia adentro.'), son.cerca(2)); return; }
  const h = rayo.intersectObject(actual.bola)[0]; if (!h) { resp(`Toca sobre ${POR[S.id].el}.`); son.error(); return; } const n = h.point.clone().normalize();
  if (q.tipo === 'noche') { n.dot(solDe(S.id)) < -.05 ? logro() : (resp('Ahí todavía es de día. Gira un poco más.'), son.error()); return; }
  const a = actual.cuerpo.worldToLocal(h.point.clone()).normalize().angleTo(lugar(q.lat, q.lon)) / D;
  if (a <= q.tol) { const v = lugar(q.lat, q.lon); marca.position.copy(v).multiplyScalar(1.012); marca.lookAt(actual.cuerpo.localToWorld(v.clone().multiplyScalar(3))); marca.visible = true; logro(); const w = v.applyQuaternion(actual.cuerpo.quaternion); mover({az: Math.atan2(w.x, w.z), alt: sujeta(Math.asin(w.y), -1.4, 1.4)}, 1200); }
  else { const k = a > 90 ? 0 : a > 45 ? 1 : a > 22 ? 2 : 3; resp(['Frío: está del otro lado.', 'Tibio. Sigue buscando.', 'Caliente, ya casi.', '¡Muy caliente! Está muy cerca.'][k]); son.cerca(k); }
}
const KG = .45359237, enLb = () => S.unidad === 'lb';
function peso() {
  S.ver = 'peso'; S.mision = null; const m = POR[S.id];
  texto.pon(`<h2>Tu peso ${m.en}</h2><div class="reg"><label for="num">En la Tierra peso</label><input id="num" type="number" inputmode="decimal" min="1" max="2000" step="any" enterkeyhint="done"><button id="uni"></button></div><input type="range" id="kg" min="20" max="330" step="1" aria-label="Peso en la Tierra, en libras"><p class="pesa"><output id="res"></output></p><p class="mas">${m.enano ? 'Con tan poca gravedad, un salto normal te haría flotar un buen rato.' : m.id === 'Sun' ? 'Sería en su superficie visible, y no hay traje que aguante.' : m.gas ? 'Medido en lo alto de sus nubes, porque no tiene suelo donde pararse.' : 'Tu cuerpo es el mismo; lo que cambia es la fuerza con que te jala el mundo.'}</p>`, true);
  const caja = $('num'), redondo = x => +x.toFixed(1), ver = () => { const x = S.peso * m.g, lb = num(x, x < 100 ? 1 : 0), kg = num(x * KG, x * KG < 100 ? 1 : 0); $('res').innerHTML = enLb() ? `Aquí: <b>${lb} lb</b> (${kg} kg)` : `Aquí: <b>${kg} kg</b> (${lb} lb)`; $('kg').value = S.peso; $('uni').innerHTML = `${enLb() ? 'libras' : 'kilos'}<span class="oculto">. Cambiar a ${enLb() ? 'kilos' : 'libras'}</span>`; };
  const pon = () => { caja.value = redondo(enLb() ? S.peso : S.peso * KG); }, guardar = () => { guarda.pon('peso', S.peso); guarda.pon('unidad', S.unidad); };
  caja.oninput = () => { const x = parseFloat(caja.value); if (x >= 1 && x <= 2000) { S.peso = enLb() ? x : x / KG; ver(); guardar(); } else $('res').textContent = 'Escribe un peso entre 1 y 2,000.'; };
  caja.onfocus = () => caja.select(); caja.onkeydown = e => { if (e.key === 'Enter') caja.blur(); }; caja.onblur = () => { pon(); ver(); };
  $('uni').onclick = () => { S.unidad = enLb() ? 'kg' : 'lb'; pon(); ver(); guardar(); }; $('kg').oninput = () => { S.peso = +$('kg').value; pon(); ver(); }; $('kg').onchange = guardar; pon(); ver();
}
function hechos(i = 0) {
  S.ver = 'hechos'; S.mision = null; const m = POR[S.id], h = HECHOS[m.id], ult = h.temas.length, t = [...h.temas.map(x => x[0]), 'En números'];
  const numeros = `<dl><div><dt>Ancho</dt><dd>${num(m.km * 2)} km</dd></div><div><dt>${m.id === 'Sun' ? 'Giro' : 'Día'}</dt><dd>${h.dia}</dd></div><div><dt>Temperatura${m.id === 'Sun' ? '' : ' media'}</dt><dd>${h.t}</dd></div><div><dt>Gravedad</dt><dd>${num(m.g, 2)} ${m.g === 1 ? 'vez' : 'veces'} la de la Tierra</dd></div></dl>`;
  texto.pon(`<h2>Datos: ${m.n}</h2><div class="temas" role="group" aria-label="Temas">${t.map((x, k) => `<button data-t="${k}" aria-pressed="${k === i}">${x}</button>`).join('')}</div>${i < ult ? `<p>${h.temas[i][1]}</p>` : numeros}<p class="mas">Fuentes: ${h.fuentes.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p>`, true);
  const caja = $('panel').querySelector('.temas'); caja.onclick = e => { const b = e.target.closest('button'); if (b) { hechos(+b.dataset.t); $('panel').querySelector('.temas [aria-pressed=true]').focus({preventScroll: true}); } };
  const b = caja.children[i]; caja.scrollLeft = b.offsetLeft - caja.clientWidth / 2 + b.offsetWidth / 2;
}

/* ---------- controles ---------- */
const dedos = new Map(); let movido = 0, pellizco = 0;
const acercar = k => { const [a, b] = S.modo === 'mapa' ? [2.2, distMapa() * 1.7] : [S.id === 'Saturn' ? 1.6 : 1.45, distMundo(S.id) * 2.2]; C.libre = true; mover({d: sujeta((anim?.a.d ?? C.d) * k, a, b)}, 260); };
const suelto = () => S.modo === 'mapa' || S.modo === 'mundo';
lienzo.onpointerdown = e => { if (!suelto()) return; try { lienzo.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId, [e.offsetX, e.offsetY]); if (dedos.size === 1) movido = 0; else { movido = 99; pellizco = 0; } };
lienzo.onpointermove = e => { const p = dedos.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; dedos.set(e.pointerId, [e.offsetX, e.offsetY]); movido += Math.hypot(dx, dy); if (!suelto()) return;
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) { anim = null; const [lo, hi] = S.modo === 'mapa' ? [2.2, distMapa() * 1.7] : [S.id === 'Saturn' ? 1.6 : 1.45, distMundo(S.id) * 2.2]; C.d = sujeta(C.d * pellizco / d, lo, hi); } pellizco = d; return; }
  if (movido < 6) return; anim = null; C.libre = true; const k = S.modo === 'mundo' ? sujeta((C.d - 1) / 2.6, .12, 1) : 1; C.az -= dx * .0062 * k; C.alt = sujeta(C.alt + dy * .0055 * k, S.modo === 'mapa' ? .06 : -1.45, 1.5); if (!S.mision && !texto.fijo) texto.ocultar(); };
const alza = e => { if (!dedos.delete(e.pointerId)) return; pellizco = 0; if (e.type === 'pointerup' && movido < 8) toque(e.offsetX, e.offsetY); }; lienzo.onpointerup = alza; lienzo.onpointercancel = alza;
lienzo.addEventListener('wheel', e => { e.preventDefault(); if (suelto()) acercar(Math.exp(sujeta(e.deltaY, -120, 120) * .0022)); }, {passive: false});
lienzo.onkeydown = e => { const k = {ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1]}[e.key]; if (!suelto()) return; if (k) { anim = null; C.libre = true; C.az += k[0]; C.alt = sujeta(C.alt + k[1], S.modo === 'mapa' ? .06 : -1.45, 1.5); e.preventDefault(); } else if (e.key === '+' || e.key === '=') acercar(.8); else if (e.key === '-') acercar(1.25); else if (e.key === 'Enter') toque(W / 2, H / 2); };
$('zmas').onclick = () => acercar(.7); $('zmenos').onclick = () => acercar(1.43);
function corre(on) { S.corre = on; $('corre').textContent = on ? 'Pausar' : 'Mover planetas'; $('corre').setAttribute('aria-pressed', on); }
const ponFecha = () => { $('fecha').value = iso(S.t); };
$('corre').onclick = () => { corre(!S.corre); texto.ocultar(); };
$('fecha').onchange = e => { const d = e.target.value.split('-').map(Number), t = new Date(d[0], d[1] - 1, d[2], 12).getTime(); if (d.length === 3 && d[0] >= 1900 && d[0] <= 2100 && t) { corre(false); S.t = t; ponPlanetas(); textoMapa(); } else ponFecha(); };
$('hoy').onclick = () => { corre(false); S.t = Date.now(); ponFecha(); ponPlanetas(); textoMapa(); };
const escalaBtn = () => { const r = (S.realA ?? S.real) > .5; $('escala').setAttribute('aria-pressed', r); $('escala').textContent = r ? 'Escala cómoda' : 'Escala real'; };
$('escala').onclick = () => { const a = (S.realA ?? S.real) > .5 ? 0 : 1; S.realA = a; cambio = {de: S.real, a, t0: performance.now()}; escalaBtn(); const v = S.real; S.real = a; textoMapa(); S.real = v; };
$('mision').onclick = () => { autoPausa(true); mision(); }; $('pesoBtn').onclick = () => { autoPausa(true); peso(); }; $('datosBtn').onclick = () => { autoPausa(true); hechos(); }; $('luz').onclick = () => luz(!S.luz);
$('ira').onclick = $('mapaBtn').onclick = () => { if (S.modo === 'mundo') velo(() => irMapa()); else if (S.modo === 'mapa') { textoMapa(); mover({d: distMapa(), alt: W / H < .8 ? .95 : .55}, 900); } };
$('saltar').onclick = () => { if (S.modo === 'despegue') finDespegue(); else if (vuelo && !vuelo.fin) llegar(); };
// Sonido: el navegador lo permite solo después de un toque
{ const b = $('sonido'), ver = () => { raiz.classList.toggle('callado', !son.activo); b.setAttribute('aria-label', son.activo ? 'Silenciar' : 'Activar sonido'); }; ver();
  b.onclick = () => { son.pon(!son.activo); guarda.pon('sonido', son.activo); ver(); }; for (const t of ['pointerup', 'keydown', 'click']) document.addEventListener(t, son.despierta, true);
  document.addEventListener('click', e => { if (e.target.closest?.('button:not(#despegar)')) son.clic(); }); }
$('despegar').onclick = despegar; $('volver').onclick = () => velo(bienvenida);
let avisoT = 0; function aviso(t) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => $('aviso').classList.remove('on'), 3200); }

/* tira de mundos y etiquetas */
$('tira').innerHTML = MUNDOS.map(m => `<button data-id="${m.id}"><i style="background-image:url(mapas/${m.archivo}.jpg)"></i>${m.n}<b hidden>★</b></button>`).join(''); $('tira').onclick = e => { const b = e.target.closest('button'); if (b) viajar(b.dataset.id); };
function pintaTira() { for (const b of $('tira').children) { const s = S.sellos[b.dataset.id], aqui = S.modo === 'mundo' && b.dataset.id === S.id; b.toggleAttribute('aria-current', aqui); b.classList.toggle('visto', !!s); b.lastElementChild.hidden = !s?.m; b.setAttribute('aria-label', `${POR[b.dataset.id].n}${s?.m ? ', misión cumplida' : s ? ', visitado' : ''}`); if (aqui) $('tira').scrollTo({left: b.offsetLeft - $('tira').clientWidth / 2 + b.offsetWidth / 2, behavior: calma ? 'auto' : 'smooth'}); } $('cuantos').textContent = `${MUNDOS.filter(m => S.sellos[m.id]).length}/${MUNDOS.length}`; }
const rot = {}; for (const m of MUNDOS) { const b = document.createElement('button'); b.textContent = m.n; b.style.setProperty('--c', m.color); b.tabIndex = -1; b.onclick = () => viajar(m.id); $('rotulos').append(b); rot[m.id] = {b, w: 0}; }
const ORDEN = ['Sun', 'Earth', 'Jupiter', 'Saturn', 'Mars', 'Venus', 'Neptune', 'Uranus', 'Pluto', 'Ceres', 'Mercury', 'Moon'], tmp = new T.Vector3();
function pantalla(id) { const g = enMapa[id]; tmp.copy(g.position).project(cam); const z = tmp.z, x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, r = g.scale.x / Math.max(.01, cam.position.distanceTo(g.position)) / Math.tan(20 * D) * H / 2; return {x, y, r, z}; }
function cercano(x, y) { let mejor = null, d0 = 30; for (const m of MUNDOS) { const p = pantalla(m.id); if (p.z > 1) continue; const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < d0) { d0 = d; mejor = m.id; } } return mejor; }
function rotulos() {
  const f = $('firma'), cajas = [[f.offsetLeft, f.offsetTop, f.offsetLeft + f.offsetWidth, H]]; for (const id of ORDEN) { const o = rot[id], p = pantalla(id); o.w ||= o.b.offsetWidth; const x = sujeta(p.x, o.w / 2 + 2, W - o.w / 2 - 2), y = p.y + p.r + 5, q = [x - o.w / 2, y, x + o.w / 2, y + 26]; const ok = S.modo === 'mapa' && p.z < 1 && p.x > -6 && p.x < W + 6 && y > 54 && y < H - 8 && !cajas.some(k => q[0] < k[2] && q[2] > k[0] && q[1] < k[3] && q[3] > k[1]);
    o.b.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { cajas.push(q); o.b.style.transform = `translate(${(x - o.w / 2).toFixed(1)}px,${y.toFixed(1)}px)`; } }
  for (const o of cinturones) { let ok = false; o.w ||= o.b.offsetWidth; if (S.modo === 'mapa') for (let k = 0; k < 24 && !ok; k++) { const a = o.az + k * Math.PI / 12; tmp.copy(escala(new T.Vector3(Math.cos(a) * o.r, 0, Math.sin(a) * o.r), S.real)).project(cam); const x = (tmp.x + 1) / 2 * W - o.w / 2, y = (1 - tmp.y) / 2 * H - 11, q = [x, y, x + o.w, y + 22]; if (tmp.z < 1 && x > 6 && q[2] < W - 62 && y > 60 && y < H - 74 && !cajas.some(c => q[0] < c[2] + 6 && q[2] > c[0] - 6 && q[1] < c[3] && q[3] > c[1])) { ok = true; o.az = a; cajas.push(q); o.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } o.b.style.visibility = ok ? 'visible' : 'hidden'; }
}

/* pasaporte, créditos, pantalla completa */
function pasaporte() {
  const v = MUNDOS.filter(m => S.sellos[m.id]).length, e = MUNDOS.filter(m => S.sellos[m.id]?.m).length;
  $('pasTxt').textContent = e === MUNDOS.length ? 'Visitaste los doce mundos y cumpliste todas las misiones. ¡Eres explorador del sistema solar!' : `${v} de ${MUNDOS.length} mundos visitados y ${e} ${e === 1 ? 'misión cumplida' : 'misiones cumplidas'}.${v < MUNDOS.length ? ' Cada mundo que visitas deja un sello.' : ' Te falta completar las estrellas.'}`;
  $('sellos').innerHTML = MUNDOS.map((m, i) => { const s = S.sellos[m.id]; return `<li class="${s ? 'si' : 'no'}" style="--c:${m.color};--g:${[-7, 5, -3, 8, -5, 4, -8, 3, 6, -4][i % 10]}deg"><div><i style="background-image:url(mapas/${m.archivo}.jpg)"></i>${s?.m ? '<b aria-hidden="true">★</b>' : ''}</div><strong>${m.n}</strong><span>${s ? new Intl.DateTimeFormat(LANG, {day: 'numeric', month: 'short', year: 'numeric'}).format(s.f) + (s.m ? '<br>Misión cumplida' : '') : 'Sin visitar'}</span></li>`; }).join(''); $('borrar').hidden = !v; $('pasaporte').showModal();
}
$('pasBtn').onclick = pasaporte; $('borrar').onclick = () => { if (confirm('¿Borrar todos los sellos y estrellas de este dispositivo?')) { S.sellos = {}; guarda.pon('pasaporte', {}); pintaTira(); botonMision(); $('pasaporte').close(); } };
for (const b of document.querySelectorAll('[data-creditos]')) b.onclick = () => $('creditos').showModal();
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.closest('[data-cierra]')) d.close(); };
const cerrarMenus = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
{ const pide = raiz.requestFullscreen || raiz.webkitRequestFullscreen, sale = document.exitFullscreen || document.webkitExitFullscreen, en = () => !!(document.fullscreenElement || document.webkitFullscreenElement), b = $('plena'); b.hidden = !pide || !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const ver = () => { raiz.classList.toggle('plena', en()); b.setAttribute('aria-label', en() ? 'Minimizar: salir de pantalla completa' : 'Maximizar a pantalla completa'); }; ver(); b.onclick = async () => { try { await (en() ? sale.call(document) : pide.call(raiz, {navigationUI: 'hide'})); } catch (e) { console.warn(e); } }; for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, ver); }

/* ---------- cuadro a cuadro ---------- */
const empuje = s => s < 2 ? 0 : s < 3 ? (s - 2) * .5 : mez(1, .35, sujeta((s - 4.5) / 3.7, 0, 1)); // volumen del motor en el despegue
let antes = performance.now(), mapaT = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const dt = Math.min(.1, (ahora - antes) / 1000); antes = ahora; if (document.hidden) return;
  if (anim) { const u = sujeta((ahora - anim.t0) / anim.dur, 0, 1), e = 1 - (1 - u) ** 3, {de, a} = anim; for (const k of ['az', 'alt']) if (a[k] !== undefined) C[k] = mez(de[k], a[k], e); if (a.d) C.d = Math.exp(mez(Math.log(de.d), Math.log(a.d), e)); if (u >= 1) anim = null; }
  else if (!C.libre && !calma && S.modo === 'mundo' && !S.mision) C.az += dt * .045;
  pasoAuto(dt); if (piedras.visible && !calma) piedras.rotation.y += dt * .006;
  const enM = S.modo === 'mapa' || S.modo === 'viaje';
  if (S.modo === 'viaje') cam.setViewOffset(W, H, W / H < 1.05 ? -W * .05 : -W * .2, H * (bajo.matches ? .16 : W / H < 1.05 ? .2 : .1), W, H); else if (S.modo === 'despegue') cam.clearViewOffset(); // en el viaje la nave sube para dejar sitio al texto
  if (S.modo === 'viaje' && vuelo) pasoVuelo(ahora, dt); else if (S.modo === 'despegue' && salida) pasoDespegue(ahora, dt); else ponCamara();
  son.motor(S.modo === 'viaje' && vuelo && !vuelo.fin ? .15 + .45 * enRuta(vuelo, sujeta((ahora - vuelo.t0) / vuelo.dur, 0, 1)).vel : S.modo === 'despegue' && salida && !salida.fin ? empuje((ahora - salida.t0) / 1000) : 0);
  if (S.modo === 'mapa') {
    if (S.corre) { S.t += dt * DIA * 12; if (new Date(S.t).getFullYear() > 2100) corre(false); } if (cambio) { const u = sujeta((ahora - cambio.t0) / (calma ? 1 : 2600), 0, 1); S.real = mez(cambio.de, cambio.a, suave(u)); ponOrbitas(S.real); if (u >= 1) cambio = null; }
    if (S.corre || cambio || mapaT !== S.t + S.real) { ponPlanetas(); mapaT = S.t + S.real; if (document.activeElement !== $('fecha')) ponFecha(); }
    const g = enMapa[S.id]; naveM.visible = S.real < .3; naveM.position.copy(g.position).add(new T.Vector3(0, Math.max(g.scale.x + .42, bulto({r: g.scale.x, aro: (ANILLOS[S.id] || 0) * g.scale.x, n: _w.copy(ARRIBA).applyQuaternion(g.cuerpo.quaternion)}, ARRIBA) + .32) + Math.sin(ahora / 800) * .03, 0)); naveM.scale.setScalar(.2 * (1 + C.d / 50)); naveM.lookAt(cam.position.clone().setY(naveM.position.y).add(new T.Vector3(6, 0, 0))); naveM.anima(calma ? 0 : ahora / 1000, .15); naveM.pandita.rotation.y = 0;
  }
  rotulos();
  if (!enM && actual) { actual.luz += ((S.luz ? 1 : 0) - actual.luz) * Math.min(1, dt * 5); if (actual.u) actual.u.corre.value = calma ? 0 : ahora * 4e-7 % 1; actual.actualiza(solFijo || solDe(S.id));
    if (naveC.visible) { const v = W / H < 1.05, ini = S.modo === 'inicio', t = calma ? 0 : ahora / 1000, h = .4 * Math.tan(20 * D), w = h * W / H, sz = ini ? (v ? .37 * Math.min(1, w / .076) : .46) : v ? .17 : .26; naveC.scale.setScalar(sz * .08); const [x, y] = ini ? (v ? [.12, -.36] : [.3, .26]) : alLado() ? [.84, -.3] : v ? [-.6, .34] : [-.62, .1];
      const fi = naveC.fiesta && ahora - naveC.fiesta < 2000 && !calma ? (ahora - naveC.fiesta) / 2000 : 0; naveC.position.set((x - lado[0]) * w, (y - lado[1]) * h + Math.sin(t * 1.3) * .0028, -.4); naveC.rotation.set(.3 + Math.sin(t * .9) * .05, .5 + Math.sin(t * .6) * .1 + suave(fi) * Math.PI * 2, -.1 + Math.sin(t * 1.1) * .04); naveC.pandita.rotation.set(0, -.25 + Math.sin(t * .7) * .25, Math.sin(t * 1.7) * .07); naveC.anima(t, .3, false, fi); } }
  r3.render(enM ? mapa : cerca, cam); if (primero) { primero = false; requestAnimationFrame(() => dispatchEvent(new Event('explorer:listo'))); }
}
ponFecha(); escalaBtn(); corre(false); bienvenida(); texto.pon('', false); requestAnimationFrame(cuadro);
window.explorer = {son, autoIr, naveM, naveD, r3, ANILLOS, get vuelo() { return vuelo; }, ruta, enRuta, ponPlanetas, enMapa, HECHOS, S, C, cam, viajar, irMundo, irMapa, mision, toque, pantalla, lugar, POR, MUNDOS, helio, solDe, get actual() { return actual; }, get anim() { return anim; }, W: () => W, H: () => H, T, D};
