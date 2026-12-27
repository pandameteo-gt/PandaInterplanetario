// Descarga todo mostrando el avance real, y al final arranca app.js.
{
const $ = id => document.getElementById(id), V = new URL(document.currentScript.src).search, carga = window.carga = {imagenes: {}, datos: {}};
const P = [['three.module.min.js', 655], ['astronomy.browser.min.js', 116], ['estrellas.json', 72], ['escena.js', 24], ['datos.js', 9], ['hechos.js', 11], ['sonido.js', 9], ['app.js', 55], ...[['sol', 86], ['mercurio', 99], ['venus', 92], ['tierra', 138], ['nubes', 98], ['luna', 495], ['marte', 83], ['jupiter', 164], ['saturno', 31], ['urano', 3], ['neptuno', 13], ['ceres', 200], ['pluton', 150]].map(([n, k]) => [`mapas/${n}.jpg`, k, n])].map(([url, peso, img]) => ({url, peso, img, hecho: 0}));
const pintar = () => { const t = P.reduce((s, p) => s + p.peso, 0), x = Math.floor(P.reduce((s, p) => s + p.peso * p.hecho, 0) / t * 100); $('avance').firstElementChild.style.clipPath = `inset(0 ${100 - x}% 0 0)`; $('avance').setAttribute('aria-valuenow', x); };
async function trae(p) {
  const r = await fetch(p.url + (p.url.endsWith('.js') ? V : '')); if (!r.ok) throw Error(p.url + ': ' + r.status); const trozos = [], l = r.body?.getReader(); let b = 0;
  if (l) for (;;) { const {done, value} = await l.read(); if (done) break; trozos.push(value); b += value.length; p.hecho = Math.min(.97, b / 1024 / p.peso); pintar(); } else trozos.push(await r.arrayBuffer());
  if (p.img) { const u = URL.createObjectURL(new Blob(trozos, {type: 'image/jpeg'})), i = new Image(); i.src = u; await i.decode(); carga.imagenes[p.img] = i; } else if (p.url.endsWith('.json')) carga.datos[p.url] = JSON.parse(await new Blob(trozos).text()); p.hecho = 1; pintar();
}
const guion = (src, tipo) => new Promise((ok, mal) => { const s = document.createElement('script'); if (tipo) s.type = tipo; s.src = src; s.onload = ok; s.onerror = () => mal(Error(src)); document.body.append(s); });
(async () => {
  await Promise.all(P.map(trae)); $('estado').textContent = 'Encendiendo motores.'; await guion('astronomy.browser.min.js' + V);
  const listo = new Promise((ok, mal) => { addEventListener('explorer:listo', ok, {once: true}); addEventListener('error', e => mal(e.error || Error(e.message)), {once: true}); }); await guion('app.js' + V, 'module'); await listo;
  $('estado').textContent = 'Todo listo para el despegue.'; $('avance').classList.add('lleno'); $('despegar').disabled = false;
})().catch(e => { console.error('Cosmo Explorer:', e); $('estado').textContent = /WebGL/i.test(e.message) ? 'Este navegador no pudo encender los gráficos 3D. Prueba con otro navegador o actualízalo.' : 'Una parte no cargó. Revisa tu conexión y vuelve a intentarlo.'; $('despegar').hidden = true; $('reintentar').hidden = false; });
$('reintentar').onclick = () => location.reload();
}
