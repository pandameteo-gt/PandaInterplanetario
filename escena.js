// Piezas 3D: planetas, anillos, atmósferas, estrellas y la nave de Pandita. Los colores de los mapas se usan tal cual (sRGB).
import * as T from './three.module.min.js?v=4';
export {T};

const ANILLO = `vec4 anillo(float r){ // color y opacidad a r radios: anillos C y B, División de Cassini y anillo A
 if(r<1.239||r>2.27)return vec4(0.);float n=.5+.5*sin(r*190.+3.*sin(r*47.)),a,l;
 if(r<1.527){a=.10+.16*(r-1.239)/.288+.04*n;l=.45;}else if(r<1.951){a=.80+.17*smoothstep(1.55,1.75,r)-.06*n;l=.86+.14*smoothstep(1.55,1.72,r)-.07*n;}
 else if(r<2.027){a=.10;l=.4;}else{a=.62-.05*n;l=.68;if(abs(r-2.214)<.004)a=.05;}
 return vec4(vec3(.93,.85,.72)*l,a);}`;
const VERT = 'varying vec3 vN,vW;varying vec2 vUv;varying float vR;varying vec2 vP;void main(){vUv=uv;vP=position.xz;vR=length(vP);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const PLANETA = `varying vec3 vN,vW;varying vec2 vUv;uniform sampler2D mapa,nubes;uniform vec3 sol,media,tono,polo,centro;uniform float radio,contraste,brillo,luz,conNubes,conAnillos,corre;
${ANILLO}
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),c=texture2D(mapa,vUv).rgb;c=(tono+(c-media)*contraste)*brillo;
 if(conNubes>.5){float k=texture2D(nubes,vec2(vUv.x+corre,vUv.y)).r;c=mix(c,vec3(.97,.98,1.),smoothstep(.12,.95,k)*.8);}
 float d=dot(n,sol),l=pow(max(d,0.),.8);
 if(conAnillos>.5){vec3 p=(vW-centro)/radio;float s=dot(sol,polo),t=-dot(p,polo)/s;if(t>0.)l*=1.-.8*anillo(length(p+t*sol)).a;}
 float f=max(dot(n,v),0.);l=mix(l,.35+.65*pow(f,.6),luz);
 gl_FragColor=vec4(c*(l+.018),1.);}`;
const DISCO = `varying vec3 vN,vW;varying float vR;uniform vec3 sol,polo,centro;uniform float radio,luz;
${ANILLO}
void main(){vec4 r=anillo(vR);if(r.a<.01)discard;vec3 p=(vW-centro)/radio;float b=dot(p,sol),k=1.;
 if(b<0.&&length(p-b*sol)<.965)k=.06;vec3 v=cameraPosition-vW;if(dot(sol,polo)*dot(v,polo)<0.)k*=.35;gl_FragColor=vec4(r.rgb*mix(k,1.,luz),r.a);}`;
// Anillos de Júpiter, Urano y Neptuno. Radios en km (USGS y fichas de la NASA) entre el radio ecuatorial de cada planeta. Los que miden pocos km se dibujan con un grosor mínimo en pantalla
// y todos con más brillo del real: así se avisa en la ficha. [desde, hasta, opacidad, color, grosor mínimo en píxeles, borde difuso]
const DIFUSO = .03, AROS = {
  Jupiter: {km: 71492, ext: 129200, lista: [[100000, 122800, .09, [.62, .55, .55], 0, .12], [122800, 129200, .42, [.80, .57, .41], 0, .012], [129200, 214200, .05, [.70, .50, .40], 0, .25]]}, // halo, principal y Gossamer
  Uranus: {km: 25559, ext: 51207, lista: [[37850, 41350, .07, [.50, .52, .56], 0, DIFUSO], ...[[41837, 2, .34], [42234, 3, .36], [42571, 3, .36], [44718, 8, .56], [45661, 8, .54], [47176, 2, .36], [47627, 4, .52], [48300, 5, .54], [50024, 2, .2]].map(([k, w, a]) => [k - w / 2, k + w / 2, a, [.47, .48, .51], 1.2, 0]), [51091, 51207, .92, [.62, .63, .66], 2.4, 0], // zeta, 6, 5, 4, alfa, beta, eta, gamma, delta, lambda y épsilon
    [66100, 69900, .07, [.72, .45, .38], 0, .04], [86000, 103000, .06, [.38, .52, .80], 0, .15]]}, // nu, rojizo, y mu, azulado
  Neptune: {km: 24764, ext: 62957, lista: [[40900, 42900, .16, [.60, .52, .48], 0, DIFUSO], [53143, 53256, .72, [.68, .57, .51], 1.6, 0], [53200, 57200, .12, [.60, .52, .48], 0, .01], [57150, 57250, .3, [.64, .54, .49], 1.1, 0], [62907, 62957, .66, [.68, .57, .51], 1.4, 0]], // Galle, Le Verrier, Lassell, Arago y Adams
    arcos: [[0, 9.6], [11.5, 3], [15, 1], [24, 4.1], [33, 1]]}}; // Fraternité, Égalité 2 y 1, Liberté y Courage: orden y ancho en grados; dónde caen hoy no se calcula
export const ANILLOS = {Saturn: 2.3, ...Object.fromEntries(Object.entries(AROS).map(([k, a]) => [k, a.ext / a.km]))}; // borde de los anillos principales, en radios del planeta
const n3 = v => v.toFixed(5), discoDe = (id, lejos) => { const {km, lista, arcos, ext} = AROS[id]; return `varying vec3 vN,vW;varying vec2 vP;uniform vec3 sol,polo,centro;uniform float radio,luz;vec4 A=vec4(0.);float px;
void pon(float r,float a,float b,float op,vec3 c,float m,float s){float g=max(b-a,min(m*px,.03))*.5,k=(a+b)*.5,e=px*.6+s;float q=op*smoothstep(k-g-px*.6,k-g+e,r)*(1.-smoothstep(k+g-e,k+g+px*.6,r)),t=A.a+q*(1.-A.a);if(t>0.)A=vec4(mix(A.rgb,c,q/t),t);}
void main(){float r=length(vP);px=max(fwidth(r),1e-5);${lista.filter(l => !lejos || l[0] < ext).map(([a, b, op, c, m, s]) => `pon(r,${n3(a / km)},${n3(b / km)},${n3(op)},vec3(${c.map(n3)}),${n3(m)},${n3(s)});`).join('')}
 ${arcos ? `float g=degrees(atan(-vP.y,vP.x)),q=0.;${arcos.map(([c, w]) => `q=max(q,1.-smoothstep(${n3(w / 2)},${n3(w / 2 + .5)},abs(g-${n3(c)})));`).join('')}if(q>0.)pon(r,${n3(62907 / km)},${n3(62957 / km)},.95*q,vec3(1.,.87,.77),4.,0.);` : ''}
 if(A.a<.004)discard;vec3 p=(vW-centro)/radio;float b=dot(p,sol),k=1.;if(b<0.&&length(p-b*sol)<.975)k=.06;gl_FragColor=vec4(A.rgb*mix(k,1.,luz),A.a);}`; };
const AIRE = `varying vec3 vN,vW;uniform vec3 sol,color;uniform float fuerza,luz;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float i=pow(clamp(-dot(n,v)/.42,0.,1.),3.);gl_FragColor=vec4(color,i*fuerza*mix(smoothstep(-.35,.45,dot(n,sol)),1.,luz));}`;
// achatamiento, contraste del mapa, brillo, color y fuerza del aire
const ASPECTO = {Mercury: [0, 1, 1.35], Venus: [0, .28, 1.12, '#ffe9b8', .55], Earth: [.003, 1, 1.3, '#6db3ff', .95], Moon: [0, 1.12, 1.25], Mars: [.006, .82, 1.18, '#ffb48a', .3],
  Jupiter: [.065, 1.05, 1.12], Saturn: [.098, 1, 1.1], Uranus: [.023, .6, 1.02, '#bdf3f5', .4], Ceres: [0, 1, 1.12], Pluto: [0, 1, 1.12, '#8fb8ff', .3], Neptune: [.017, .9, 1.04, '#a5d4f7', .45]};
const NADA = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); NADA.needsUpdate = true;

export function textura(img) { const t = new T.Texture(img); t.anisotropy = 8; t.wrapS = T.RepeatWrapping; t.needsUpdate = true;
  const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, img.height * .2, img.width, img.height * .6, 0, 0, 1, 1); t.media = [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); return t; }

export function resplandor(color, borde) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, color); g.addColorStop(borde, color); g.addColorStop(Math.min(.99, borde + .12), 'rgba(255,170,70,.28)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.Sprite(new T.SpriteMaterial({map: t, blending: T.AdditiveBlending, depthWrite: false, transparent: true})); }

// Un mundo de radio 1. .cuerpo gira con el planeta; actualiza(sol, polo) después de moverlo.
export function mundo(id, tex, nubes, seg = 96) {
  const g = new T.Group(), cuerpo = new T.Group(); g.add(cuerpo); g.cuerpo = cuerpo; const us = []; g.luz = 0;
  if (id === 'Sun') {
    const t = tex.clone(); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; cuerpo.add(g.bola = new T.Mesh(new T.SphereGeometry(1, seg, seg / 2), new T.MeshBasicMaterial({map: t, color: '#ffe2b0'})));
    const s = resplandor('rgba(255,214,130,.55)', .3); s.scale.setScalar(5); g.add(s); g.actualiza = () => {}; return g;
  }
  const [f, contraste, brillo, aire, fuerza] = ASPECTO[id], geo = new T.SphereGeometry(1, seg, seg / 2); geo.scale(1, 1 - f, 1);
  const comun = {sol: {value: new T.Vector3(1, 0, 0)}, polo: {value: new T.Vector3(0, 1, 0)}, centro: {value: new T.Vector3()}, radio: {value: 1}, luz: {value: 0}};
  const u = {...comun, mapa: {value: tex}, nubes: {value: nubes || NADA}, media: {value: new T.Vector3(...tex.media)}, tono: {value: id === 'Venus' ? new T.Vector3(.93, .89, .77) : id === 'Mars' ? new T.Vector3(.69, .44, .31) : new T.Vector3(...tex.media)}, contraste: {value: contraste}, brillo: {value: brillo}, conNubes: {value: nubes ? 1 : 0}, conAnillos: {value: id === 'Saturn' ? 1 : 0}, corre: {value: 0}};
  cuerpo.add(g.bola = new T.Mesh(geo, new T.ShaderMaterial({vertexShader: VERT, fragmentShader: PLANETA, uniforms: u}))); g.u = u;
  if (id === 'Saturn') { const r = new T.RingGeometry(1.2, 2.3, 180, 1); r.rotateX(-Math.PI / 2); cuerpo.add(g.aro = new T.Mesh(r, new T.ShaderMaterial({vertexShader: VERT, fragmentShader: DISCO, uniforms: comun, side: T.DoubleSide, transparent: true, depthWrite: false}))); }
  if (AROS[id]) { const {km, lista, ext} = AROS[id], lejos = seg < 100, r = new T.RingGeometry(lista[0][0] / km - .02, (lejos ? ext : lista.at(-1)[1]) / km + .06, 256, 1); r.rotateX(-Math.PI / 2); cuerpo.add(g.anillos = new T.Mesh(r, new T.ShaderMaterial({vertexShader: VERT, fragmentShader: discoDe(id, lejos), uniforms: comun, side: T.DoubleSide, transparent: true, depthWrite: false}))); g.anillos.renderOrder = 1; }
  if (aire) g.add(new T.Mesh(new T.SphereGeometry(1.1, 64, 32), new T.ShaderMaterial({vertexShader: VERT, fragmentShader: AIRE, uniforms: {sol: comun.sol, luz: comun.luz, color: {value: new T.Color(aire).convertLinearToSRGB()}, fuerza: {value: fuerza}}, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending})));
  g.actualiza = sol => { comun.sol.value.copy(sol); g.getWorldPosition(comun.centro.value); comun.radio.value = g.scale.x; comun.polo.value.set(0, 1, 0).applyQuaternion(cuerpo.quaternion); comun.luz.value = g.luz; };
  return g;
}

// Estrellas reales (J2000) sobre una esfera lejana. eje: función que pasa de ecuatorial a la escena.
export function estrellas(lista, eje, R) {
  const p = [], c = [], s = [], col = new T.Color();
  for (const [ra, de, mag, bv] of lista) { const a = ra * Math.PI / 180, d = de * Math.PI / 180, v = eje([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]); p.push(v.x * R, v.y * R, v.z * R);
    const k = Math.min(1, .25 + (5.8 - mag) * .17); if (bv < .3) col.set('#cfe0ff'); else if (bv < .9) col.set('#fff6e8'); else col.set('#ffd2a0'); c.push(col.r * k, col.g * k, col.b * k); s.push(Math.max(1.3, 4.6 - mag * .62)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('tam', new T.Float32BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({uniforms: {dpr: {value: 1}}, transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: 'attribute float tam;uniform float dpr;varying vec3 vC;void main(){vC=color;gl_PointSize=tam*dpr;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC,smoothstep(1.,.2,r));}'});
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -1; return o;
}

// Pandita y su platillo, modelados según la hoja de vistas de Joel. Miran hacia +z.
export const PUNTOS = ['#ff3d9a', '#ffd21f', '#22a7ff', '#5fdb3c', '#ff8f14', '#8b52ff'];
const B = new T.SphereGeometry(1, 40, 28), lienzoDe = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
const pelo = lienzoDe(256, 256, x => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const a = i * 2.4; x.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)'; x.beginPath(); const u = (i * 97.3) % 256, v = (i * 57.7 + i * i * .013) % 256; x.moveTo(u, v); x.lineTo(u + Math.cos(a) * 1.5, v + 4); x.stroke(); } }); pelo.wrapS = pelo.wrapT = T.RepeatWrapping; pelo.repeat.set(5, 3);
const liso = (color, roughness = .38, metalness = 0, luz = 0) => new T.MeshStandardMaterial({color, roughness, metalness, emissive: color, emissiveIntensity: luz});
const peluche = (color, halo, luz = .1, rostro) => { const m = new T.MeshStandardMaterial({color, emissive: color, emissiveIntensity: luz, roughness: 1, bumpMap: pelo, bumpScale: .55}); m.onBeforeCompile = s => { s.uniforms.halo = {value: new T.Color(halo)}; s.fragmentShader = 'uniform vec3 halo;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += halo * pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 2.5);');
  if (rostro) { s.uniforms.cara = {value: cara}; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); s.fragmentShader = 'uniform sampler2D cara; varying vec3 vL;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec3 cr = mix(vec3(1.), texture2D(cara, vL.xy * vec2(1. - .7 * vL.x * vL.x, 1.) / vec2(.973, .734) + .5).rgb, smoothstep(0., .13, vL.z)); diffuseColor.rgb *= cr; totalEmissiveRadiance *= cr;'); } }; m.customProgramCacheKey = () => 'peluche' + !!rostro; return m; };
const pieza = (en, geo, mat, [x, y, z] = [0, 0, 0], s = 1) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); en.add(o); return o; };
const M_ = {}, mat = () => M_.crema ? M_ : (Object.assign(M_, {crema: liso('#fff3dc', .42, 0, .3), negro: liso('#201d2b', .3), lila: liso('#b9b4da', .45, 0, .32), gris: liso('#5b5966', .5, 0, .2), hueco: liso('#4d4b61', .7), oro: liso('#f2ab25', .28, .35), blanco: peluche('#fdeadf', '#4a3a34', .26, true), oscuro: peluche('#2b2524', '#3b3230'), tinta: liso('#17131a', .15), brillo: new T.MeshBasicMaterial({color: '#ffffff'}), azul: liso('#24276a', .85, 0, .12),
  capa: new T.MeshStandardMaterial({roughness: .85, side: T.DoubleSide, map: Object.assign(lienzoDe(1536, 384, (x, w, h) => { x.fillStyle = '#23265f'; x.fillRect(0, 0, w, h); const e = (u, v, r) => { x.fillStyle = '#ffd34a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; x.lineTo(u + Math.cos(a) * q, v + Math.sin(a) * q * 1.15); } x.fill(); };
    for (let i = 0; i < 130; i++) { x.fillStyle = i % 3 ? '#e8b63c' : '#fff0b8'; x.beginPath(); x.arc((i * 211.7) % w, 60 + (i * 83.1) % (h - 90), 1.6 + i % 3 * .9, 0, 7); x.fill(); }
    for (const [ox, c] of [[120, [[0, 250], [90, 170], [170, 235], [270, 150], [350, 215]]], [1010, [[0, 210], [85, 130], [165, 225], [265, 190], [345, 270]]], [520, [[0, 190], [70, 260], [150, 215]]], [850, [[0, 230], [70, 170], [120, 250]]]]) { x.strokeStyle = '#f0b93a'; x.lineWidth = 4; x.beginPath(); c.forEach(([u, v]) => x.lineTo(ox + u, v)); x.stroke(); c.forEach(([u, v], i) => e(ox + u, v, i % 2 ? 13 : 20)); } e(w / 2, 210, 40); }), {colorSpace: T.SRGBColorSpace})})}), M_.capa.emissive.set('#ffffff'), M_.capa.emissiveMap = M_.capa.map, M_.capa.emissiveIntensity = .16, M_);

// La capa: abierta por delante, con caída y ruedo ondulado. u de -1 a 1 (0 = espalda), v de 0 (cuello) a 1 (ruedo).
const puntoCapa = (u, v) => { const a = Math.PI + u * (Math.PI - .12 - .62 * v), q = .3 + .41 * v ** .72 + .024 * v * Math.cos(a * 7); return new T.Vector3(Math.sin(a) * q * 1.06, .02 - .42 * v ** 1.35 + .03 * v * Math.cos(a * 5 + 1), Math.cos(a) * q * .95); };
// El rostro, trazado sobre el dibujo de Joel: unidades de su hoja, con el centro de la cara en 0,0. Se proyecta de frente sobre la cabeza.
const cara = lienzoDe(1024, 1024, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.setTransform(W / 640, 0, 0, W / 471, W / 2, W / 2); const el = (u, v, a, b, c, g = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(u, v, a, b, g, 0, 7); x.fill(); };
  for (const l of [1, -1]) { const g = x.createRadialGradient(l * 215, 85, 5, l * 215, 85, 95); g.addColorStop(0, 'rgba(255,190,165,.4)'); g.addColorStop(1, 'rgba(255,190,165,0)'); x.fillStyle = g; x.fillRect(l * 215 - 95, -10, 190, 190); }
  const mancha = [[62, -105], [82, -130], [120, -133], [158, -105], [196, -58], [222, -8], [226, 25], [210, 46], [180, 48], [142, 26], [104, -14], [74, -58]];
  for (const l of [1, -1]) { const P = mancha.map(([u, v]) => [l * u, v]), n = P.length; x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const a = P[n - 1]; x.moveTo((a[0] + p[0]) / 2, (a[1] + p[1]) / 2); } x.quadraticCurveTo(...p, ...m); }); x.fillStyle = '#2f2928'; x.fill(); x.strokeStyle = '#2f2928'; x.lineWidth = 1.6;
    for (let i = 0; i < 260; i++) { const k = i / 260 * n, a = P[Math.floor(k)], b = P[(Math.floor(k) + 1) % n], z = P[(Math.floor(k) + n - 1) % n], f = k % 1, w = [(1 - f) ** 2 / 2, .5 + f * (1 - f), f * f / 2], u = z[0] * w[0] + a[0] * w[1] + b[0] * w[2], v = z[1] * w[0] + a[1] * w[1] + b[1] * w[2], h = Math.hypot(u - l * 142, v + 42), t = 3 + i * 7 % 4; x.beginPath(); x.moveTo(u, v); x.lineTo(u + (u - l * 142) / h * t, v + (v + 42) / h * t + 1); x.stroke(); }
    el(l * 107, -48, 38, 38, '#f7ebe3'); el(l * 100, -47, 32, 33, '#0d0a0c'); el(l * 100, -36, 20, 15, 'rgba(120,96,88,.35)'); el(l * 100 + 10, -59, 8.5, 9, '#fff'); el(l * 100 - 9, -33, 3.5, 3.5, 'rgba(255,255,255,.7)'); }
  el(0, 22, 64, 34, 'rgba(255,255,255,.55)'); x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-48, 55); x.quadraticCurveTo(-20, 60, 0, 47); x.quadraticCurveTo(20, 60, 48, 55); x.quadraticCurveTo(0, 86, -48, 55); x.fillStyle = '#d9655c'; x.fill();
  x.strokeStyle = '#2a1a1a'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(-78, 32); x.bezierCurveTo(-58, 62, -20, 66, 0, 46); x.bezierCurveTo(20, 66, 58, 62, 78, 31); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(0, 5); x.lineTo(0, 46); x.strokeStyle = 'rgba(70,45,45,.35)'; x.stroke(); }); cara.colorSpace = T.SRGBColorSpace; cara.anisotropy = 8;
const craneo = (() => { const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), b = Math.max(0, .35 - y) * .13 * (y > -.7 ? 1 : Math.max(0, (y + 1) / .3)); p.setXYZ(i, x * .415 * (1 + b), y * .335, z * .355 * (1 + b * .5) + (z > 0 ? .105 * Math.exp(-((x * .415 / .15) ** 2) - ((y * .335 + .025) / .095) ** 2) : 0)); } g.computeVertexNormals(); return g; })(); // más ancho en los cachetes
export function pandita() {
  const p = new T.Group(), m = mat();
  pieza(p, B, m.oscuro, [0, -.24, 0], [.36, .34, .32]);
  for (const l of [1, -1]) { const b = pieza(p, B, m.oscuro, [l * .235, -.17, .3], [.115, .115, .24]); b.rotation.set(.12, -l * .5, 0); pieza(p, B, m.oscuro, [l * .115, -.2, .47], [.105, .095, .1]); }
  const NU = 72, NV = 14, pos = [], uv = [], ix = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = puntoCapa(i / NU * 2 - 1, j / NV); pos.push(q.x, q.y, q.z); uv.push(i / NU, 1 - j / NV); if (i < NU && j < NV) { const a = j * (NU + 1) + i; ix.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); pieza(p, g, m.capa);
  const orilla = []; for (let j = 1; j <= 10; j++) orilla.push(puntoCapa(-1, j / 10)); for (let i = 1; i < 60; i++) orilla.push(puntoCapa(i / 30 - 1, 1)); for (let j = 10; j >= 1; j--) orilla.push(puntoCapa(1, j / 10)); pieza(p, new T.TubeGeometry(new T.CatmullRomCurve3(orilla), 160, .014, 8), m.oro);
  const cuello = pieza(p, new T.TorusGeometry(.285, .085, 18, 56), m.azul, [0, .055, .005], [1.12, .98, 1]); cuello.rotation.x = Math.PI / 2 + .2;
  const br = pieza(p, new T.CylinderGeometry(.062, .062, .03, 28), m.oro, [0, -.045, .372]); br.rotation.x = Math.PI / 2 - .15; pieza(p, new T.TorusGeometry(.045, .008, 8, 28), m.oro, [0, -.043, .39]);
  const c = p.cabeza = new T.Group(); c.position.y = .33; p.add(c); pieza(c, craneo, m.blanco);
  for (const l of [1, -1]) pieza(c, B, m.oscuro, [l * .345, .235, -.05], [.158, .155, .11]).rotation.z = -l * .5; pieza(c, B, m.tinta, [0, .03, .432], [.062, .038, .04]); pieza(c, B, m.brillo, [-.012, .053, .462], [.018, .006, .006]); return p;
}

export function nave() {
  const n = new T.Group(), m = mat(), V = (r, y) => new T.Vector2(r, y), torno = (pts, mm) => pieza(n, new T.LatheGeometry(new T.SplineCurve(pts).getPoints(28), 80), mm);
  torno([V(0, -.55), V(.5, -.545), V(.86, -.44), V(1.08, -.27), V(1.15, -.17)], m.lila); torno([V(1.15, -.18), V(1.19, -.08), V(1.19, .04), V(1.16, .13)], m.negro); torno([V(1.16, .12), V(1.13, .23), V(1.05, .35), V(.97, .41), V(.93, .42)], m.crema);
  for (const s of [m.lila, m.negro, m.crema]) s.side = T.DoubleSide; pieza(n, new T.TorusGeometry(.93, .028, 14, 90), m.crema, [0, .42, 0]).rotation.x = Math.PI / 2;
  const fondo = torno([V(.92, .41), V(.86, .3), V(.7, .2), V(0, .18)], m.hueco); m.hueco.side = T.DoubleSide;
  const L = 18, cc = new T.Color(), cd = new T.Color('#ffffff'), mm = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), tam = new T.Vector3(), foco = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial(), L), E = new T.Euler();
  for (let i = 0; i < L; i++) { const a = (i + .5) / L * Math.PI * 2; foco.setMatrixAt(i, mm.compose(pos.set(Math.sin(a) * 1.185, -.02, Math.cos(a) * 1.185), q.setFromEuler(E.set(0, a, 0)), tam.set(.088, .088, .03))); foco.setColorAt(i, cc.set(PUNTOS[i % 6])); } foco.frustumCulled = false; n.add(foco);
  const huella = new T.Group(); huella.position.set(0, .285, 1.098); huella.rotation.x = -.62; huella.scale.setScalar(1.2); n.add(huella); pieza(huella, B, m.negro, [0, -.045, 0], [.085, .062, .014]); for (const [x, y, g] of [[-.12, .03, .5], [-.045, .085, .15], [.045, .085, -.15], [.12, .03, -.5]]) pieza(huella, B, m.negro, [x, y, 0], [.028, .04, .012]).rotation.z = g;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; pieza(n, B, m.gris, [Math.sin(a) * .7, -.52, Math.cos(a) * .7], [.12, .15, .12]); }
  pieza(n, new T.CylinderGeometry(.16, .24, .16, 28), m.hueco, [0, .32, .56]); pieza(n, new T.CylinderGeometry(.03, .035, .22, 14), m.negro, [0, .43, .6]); pieza(n, B, m.oro, [0, .53, .64], .08);
  // Boquillas de las burbujas: una atrás, entre dos luces de la banda, y otra abajo para despegar
  const boca = (x, y, z, giro, r) => { const b = new T.Group(); b.position.set(x, y, z); b.rotation.x = giro; n.add(b); const aro = (pts, mm) => pieza(b, new T.LatheGeometry(pts.map(([a, c]) => V(a * r, c)), 40), mm); aro([[1.12, -.04], [1.1, .02], [1, .05], [.86, .062], [.74, .05], [.7, .02]], m.gris); aro([[.72, .025], [.5, -.005], [0, -.012]], m.hueco); return b; };
  n.boquilla = boca(0, -.02, -1.19, -Math.PI / 2, .108); n.salida = boca(0, -.568, 0, Math.PI, .15);
  const p = n.pandita = pandita(); p.position.y = .69; p.scale.setScalar(1.06); n.add(p);
  const vidrio = new T.Mesh(new T.LatheGeometry(new T.SplineCurve([V(.9, .42), V(.915, .62), V(.87, .92), V(.74, 1.22), V(.5, 1.46), V(.25, 1.56), V(.001, 1.585)]).getPoints(40), 72), new T.ShaderMaterial({transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n,v;void main(){vec3 N=normalize(n);float d=abs(dot(N,normalize(v))),f=1.-d,b=smoothstep(.9,.96,dot(N,normalize(vec3(.62,.42,.66))))*.26+smoothstep(.95,.975,dot(N,normalize(vec3(-.72,.3,.6))))*.14;gl_FragColor=vec4(mix(vec3(.80,.80,.98),vec3(1.),b),.04+.6*pow(f,3.2)+b);}'})); vidrio.renderOrder = 3; n.add(vidrio);
  const antena = n.antena = new T.Group(); antena.position.set(0, 1.55, -.2); antena.rotation.x = -.28; n.add(antena); pieza(antena, B, m.crema, [0, 0, 0], [.13, .075, .13]); pieza(antena, new T.CylinderGeometry(.02, .036, .26, 14), m.negro, [0, .17, 0]); pieza(antena, B, liso(PUNTOS[0], .3), [0, .34, 0], .085).material.emissive.set('#c01a66'), antena.children.at(-1).material.emissiveIntensity = .5;
  const M = 30, bur = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({roughness: .35, emissive: '#ffffff', emissiveIntensity: .1}), M); for (let i = 0; i < M; i++) bur.setColorAt(i, cc.set(PUNTOS[i % 6])); bur.frustumCulled = false; n.add(bur); q.identity(); const q0 = new T.Quaternion();
  // t en segundos, k fuerza de 0 a 1, abajo: despega hacia arriba, fiesta de 0 a 1
  n.anima = (t, k, abajo = false, fiesta = 0) => {
    antena.rotation.z = Math.sin(t * 3.1) * .1; for (let i = 0; i < L; i++) foco.setColorAt(i, cc.set(PUNTOS[i % 6]).lerp(cd, .18 * Math.max(0, Math.sin(t * 4 - i * .55)) ** 3)); foco.instanceColor.needsUpdate = true;
    for (let i = 0; i < M; i++) { const a = i * i * 1.7 + i, f = (t * (.35 + k * .5) + i * .7549) % 1; let s;
      if (fiesta) { const h = 1 - 2 * (i + .5) / M, b = i * 2.399, w = Math.sqrt(1 - h * h), d = .8 + 2.4 * Math.sqrt(fiesta); pos.set(Math.cos(b) * w * d, h * d + .3 - fiesta * fiesta, Math.sin(b) * w * d); s = .15 * (1 - fiesta); }
      else { const ancho = .03 + f * (abajo ? .55 : .5), l = f * (.5 + 2.3 * k), x = Math.cos(a) * ancho, y = Math.sin(a) * ancho; abajo ? pos.set(x * 1.5, -.57 - l, y * 1.5) : pos.set(x * 1.4, y * .7 - .02, -1.22 - l); s = (.05 + .085 * k) * Math.sin(Math.PI * Math.min(1, f * 1.05 + .02)) * (.6 + (i * 7 % 5) * .16) * Math.min(1, k * 8); }
      tam.setScalar(Math.max(1e-4, s)); bur.setMatrixAt(i, mm.compose(pos, q0, tam)); }
    bur.instanceMatrix.needsUpdate = true; };
  n.anima(0, .2); return n;
}

// Banderita de misión cumplida, con Pandita al lado. El suelo es y = 0.
export function bandera(color) {
  const g = new T.Group(), m = mat(), p = pandita(); p.position.set(-.3, .64, 0); g.add(p); for (const l of [1, -1]) pieza(p, B, m.oscuro, [l * .15, -.56, .08], [.12, .09, .16]);
  pieza(g, new T.CylinderGeometry(.022, .022, 1.5, 10), m.crema, [.3, .75, .1]); pieza(g, B, m.oro, [.3, 1.52, .1], .06);
  const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(.62, -.2); f.lineTo(0, -.42); f.closePath(); const t = liso(color, .6); t.emissive.set(color); t.emissiveIntensity = .25; pieza(g, new T.ExtrudeGeometry(f, {depth: .03, bevelEnabled: false}), t, [.32, 1.46, .085]); return g;
}

// Rocas para la visita a Ceres: muchas más juntas que en la realidad.
export function rocas() {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .82 + .16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + .12 * Math.sin(v.z * 4.3 + v.x * 2) + .05 * Math.sin(v.y * 11 + v.z * 9); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * .8, v.z); } g.computeVertexNormals();
  const N = 230, o = new T.InstancedMesh(g, new T.MeshStandardMaterial({roughness: 1}), N), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), c = new T.Color(); o.frustumCulled = false;
  for (let i = 0; i < N; i++) { const h = (1 - 2 * (i + .5) / N) * .45, a = i * 2.399, d = 17 + (i * 7.31) % 26, w = Math.sqrt(1 - h * h), k = .06 + ((i * 13.7) % 1) ** 0 * .05 + ((i * .377) % 1) ** 4 * .75; v.set(Math.cos(a) * w * d, h * d, Math.sin(a) * w * d); s.set(k, k * (.7 + (i % 5) * .08), k); o.setMatrixAt(i, m.compose(v, q.setFromEuler(e.set(i, i * 1.7, i * .6)), s)); o.setColorAt(i, c.set(['#8f857a', '#6f6861', '#a39584', '#7d7068'][i % 4])); } return o;
}
export function luces(en) { const h = new T.HemisphereLight('#dfe8ff', '#4a3f63', 1.5), d = new T.DirectionalLight('#fff1d6', 2.6); d.position.set(2.5, 3.5, 4); en.add(h, d, d.target); return d; }

// Rayas de velocidad delante de la cámara
export function rayas() { const N = 150, p = new Float32Array(N * 6), g = new T.BufferGeometry(), q = Array.from({length: N}, () => { const a = Math.random() * 7, r = 1.2 + Math.random() * 5; return [Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 30]; });
  g.setAttribute('position', new T.BufferAttribute(p, 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({color: '#cfdcff', transparent: true, opacity: 0, depthWrite: false})); o.frustumCulled = false;
  o.corre = (dt, v) => { o.visible = v > .02; o.material.opacity = .55 * v; q.forEach((s, i) => { s[2] += dt * 26 * v; if (s[2] > 0) s[2] -= 30; p.set([s[0], s[1], s[2], s[0], s[1], s[2] - 1.6 * v], i * 6); }); g.attributes.position.needsUpdate = true; }; return o; }
