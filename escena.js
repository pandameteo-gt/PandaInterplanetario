// Piezas 3D: planetas, anillos, atmósferas, estrellas y la nave de Pandita. Los colores de los mapas se usan tal cual (sRGB).
import * as T from './three.module.min.js?v=1';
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
  Jupiter: [.065, 1.05, 1.12], Saturn: [.098, 1, 1.1], Uranus: [.023, .6, 1.02, '#bdf3f5', .4], Neptune: [.017, .8, 1.15, '#7fa8ff', .5]};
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

// La nave mira hacia +z. Pandita va en la cúpula, con su capa azul y el broche dorado.
export function nave() {
  const n = new T.Group(), std = (color, r = .5, m = .1) => new T.MeshStandardMaterial({color, roughness: r, metalness: m}), azul = std('#27408f', .38, .25), oro = std('#e2b45e', .32, .55), blanco = std('#fff8ea', .8, 0), negro = std('#17161c', .7, 0);
  const pon = (geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, en = n) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); en.add(o); return o; }, B = new T.SphereGeometry(1, 40, 28);
  // casco
  const perfil = [[0, 1.55], [.18, 1.47], [.4, 1.2], [.58, .8], [.68, .3], [.68, -.2], [.6, -.7], [.42, -1.1], [.34, -1.2]].map(([r, y]) => new T.Vector2(r, y)), curva = new T.SplineCurve(perfil).getPoints(48).map(q => new T.Vector2(Math.max(0, q.x), q.y));
  const casco = new T.Mesh(new T.LatheGeometry(curva, 48), azul); casco.material.side = T.DoubleSide; casco.rotation.x = Math.PI / 2; n.add(casco);
  const punta = new T.Mesh(new T.LatheGeometry(curva.filter(q => q.y > 1.2).map(q => new T.Vector2(q.x * 1.015, q.y + .012)), 40), oro); punta.material.side = T.DoubleSide; punta.rotation.x = Math.PI / 2; n.add(punta);
  for (const [z, r] of [[-.72, .6], [.86, .56]]) pon(new T.TorusGeometry(r, .035, 12, 56), oro, 0, 0, z);
  const tobera = new T.Mesh(new T.CylinderGeometry(.3, .42, .3, 36, 1, true), oro); tobera.rotation.x = Math.PI / 2; tobera.position.z = -1.32; n.add(tobera);
  // aletas
  const f = new T.Shape(); f.moveTo(0, .15); f.quadraticCurveTo(.55, -.05, .75, -.75); f.quadraticCurveTo(.4, -.62, 0, -.62); f.closePath(); const fg = new T.ExtrudeGeometry(f, {depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 16});
  for (const a of [0, Math.PI, -Math.PI / 2]) { const e = new T.Group(), o = new T.Mesh(fg, oro); o.rotation.x = Math.PI / 2; o.position.set(.5, .035, -.55); e.add(o); e.rotation.z = a; n.add(e); }
  // constelación en el costado
  for (const l of [1, -1]) { const pts = [[.45, -.02], [.18, .14], [-.1, .02], [-.3, -.2]].map(([z, y]) => new T.Vector3(l * Math.sqrt(Math.max(0, .474 - y * y)) * .995, y - .08, z)); for (const p of pts) pon(B, oro, p.x, p.y, p.z, .035); const li = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 24, .009, 6), oro); n.add(li); }
  // Pandita
  const p = new T.Group(); p.position.set(0, .82, .12); n.add(p); n.pandita = p;
  pon(B, azul, 0, -.3, -.03, .4, .3, .34, p); pon(B, oro, 0, -.2, .29, .055, .055, .03, p); pon(new T.TorusGeometry(.27, .05, 12, 36), azul, 0, -.17, 0, 1, 1, 1, p).rotation.x = Math.PI / 2;
  pon(B, blanco, 0, .13, 0, .36, .33, .32, p);
  for (const l of [1, -1]) { pon(B, negro, l * .27, .4, -.03, .125, .125, .075, p); const o = pon(B, negro, l * .145, .155, .262, .088, .108, .05, p); o.rotation.z = l * .5; o.rotation.y = l * .42; pon(B, blanco, l * .138, .165, .3, .043, .046, .03, p); pon(B, negro, l * .134, .165, .322, .026, .03, .018, p); pon(B, blanco, l * .142, .178, .337, .009, .009, .006, p); }
  pon(B, blanco, 0, .03, .27, .13, .095, .09, p); pon(B, negro, 0, .07, .352, .044, .03, .025, p);
  const boca = pon(new T.TorusGeometry(.045, .009, 8, 20, Math.PI), negro, 0, .025, .352, 1, 1, 1, p); boca.rotation.z = Math.PI;
  const cupula = pon(B, new T.MeshStandardMaterial({color: '#bfe0ff', roughness: .05, metalness: .1, transparent: true, opacity: .16, depthWrite: false}), 0, .86, .1, .6, .62, .6); cupula.renderOrder = 3;
  const aro = pon(new T.TorusGeometry(.55, .045, 12, 56), oro, 0, .62, .1); aro.rotation.x = Math.PI / 2; pon(B, new T.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .5, depthWrite: false}), .26, 1.23, .42, .1, .045, .03).rotation.set(-.6, .4, -.5);
  // fuego
  const llama = n.llama = new T.Group(); llama.position.z = -1.42; n.add(llama);
  for (const [r, h, c, o] of [[.3, 1.5, '#ff8a3c', .5], [.19, 1, '#ffd98a', .85]]) { const m = new T.Mesh(new T.ConeGeometry(r, h, 28, 1, true), new T.MeshBasicMaterial({color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); m.rotation.x = -Math.PI / 2; m.position.z = -h / 2; llama.add(m); }
  n.fuego = k => { llama.scale.set(.7 + .3 * k, .7 + .3 * k, Math.max(.001, k)); llama.visible = k > .01; };
  n.fuego(.3); return n;
}
export function luces(en) { const h = new T.HemisphereLight('#dfe8ff', '#4a3f63', 1.5), d = new T.DirectionalLight('#fff1d6', 2.6); d.position.set(2.5, 3.5, 4); en.add(h, d, d.target); return d; }

// Rayas de velocidad delante de la cámara
export function rayas() { const N = 150, p = new Float32Array(N * 6), g = new T.BufferGeometry(), q = Array.from({length: N}, () => { const a = Math.random() * 7, r = 1.2 + Math.random() * 5; return [Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 30]; });
  g.setAttribute('position', new T.BufferAttribute(p, 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({color: '#cfdcff', transparent: true, opacity: 0, depthWrite: false})); o.frustumCulled = false;
  o.corre = (dt, v) => { o.visible = v > .02; o.material.opacity = .55 * v; q.forEach((s, i) => { s[2] += dt * 26 * v; if (s[2] > 0) s[2] -= 30; p.set([s[0], s[1], s[2], s[0], s[1], s[2] - 1.6 * v], i * 6); }); g.attributes.position.needsUpdate = true; }; return o; }
