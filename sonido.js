// Todos los sonidos se crean aquí con Web Audio: no hay grabaciones que descargar y funcionan sin conexión.
// Los navegadores solo permiten sonar después de un toque; hasta entonces nada de esto hace ruido.
const nota = n => 440 * 2 ** ((n - 69) / 12), azar = (a, b) => a + Math.random() * (b - a);
// Ambiente de cada lugar. n: nota base (MIDI). ac: acorde, en semitonos. luz: brillo del acorde (Hz).
// aire: soplo de fondo [frecuencia, volumen]. cada: segundos entre campanitas.
const LUGARES = {
  mapa: {n: 57, ac: [0, 7, 14, 16], luz: 900, aire: [500, .012], cada: [2.5, 5]},
  Sun: {n: 55, ac: [0, 7, 12, 16], luz: 1500, aire: [380, .1], cada: [2, 4]},
  Mercury: {n: 62, ac: [0, 7, 14], luz: 1100, aire: [1500, .008], cada: [2, 4]},
  Venus: {n: 53, ac: [0, 3, 7, 14], luz: 650, aire: [330, .11], cada: [4, 7]},
  Earth: {n: 60, ac: [0, 4, 7, 14], luz: 1200, aire: [750, .05], cada: [1.8, 3.6]},
  Moon: {n: 64, ac: [0, 7, 11], luz: 800, aire: [900, 0], cada: [3, 6]},
  Mars: {n: 57, ac: [0, 3, 7, 10], luz: 850, aire: [620, .09], cada: [3, 6]},
  Ceres: {n: 65, ac: [0, 7, 14], luz: 900, aire: [1300, .006], cada: [2.5, 5]},
  Jupiter: {n: 50, ac: [0, 7, 12, 16], luz: 700, aire: [280, .14], cada: [3, 5.5]},
  Saturn: {n: 55, ac: [0, 4, 11, 14], luz: 1100, aire: [450, .06], cada: [1.6, 3.2]},
  Uranus: {n: 58, ac: [0, 5, 7, 14], luz: 800, aire: [850, .07], cada: [3, 6]},
  Neptune: {n: 51, ac: [0, 7, 10, 14], luz: 750, aire: [560, .13], cada: [3, 6]},
  Pluto: {n: 59, ac: [0, 3, 10, 14], luz: 600, aire: [1100, .02], cada: [4, 8]},
};
export function sonidos(activo) {
  let ctx = null, total, eco, ruido, motorG, motorF, motorT, motorN = 0, quiero = null, capa = null, reloj = 0, pausa = 0;
  const listo = () => activo && ctx?.state === 'running';

  function crea() {
    const Clase = window.AudioContext || window.webkitAudioContext; if (!Clase) return;
    ctx = new Clase(); total = ctx.createGain(); total.gain.value = .8;
    const tope = ctx.createDynamicsCompressor(); tope.threshold.value = -12; tope.ratio.value = 8; total.connect(tope).connect(ctx.destination);
    const f = ctx.sampleRate; ruido = ctx.createBuffer(1, f * 4, f); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const sala = ctx.createBuffer(2, f * 2, f); for (let c = 0; c < 2; c++) { const d = sala.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    eco = ctx.createConvolver(); eco.buffer = sala; const vuelve = ctx.createGain(); vuelve.gain.value = .5; eco.connect(vuelve).connect(total);
    // Motor: soplo filtrado más un zumbido. Lleva tonos medios porque la bocina de un teléfono no reproduce los graves.
    motorG = ctx.createGain(); motorG.gain.value = 0; motorG.connect(total);
    motorF = ctx.createBiquadFilter(); motorF.type = 'lowpass'; motorF.frequency.value = 300; motorF.connect(motorG); soplo().connect(motorF);
    motorT = ctx.createOscillator(); motorT.type = 'sawtooth'; motorT.frequency.value = 55; const z = ctx.createGain(); z.gain.value = .22; motorT.connect(z).connect(motorF); motorT.start();
    ctx.onstatechange = () => { if (ctx.state === 'running') ambienta(); };
    ambienta();
  }
  function soplo() { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(0, Math.random() * 3); return s; }

  /* una nota suelta: t en segundos desde ahora */
  function toca(frec, {t = 0, dur = .5, vol = .15, tipo = 'sine', hasta = 0, ataque = .006, conEco = .4} = {}) {
    if (!listo()) return; const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(frec, t0); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + ataque); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(total);
    let e = null; if (conEco) { e = ctx.createGain(); e.gain.value = conEco; g.connect(e).connect(eco); } o.onended = () => { g.disconnect(); e?.disconnect(); }; o.start(t0); o.stop(t0 + dur + .02);
  }
  const campana = (n, t = 0, vol = .12, dur = 1.6) => { toca(nota(n), {t, dur, vol}); toca(nota(n) * 2.76, {t, dur: dur * .35, vol: vol * .22}); };
  function golpe({t = 0, dur = .2, vol = .3, de = 900, a = 200, tipo = 'lowpass'} = {}) { // ruido breve: sellos y ráfagas
    if (!listo()) return; const s = soplo(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + t; f.type = tipo; f.frequency.setValueAtTime(de, t0); f.frequency.exponentialRampToValueAtTime(a, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.01, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(f).connect(g).connect(total); s.onended = () => g.disconnect(); s.stop(t0 + dur + .02);
  }

  /* ambiente: un acorde suave, un soplo y campanitas espaciadas */
  function calla(c, seg) { const t = ctx.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, seg / 4); for (const f of c.fuentes) f.stop(t + seg * 1.5); c.fuentes[0].onended = () => c.g.disconnect(); }
  function ambienta() {
    if (!listo() || capa?.id === quiero) return; clearTimeout(reloj); if (capa) calla(capa, 1.6); capa = null; const L = LUGARES[quiero]; if (!L) return;
    const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), fuentes = []; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, 1.3); g.connect(total); f.type = 'lowpass'; f.frequency.value = L.luz; f.connect(g);
    const ola = ctx.createOscillator(), hondo = ctx.createGain(); ola.frequency.value = .07; hondo.gain.value = L.luz * .35; ola.connect(hondo).connect(f.frequency); ola.start(); fuentes.push(ola);
    L.ac.forEach((s, i) => { for (const d of [-4, 4]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'triangle'; o.frequency.value = nota(L.n + s); o.detune.value = d + i; v.gain.value = .034 / Math.sqrt(L.ac.length); o.connect(v).connect(f); o.start(); fuentes.push(o); } });
    if (L.aire[1]) { const s = soplo(), b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.Q.value = .9; b.frequency.value = L.aire[0]; v.gain.value = L.aire[1]; const m = ctx.createGain(); m.gain.value = L.aire[0] * .3; ola.connect(m).connect(b.frequency); s.connect(b).connect(v).connect(g); fuentes.push(s); }
    capa = {id: quiero, g, fuentes};
    const sigue = () => { reloj = setTimeout(() => { if (listo()) campana(L.n + 12 + L.ac[Math.floor(Math.random() * L.ac.length)] + (Math.random() < .3 ? 12 : 0), 0, azar(.018, .04), 2.4); sigue(); }, azar(...L.cada) * 1000); }; sigue();
  }

  const despierta = () => { if (!activo || document.hidden) return; clearTimeout(pausa); if (!ctx) crea(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else despierta(); }); // en segundo plano no suena
  return {
    despierta, get activo() { return activo; }, get estado() { return ctx?.state ?? 'sin iniciar'; },
    pon(si) { activo = si; if (si) { despierta(); total?.gain.setTargetAtTime(.8, ctx.currentTime, .05); } else if (ctx) { total.gain.setTargetAtTime(0, ctx.currentTime, .03); clearTimeout(pausa); pausa = setTimeout(() => ctx.suspend(), 250); } },
    ambiente(id) { quiero = id; ambienta(); },
    motor(x) { if (!ctx || Math.abs(x - motorN) < .01 && (x || !motorN)) return; motorN = x; const t = ctx.currentTime; motorG.gain.setTargetAtTime(x * .42, t, .12); motorF.frequency.setTargetAtTime(260 + 1100 * x, t, .15); motorT.frequency.setTargetAtTime(52 + 46 * x, t, .2); },
    clic() { toca(1250, {dur: .06, vol: .07, hasta: 900, conEco: 0}); },
    cuenta() { toca(660, {dur: .28, vol: .2, tipo: 'triangle'}); },
    despegue() { toca(1320, {dur: .7, vol: .2, tipo: 'triangle'}); golpe({dur: 2.2, vol: .5, de: 2400, a: 180}); },
    salida() { toca(190, {dur: 1.1, vol: .12, hasta: 760, tipo: 'triangle', ataque: .25}); golpe({dur: 1.2, vol: .16, de: 400, a: 2600, tipo: 'bandpass'}); },
    llegada() { campana(76, .1, .1); campana(81, .28, .1); },
    sello() { golpe({t: .35, dur: .16, vol: .5, de: 1400, a: 160}); toca(170, {t: .35, dur: .18, vol: .3, hasta: 80, conEco: 0}); [72, 76, 79].forEach((n, i) => campana(n, .55 + i * .11, .1)); },
    logro(todo) { (todo ? [60, 64, 67, 72, 76, 79, 84, 88] : [67, 72, 76, 79, 84]).forEach((n, i) => { campana(n, i * .1, .14); toca(nota(n), {t: i * .1, dur: .3, vol: .06, tipo: 'triangle'}); }); },
    error() { toca(330, {dur: .2, vol: .13, tipo: 'triangle'}); toca(262, {t: .15, dur: .3, vol: .13, tipo: 'triangle'}); },
    cerca(grado) { const n = [60, 65, 69, 74][grado]; for (let i = 0; i <= grado; i++) toca(nota(n), {t: i * .1, dur: .18, vol: .15, tipo: 'triangle'}); }, // 0 frío, 3 muy caliente
  };
}
