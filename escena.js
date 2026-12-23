// Piezas 3D: planetas, anillos, atmósferas, estrellas y la nave de Pandita. Los colores de los mapas se usan tal cual (sRGB).
import * as T from './three.module.min.js?v=2';
export {T};

const ANILLO = `vec4 anillo(float r){ // color y opacidad a r radios: anillos C y B, División de Cassini y anillo A
 if(r<1.239||r>2.27)return vec4(0.);float n=.5+.5*sin(r*190.+3.*sin(r*47.)),a,l;
 if(r<1.527){a=.10+.16*(r-1.239)/.288+.04*n;l=.45;}else if(r<1.951){a=.80+.17*smoothstep(1.55,1.75,r)-.06*n;l=.86+.14*smoothstep(1.55,1.72,r)-.07*n;}
 else if(r<2.027){a=.10;l=.4;}else{a=.62-.05*n;l=.68;if(abs(r-2.214)<.004)a=.05;}
 return vec4(vec3(.93,.85,.72)*l,a);}`;
const VERT = 'varying vec3 vN,vW;varying vec2 vUv;varying float vR;void main(){vUv=uv;vR=length(position.xz);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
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
const AIRE = `varying vec3 vN,vW;uniform vec3 sol,color;uniform float fuerza,luz;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float i=pow(clamp(-dot(n,v)/.42,0.,1.),3.);gl_FragColor=vec4(color,i*fuerza*mix(smoothstep(-.35,.45,dot(n,sol)),1.,luz));}`;
// achatamiento, contraste del mapa, brillo, color y fuerza del aire
const ASPECTO = {Mercury: [0, 1, 1.35], Venus: [0, .28, 1.12, '#ffe9b8', .55], Earth: [.003, 1, 1.3, '#6db3ff', .95], Moon: [0, 1.12, 1.25], Mars: [.006, .82, 1.18, '#ffb48a', .3],
  Jupiter: [.065, 1.05, 1.12], Saturn: [.098, 1, 1.1], Uranus: [.023, .6, 1.02, '#bdf3f5', .4], Neptune: [.017, .9, 1.04, '#a5d4f7', .45]};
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

// Dibujo animado en 3D: tres tonos planos y contorno de tinta.
export const PUNTOS = ['#ff3d9a', '#ffd92e', '#35b8ff', '#54d66a', '#ff8a2b', '#7a6bff'];
const tonos = new T.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, T.RedFormat); tonos.minFilter = tonos.magFilter = T.NearestFilter; tonos.needsUpdate = true;
const toon = (color, brillo = 0) => new T.MeshToonMaterial({color, gradientMap: tonos, emissive: color, emissiveIntensity: brillo, side: T.DoubleSide});
const tinta = (grosor, color = '#0a0a12') => { const m = new T.MeshBasicMaterial({color, side: T.BackSide}); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${grosor.toFixed(4)};`); }; m.customProgramCacheKey = () => 't' + grosor; return m; };
const GRUESA = tinta(.03), B = new T.SphereGeometry(1, 36, 24);
const pieza = (en, geo, mat, [x, y, z] = [0, 0, 0], s = 1, borde = false) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); en.add(o); if (borde) { const b = new T.Mesh(geo, borde); o.add(b); } return o; };

// Pandita: cabeza grande, capa azul y broche dorado. Mide cerca de 1 de alto.
export function pandita() {
  const p = new T.Group(), blanco = toon('#fffdf5', .12), negro = toon('#1b1a24'), azul = toon('#2f55c8', .1), oro = toon('#ffc94d', .2), rosa = toon('#ff9db8', .2), pinta = new T.MeshBasicMaterial({color: '#0a0a12'}), luz = new T.MeshBasicMaterial({color: '#ffffff'});
  const cuerpo = pieza(p, B, azul, [0, -.34, 0], [.3, .28, .26]); cuerpo.name = 'cuerpo'; pieza(p, B, oro, [0, -.2, .24], [.07, .07, .035]);
  for (const l of [1, -1]) { const b = pieza(p, B, negro, [l * .3, -.3, .1], [.1, .17, .1]); b.rotation.z = l * .6; }
  const c = p.cabeza = new T.Group(); c.position.y = .14; p.add(c); const f = pieza(c, B, blanco, [0, 0, 0], [.42, .37, .37], tinta(.045));
  for (const l of [1, -1]) {
    pieza(c, B, negro, [l * .31, .3, -.02], [.14, .14, .09], tinta(.2, '#fffdf5')); const o = pieza(c, B, negro, [l * .165, .02, .295], [.105, .13, .06]); o.rotation.set(0, l * .45, l * .5);
    pieza(c, B, luz, [l * .155, .035, .345], [.055, .062, .03]); pieza(c, B, pinta, [l * .148, .035, .368], [.036, .043, .02]); pieza(c, B, luz, [l * .158, .055, .386], [.013, .013, .008]); pieza(c, B, rosa, [l * .27, -.11, .24], [.05, .032, .025]).rotation.y = l * .8;
  }
  pieza(c, B, blanco, [0, -.1, .3], [.12, .085, .09]); pieza(c, B, pinta, [0, -.055, .385], [.048, .033, .026]); const boca = pieza(c, new T.TorusGeometry(.045, .011, 8, 20, Math.PI), pinta, [0, -.105, .385]); boca.rotation.z = Math.PI; return p;
}

// El platillo de Pandita. Mira hacia +z y deja burbujas de colores en vez de fuego.
export function nave() {
  const n = new T.Group(), blanco = toon('#fffdf5', .1), negro = toon('#191820'), oro = toon('#ffc94d', .15), V = (r, y) => new T.Vector2(r, y), torno = (pts, mat, borde) => pieza(n, new T.LatheGeometry(new T.SplineCurve(pts).getPoints(20), 64), mat, undefined, 1, borde);
  torno([V(0, -.44), V(.45, -.41), V(.82, -.27), V(1.06, -.09)], toon('#d9dbe8', .08)); torno([V(1.05, -.1), V(1.17, -.05), V(1.19, .03), V(1.1, .11)], negro); torno([V(1.12, .1), V(.98, .22), V(.8, .31), V(.64, .36)], blanco);
  for (const [r, y, g, m] of [[1.08, -.1, .035, blanco], [1.12, .11, .035, blanco], [.67, .36, .06, negro]]) pieza(n, new T.TorusGeometry(r, g, 12, 64), m, [0, y, 0]).rotation.x = Math.PI / 2;
  n.focos = Array.from({length: 12}, (_, i) => { const a = (i + .5) / 12 * Math.PI * 2; return pieza(n, B, toon(PUNTOS[i % 6], .75), [Math.sin(a) * 1.18, 0, Math.cos(a) * 1.18], .078); });
  const huella = new T.Group(); huella.position.set(0, .275, .89); huella.rotation.x = -1.02; n.add(huella); pieza(huella, B, negro, [0, -.035, 0], [.1, .075, .02]); for (const [x, y] of [[-.115, .055], [-.042, .1], [.042, .1], [.115, .055]]) pieza(huella, B, negro, [x, y, 0], [.032, .042, .018]);
  for (const a of [0, 2.1, 4.2]) { pieza(n, B, negro, [Math.sin(a) * .55, -.42, Math.cos(a) * .55], [.11, .1, .11]); pieza(n, B, oro, [Math.sin(a) * .55, -.5, Math.cos(a) * .55], [.08, .05, .08]); }
  const p = n.pandita = pandita(); p.position.y = .66; p.scale.setScalar(1.12); n.add(p);
  const vidrio = new T.Mesh(new T.SphereGeometry(.66, 48, 24, 0, Math.PI * 2, 0, Math.PI * .56), new T.ShaderMaterial({transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-max(dot(normalize(n),normalize(v)),0.),b=smoothstep(.93,.95,dot(normalize(n),normalize(vec3(.45,.6,.62))));gl_FragColor=vec4(mix(vec3(.62,.86,1.),vec3(1.),b),.07+.6*smoothstep(.5,1.,f)+.55*b);}'}));
  vidrio.position.y = .5; vidrio.scale.y = 1.14; vidrio.renderOrder = 3; n.add(vidrio);
  const antena = n.antena = new T.Group(); antena.position.y = 1.24; n.add(antena); pieza(antena, new T.CylinderGeometry(.018, .026, .26, 10), negro, [0, .12, 0]); pieza(antena, B, toon(PUNTOS[0], .7), [0, .29, 0], .075); pieza(n, B, negro, [0, 1.25, 0], [.09, .04, .09]);
  const M = 30, bur = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.MeshToonMaterial({gradientMap: tonos, emissive: '#ffffff', emissiveIntensity: .12}), M), col = new T.Color(), mm = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), tam = new T.Vector3(); for (let i = 0; i < M; i++) bur.setColorAt(i, col.set(PUNTOS[i % 6])); bur.frustumCulled = false; n.add(bur);
  // t en segundos, k fuerza de 0 a 1, abajo: despega hacia arriba, fiesta de 0 a 1
  n.anima = (t, k, abajo = false, fiesta = 0) => {
    antena.rotation.z = Math.sin(t * 3.1) * .12; n.focos.forEach((f, i) => { f.material.emissiveIntensity = .45 + .4 * Math.sin(t * 4 - i * .55); });
    for (let i = 0; i < M; i++) { const a = i * i * 1.7 + i, f = (t * (.35 + k * .5) + i * .7549) % 1; let s;
      if (fiesta) { const h = 1 - 2 * (i + .5) / M, b = i * 2.399, w = Math.sqrt(1 - h * h), d = .8 + 2.4 * Math.sqrt(fiesta); pos.set(Math.cos(b) * w * d, h * d + .3 - fiesta * fiesta, Math.sin(b) * w * d); s = .15 * (1 - fiesta); }
      else { const ancho = .12 + f * (abajo ? .5 : .42), l = 1.02 + f * (.5 + 2.3 * k), x = Math.cos(a) * ancho, y = Math.sin(a) * ancho; abajo ? pos.set(x * 1.5, -.42 - (l - 1.02), y * 1.5) : pos.set(x * 1.4, y * .7 - .02, -l); s = (.05 + .085 * k) * Math.sin(Math.PI * Math.min(1, f * 1.05 + .02)) * (.6 + (i * 7 % 5) * .16) * Math.min(1, k * 8); }
      tam.setScalar(Math.max(1e-4, s)); bur.setMatrixAt(i, mm.compose(pos, q, tam)); }
    bur.instanceMatrix.needsUpdate = true; };
  n.anima(0, .2); return n;
}

// Banderita de misión cumplida, con Pandita al lado. El suelo es y = 0.
export function bandera(color) {
  const g = new T.Group(), p = pandita(); p.position.set(-.3, .62, 0); g.add(p); for (const l of [1, -1]) pieza(p, B, toon('#1b1a24'), [l * .13, -.56, .05], [.12, .09, .15]);
  pieza(g, new T.CylinderGeometry(.022, .022, 1.5, 10), toon('#fffdf5', .2), [.22, .75, .06]); pieza(g, B, toon('#ffc94d', .4), [.22, 1.52, .06], .06);
  const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(.62, -.2); f.lineTo(0, -.42); f.closePath(); g.tela = pieza(g, new T.ExtrudeGeometry(f, {depth: .03, bevelEnabled: false}), toon(color, .35), [.24, 1.46, .045], 1, tinta(.02)); return g;
}
export function luces(en) { const h = new T.HemisphereLight('#dfe8ff', '#4a3f63', 1.5), d = new T.DirectionalLight('#fff1d6', 2.6); d.position.set(2.5, 3.5, 4); en.add(h, d, d.target); return d; }

// Rayas de velocidad delante de la cámara
export function rayas() { const N = 150, p = new Float32Array(N * 6), g = new T.BufferGeometry(), q = Array.from({length: N}, () => { const a = Math.random() * 7, r = 1.2 + Math.random() * 5; return [Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 30]; });
  g.setAttribute('position', new T.BufferAttribute(p, 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({color: '#cfdcff', transparent: true, opacity: 0, depthWrite: false})); o.frustumCulled = false;
  o.corre = (dt, v) => { o.visible = v > .02; o.material.opacity = .55 * v; q.forEach((s, i) => { s[2] += dt * 26 * v; if (s[2] > 0) s[2] -= 30; p.set([s[0], s[1], s[2], s[0], s[1], s[2] - 1.6 * v], i * 6); }); g.attributes.position.needsUpdate = true; }; return o; }
