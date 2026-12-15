/* =========================================================
   Instrumental de fondo (respaldo sin archivos)

   Si en config.js hay un mp3 (musica: "assets/musica.mp3"), el sitio
   usa ese archivo. Si no existe, suena este instrumental que se genera
   en el navegador con Web Audio API: guitarra acústica en arpegios,
   bajo, cuerdas, cajón y bombo. Compuesto para esta invitación.
   ========================================================= */
(function () {
  var ctx = null, master = null, reverb = null, comp = null, limiter = null;
  var activo = false, temporizador = null, proximo = 0, paso = 0;

  // Progresión en La mayor: A - E - F#m - D  (un compás de 8 corcheas cada uno)
  var ACORDES = [
    { bajo: 45, notas: [57, 61, 64, 69] },  // A
    { bajo: 40, notas: [52, 56, 59, 64] },  // E
    { bajo: 42, notas: [54, 57, 61, 66] },  // F#m
    { bajo: 38, notas: [50, 54, 57, 62] }   // D
  ];

  // Melodía: 8 corcheas por compás (null = silencio), MIDI absoluto
  var FRASE_A = [
    [76, null, 73, 69, 69, null, 73, 76],
    [76, null, 71, 68, 68, null, 71, 76],
    [78, null, 73, 69, 69, null, 73, 78],
    [74, null, 69, 66, 66, null, 69, 74]
  ];
  var FRASE_B = [
    [81, null, 76, 73, 73, null, 76, 81],
    [79, null, 76, 71, 71, null, 76, 79],
    [78, 81, 73, 69, 69, null, 73, 78],
    [74, null, 69, 66, 62, null, 66, 69]
  ];

  var SEG = 0.36;               // una corchea (≈ 83 bpm)
  var ESTRU = [0, 3, 2, 3, 1, 3, 2, 3]; // patrón de arpegio
  var CAJON = [1, 0, 1, 1, 0, 1, 1, 0]; // cajón / palmas
  var BOMBO = [1, 0, 0, 1, 0, 0, 1, 0]; // bombo

  function frecuencia(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  /* ---------- Grafo de audio ---------- */

  function impulsos(seg, decaimiento) {
    var tasa = ctx.sampleRate;
    var largo = Math.floor(tasa * seg);
    var buf = ctx.createBuffer(2, largo, tasa);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < largo; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / largo, decaimiento);
      }
    }
    return buf;
  }

  function construir() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;

    master = ctx.createGain();
    master.gain.value = 0;

    reverb = ctx.createConvolver();
    reverb.buffer = impulsos(1.7, 2.6);

    var envio = ctx.createGain();
    envio.gain.value = 0.28;
    reverb.connect(envio);
    envio.connect(comp);

    comp.connect(limiter);
    limiter.connect(master);
    master.connect(ctx.destination);
    return true;
  }

  function aReverb(nodo, nivel) {
    var g = ctx.createGain();
    g.gain.value = nivel;
    nodo.connect(g);
    g.connect(reverb);
  }

  var _ruido = null;
  function ruido() {
    if (!_ruido) {
      _ruido = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.4), ctx.sampleRate);
      var d = _ruido.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource();
    s.buffer = _ruido;
    return s;
  }

  /* ---------- Instrumentos ---------- */

  // Guitarra / requinto: armónicos que decaen + golpe de uña
  function cuerda(midi, cuando, dur, vol, brillo) {
    var f = frecuencia(midi);
    var salida = ctx.createGain();
    salida.gain.value = 1;
    salida.connect(comp);
    aReverb(salida, 0.45);

    for (var k = 1; k <= 5; k++) {
      var o = ctx.createOscillator();
      var e = ctx.createGain();
      o.type = k === 1 ? "triangle" : "sine";
      o.frequency.value = Math.min(f * k * (1 + (Math.random() - 0.5) * 0.0012), 9000);
      e.gain.setValueAtTime(0.0001, cuando);
      e.gain.exponentialRampToValueAtTime(vol / Math.pow(k, brillo), cuando + 0.005);
      e.gain.exponentialRampToValueAtTime(0.0001, cuando + Math.max(0.08, dur / Math.pow(k, 0.6)));
      o.connect(e);
      e.connect(salida);
      o.start(cuando);
      o.stop(cuando + dur + 0.04);
    }
    // uña
    var n = ruido();
    var nf = ctx.createBiquadFilter();
    var ng = ctx.createGain();
    nf.type = "bandpass";
    nf.frequency.value = Math.min(f * 5, 5200);
    nf.Q.value = 1.3;
    ng.gain.value = vol * 0.9;
    n.connect(nf); nf.connect(ng); ng.connect(comp);
    n.start(cuando, 0, 0.02);
  }

  // Melodía: viento-metal suave con vibrato
  function metal(midi, cuando, dur, vol) {
    var o = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    var lfo = ctx.createOscillator();
    var lg = ctx.createGain();
    var env = ctx.createGain();
    var f = ctx.createBiquadFilter();
    var m2 = ctx.createGain();

    o.type = "sawtooth"; o.frequency.value = frecuencia(midi);
    o2.type = "square"; o2.frequency.value = frecuencia(midi); o2.detune.value = 5;
    m2.gain.value = 0.32;

    lfo.frequency.value = 5.1; lg.gain.value = 4.2;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);

    f.type = "lowpass"; f.frequency.value = 2500; f.Q.value = 0.7;

    env.gain.setValueAtTime(0.0001, cuando);
    env.gain.exponentialRampToValueAtTime(vol, cuando + 0.03);
    env.gain.exponentialRampToValueAtTime(vol * 0.72, cuando + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, cuando + dur);

    o.connect(f); o2.connect(m2); m2.connect(f); f.connect(env); env.connect(comp);
    aReverb(env, 0.65);

    o.start(cuando); o2.start(cuando); lfo.start(cuando);
    o.stop(cuando + dur + 0.04); o2.stop(cuando + dur + 0.04); lfo.stop(cuando + dur + 0.04);
  }

  // Cuerdas: sierra filtrada, ataque lento
  function pad(midi, cuando, dur, vol) {
    var o = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    var env = ctx.createGain();
    var f = ctx.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.value = frecuencia(midi);
    o2.type = "sawtooth"; o2.frequency.value = frecuencia(midi); o2.detune.value = 8;
    f.type = "lowpass"; f.frequency.value = 1000;
    env.gain.setValueAtTime(0.0001, cuando);
    env.gain.linearRampToValueAtTime(vol, cuando + 0.7);
    env.gain.setValueAtTime(vol, cuando + Math.max(0.8, dur - 0.7));
    env.gain.linearRampToValueAtTime(0.0001, cuando + dur);
    o.connect(f); o2.connect(f); f.connect(env); env.connect(comp);
    aReverb(env, 0.8);
    o.start(cuando); o2.start(cuando);
    o.stop(cuando + dur + 0.04); o2.stop(cuando + dur + 0.04);
  }

  // Bajo cálido
  function bajo(midi, cuando, dur, vol) {
    var o = ctx.createOscillator();
    var e = ctx.createGain();
    o.type = "sine"; o.frequency.value = frecuencia(midi);
    e.gain.setValueAtTime(0.0001, cuando);
    e.gain.exponentialRampToValueAtTime(vol, cuando + 0.015);
    e.gain.exponentialRampToValueAtTime(vol * 0.55, cuando + 0.2);
    e.gain.exponentialRampToValueAtTime(0.0001, cuando + dur);
    o.connect(e); e.connect(comp);
    o.start(cuando); o.stop(cuando + dur + 0.04);
  }

  // Cajón: cuerpo tonal + ruido filtrado
  function cajon(cuando, vol) {
    var o = ctx.createOscillator();
    var oe = ctx.createGain();
    o.frequency.setValueAtTime(160, cuando);
    o.frequency.exponentialRampToValueAtTime(62, cuando + 0.09);
    oe.gain.setValueAtTime(vol, cuando);
    oe.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.11);
    o.connect(oe); oe.connect(comp);
    o.start(cuando); o.stop(cuando + 0.13);

    var n = ruido();
    var f = ctx.createBiquadFilter();
    var e = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 1.1;
    e.gain.setValueAtTime(vol * 0.55, cuando);
    e.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.05);
    n.connect(f); f.connect(e); e.connect(comp);
    n.start(cuando, 0, 0.08);
  }

  // Bombo
  function bombo(cuando, vol) {
    var o = ctx.createOscillator();
    var e = ctx.createGain();
    o.frequency.setValueAtTime(112, cuando);
    o.frequency.exponentialRampToValueAtTime(44, cuando + 0.16);
    e.gain.setValueAtTime(vol, cuando);
    e.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.24);
    o.connect(e); e.connect(comp);
    o.start(cuando); o.stop(cuando + 0.27);
  }

  /* ---------- Secuenciador ---------- */

  function programar() {
    if (!ctx || !activo) return;
    var ahora = ctx.currentTime;

    while (proximo < ahora + 1.6) {
      var compas = Math.floor(paso / 8);
      var dentro = paso % 8;
      var idx = compas % 4;
      var acorde = ACORDES[idx];
      var frase = (Math.floor(compas / 4) % 2 === 1) ? FRASE_B : FRASE_A;
      var t = proximo;
      var relleno = (compas >= 4);

      // 1) Arpegio de guitarra, una octava sobre el acorde
      cuerda(acorde.notas[ESTRU[dentro]] + 12, t, SEG * 2.6, 0.085, 1.2);

      // 2) Bajo en los tiempos 1 y 3 (+ empuje en el 8)
      if (dentro === 0) bajo(acorde.bajo, t, SEG * 3.1, 0.20);
      if (dentro === 4) bajo(acorde.bajo, t, SEG * 2.4, 0.15);
      if (dentro === 7 && compas % 2 === 1) bajo(acorde.bajo + 7, t, SEG * 1.1, 0.12);

      // 3) Melodía
      var m = frase[idx][dentro];
      if (m !== null && m !== undefined) {
        var siguiente = frase[idx][(dentro + 1) % 8];
        var dur = (siguiente === null || dentro === 7) ? SEG * 2.4 : SEG * 0.98;
        metal(m, t + 0.006, Math.max(dur, 0.24), 0.10);
      }

      // 4) Cuerdas desde el segundo ciclo
      if (dentro === 0 && compas >= 4) {
        for (var k = 0; k < 3; k++) pad(acorde.notas[k] + 12, t, SEG * 8, 0.020);
      }

      // 5) Percusión desde el segundo ciclo (intro solo guitarra y bajo)
      if (relleno) {
        if (CAJON[dentro]) cajon(t, 0.13);
        if (BOMBO[dentro]) bombo(t, 0.20);
      }

      proximo += SEG;
      paso++;
    }
  }

  function iniciar() {
    if (!ctx && !construir()) return;
    if (ctx.state === "suspended") ctx.resume();
    activo = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.78, ctx.currentTime + 1.5);
    proximo = Math.max(proximo, ctx.currentTime + 0.06);
    if (!temporizador) temporizador = setInterval(programar, 200);
    programar();
  }

  function pausar() {
    activo = false;
    if (ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.6);
    }
    if (temporizador) { clearInterval(temporizador); temporizador = null; }
  }

  window.MusicaGenerada = {
    iniciar: iniciar,
    pausar: pausar,
    activo: function () { return activo; },
    disponible: function () { return !!(window.AudioContext || window.webkitAudioContext); }
  };
})();
