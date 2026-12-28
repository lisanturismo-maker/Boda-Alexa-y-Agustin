/* =========================================================
   Boda de Alexa y Agustín — invitación animada en 3 pasos
   ========================================================= */
(function () {
  var E = window.EVENTO || {};

  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function formatearHora(h, m) {
    var hh = h % 12; if (hh === 0) hh = 12;
    var mm = m < 10 ? "0" + m : "" + m;
    return hh + ":" + mm + (h < 12 ? " am" : " pm");
  }

  function esPlaceholder(txt) {
    return !txt || txt.indexOf("Indicá") !== -1;
  }

  /* ---------- Cuenta regresiva ---------- */

  function iniciarCuentaRegresiva(fecha) {
    var contenedor = document.getElementById("countdown");
    if (!contenedor || !fecha) return;

    var boxes = {
      d: contenedor.querySelector('[data-cd="d"]'),
      h: contenedor.querySelector('[data-cd="h"]'),
      m: contenedor.querySelector('[data-cd="m"]'),
      s: contenedor.querySelector('[data-cd="s"]')
    };

    function dosDigitos(n) { return n < 10 ? "0" + n : "" + n; }
    var id = null;

    function actualizar() {
      var falta = fecha.getTime() - Date.now();
      if (falta <= 0) {
        contenedor.hidden = true;
        if (id) clearInterval(id);
        return;
      }
      var seg = Math.floor(falta / 1000);
      boxes.d.textContent = Math.floor(seg / 86400);
      boxes.h.textContent = dosDigitos(Math.floor((seg % 86400) / 3600));
      boxes.m.textContent = dosDigitos(Math.floor((seg % 3600) / 60));
      boxes.s.textContent = dosDigitos(seg % 60);
    }

    actualizar();
    id = setInterval(actualizar, 1000);
  }

  /* ---------- Fechas, lugar y mapas ---------- */

  function pintarEvento() {
    var fecha = new Date(E.fechaISO);
    var valida = !isNaN(fecha.getTime());

    if (valida) {
      var partes = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(E.fechaISO);
      var anio = partes ? parseInt(partes[1], 10) : fecha.getFullYear();
      var mesNumero = partes ? parseInt(partes[2], 10) - 1 : fecha.getMonth();
      var d = partes ? parseInt(partes[3], 10) : fecha.getDate();
      var h = partes ? parseInt(partes[4], 10) : fecha.getHours();
      var m = partes ? parseInt(partes[5], 10) : fecha.getMinutes();
      var mes = MESES[mesNumero];
      document.querySelectorAll("[data-fecha-corta]").forEach(function (el) {
        el.textContent = d + " de " + mes + " de " + anio;
      });
      document.querySelectorAll("[data-dia]").forEach(function (el) {
        el.textContent = d < 10 ? "0" + d : "" + d;
      });
      document.querySelectorAll("[data-mes]").forEach(function (el) {
        el.textContent = mes;
      });
      document.querySelectorAll("[data-anio]").forEach(function (el) {
        el.textContent = anio;
      });
      document.querySelectorAll("[data-hora]").forEach(function (el) {
        el.textContent = formatearHora(h, m);
      });
    }

    document.querySelectorAll("[data-direccion]").forEach(function (el) {
      el.textContent = E.direccion || "";
    });

    document.querySelectorAll("[data-maps]").forEach(function (a) {
      if (E.maps) { a.href = E.maps; a.target = "_blank"; a.rel = "noopener"; }
      else { a.hidden = true; }
    });

    iniciarCuentaRegresiva(valida ? fecha : null);
  }

  /* ---------- Invitado personalizado: ?para=Nombre ---------- */

  function pintarInvitado() {
    var params = new URLSearchParams(window.location.search);
    var nombre = (params.get("para") || "").trim().replace(/[<>]/g, "");

    if (!esPlaceholder(nombre)) {
      nombre = nombre.charAt(0).toUpperCase() + nombre.slice(1);
      document.body.classList.add("con-invitado");
      document.querySelectorAll("[data-invitado]").forEach(function (el) {
        el.textContent = nombre;
      });
    }
  }

  /* ---------- Aviso flotante (toast) ---------- */

  function avisar(txt) {
    var t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = txt;
    t.classList.add("show");
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  function iniciarCompartir() {
    var compartir = document.querySelector("[data-share]");
    var copiar = document.querySelector("[data-copy-link]");

    if (compartir) {
      compartir.addEventListener("click", function () {
        var datos = {
          title: E.nombre || "Boda",
          text: "Te invitamos a compartir este día especial",
          url: window.location.href
        };
        if (navigator.share) {
          navigator.share(datos).catch(function () {});
        } else {
          copiarLink(datos.url);
        }
      });
    }

    if (copiar) {
      copiar.addEventListener("click", function () { copiarLink(window.location.href); });
    }
  }

  function copiarLink(url) {
    function confirmar() { avisar("Link copiado"); }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(confirmar).catch(function () { copiarConTexto(url); });
    } else {
      copiarConTexto(url);
    }
  }

  function copiarConTexto(url) {
    var campo = document.createElement("textarea");
    campo.value = url;
    campo.setAttribute("readonly", "");
    campo.style.position = "fixed";
    campo.style.opacity = "0";
    document.body.appendChild(campo);
    campo.select();
    try {
      document.execCommand("copy");
      avisar("Link copiado");
    } catch (e) {
      avisar("No se pudo copiar el link");
    }
    campo.remove();
  }

  /* ---------- Presentación con transiciones ---------- */

  var actual = 0;
  var diapositivas = [];
  var HASH = [];
  var ocupado = false;   // evita doble clic durante la transición
  var wipeT = null;

  function pintarReveals(slide) {
    var nodos = slide.querySelectorAll(".reveal");
    Array.prototype.forEach.call(nodos, function (n) {
      if (reduceMotion) { n.classList.add("in"); return; }
      var d = parseInt(n.getAttribute("data-delay"), 10) || 0;
      n.style.transitionDelay = (0.18 + d * 0.085) + "s";
      n.classList.remove("in");
    });
    // forzar reflow para que la animación vuelva a arrancar
    void slide.offsetWidth;
    Array.prototype.forEach.call(nodos, function (n) { n.classList.add("in"); });
  }

  function aplicar(i, animar) {
    diapositivas.forEach(function (s, idx) {
      s.classList.toggle("active", idx === i);
      s.classList.toggle("prev", idx < i);
      s.setAttribute("aria-hidden", idx === i ? "false" : "true");
      var enlaces = s.querySelectorAll("a, button");
      Array.prototype.forEach.call(enlaces, function (a) {
        if (idx === i) a.removeAttribute("tabindex");
        else a.setAttribute("tabindex", "-1");
      });
    });

    actual = i;

    // HUD
    var num = document.getElementById("hud-actual");
    if (num) num.textContent = (i + 1) < 10 ? "0" + (i + 1) : "" + (i + 1);
    var puntos = document.querySelectorAll(".hud__dots .dot");
    Array.prototype.forEach.call(puntos, function (d, idx) { d.classList.toggle("on", idx <= i); });
    document.body.classList.toggle("slide-dark", i === 0 || i === diapositivas.length - 1);
    document.body.classList.toggle("slide-1-activa", i === 0);

    var s = diapositivas[i];
    pintarReveals(s);
    s.scrollTop = 0;

    // Carrusel: solo corre en la pantalla de fotos
    if (s.id === "p2") iniciarCarrusel(); else pausarCarrusel();
    // Fondo rotante de fotos en la pagina del evento
    if (s.id === "p3") animarEvento(); else detenerRotacion();

    try { if (HASH[i]) history.replaceState(null, "", HASH[i]); } catch (e) { /* file:// */ }
  }

  function usarWipe(callback) {
    var wipe = document.getElementById("wipe");
    if (reduceMotion || !wipe) { callback(); return; }

    ocupado = true;
    wipe.classList.remove("salir");
    wipe.classList.add("entrar");
    clearTimeout(wipeT);
    wipeT = setTimeout(function () {
      callback();
      wipe.classList.remove("entrar");
      wipe.classList.add("salir");
      setTimeout(function () {
        wipe.classList.remove("salir");
        ocupado = false;
      }, 650);
    }, 560);
  }

  function ir(i, conWipe) {
    i = Math.max(0, Math.min(diapositivas.length - 1, i));
    if (i === actual || ocupado) return;

    if (conWipe === false) { aplicar(i); return; }
    usarWipe(function () { aplicar(i); });
  }

  function iniciarPresentacion() {
    diapositivas = Array.prototype.slice.call(document.querySelectorAll(".slide"));
    if (!diapositivas.length) return;

    document.querySelectorAll("[data-next]").forEach(function (b) {
      b.addEventListener("click", function () { ir(actual + 1); });
    });
    document.querySelectorAll("[data-prev]").forEach(function (b) {
      b.addEventListener("click", function () { ir(actual - 1); });
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight" || ev.key === "PageDown") ir(actual + 1);
      if (ev.key === "ArrowLeft" || ev.key === "PageUp") ir(actual - 1);
    });

    window.addEventListener("hashchange", function () {
      var n = parseInt((window.location.hash || "").replace("#p", ""), 10);
      if (!isNaN(n) && n >= 1 && n <= diapositivas.length) ir(n - 1, false);
    });

    diapositivas.forEach(function (s, idx) { HASH[idx] = s.id ? "#" + s.id : ""; });

    // Abrir directo en #p2, #p3 o #p4; si no, siempre desde el principio
    var hash = (window.location.hash || "").replace("#", "");
    var inicial = parseInt(hash.replace(/^p/, ""), 10);
    var abrir = 0;
    if (!isNaN(inicial) && inicial >= 1 && inicial <= diapositivas.length) {
      abrir = inicial - 1;
    } else if (window.location.hash) {
      try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) { /* file:// */ }
    }

    aplicar(abrir, false);
    iniciarBruma();
  }

  /* ---------- Carrusel de fotos ---------- */

  var carrusel = {
    lista: null, track: null, barra: null, caption: null,
    total: 0, idx: 0, t: null, raf: null, inicio: 0, dur: 5200, activo: false
  };

  var FRASES = [
    "Una tarde de plaza juntos",
    "Un día en Chascomús",
    "Una salida a Chascomús",
    "Otro día en Chascomús",
    "Un paseo en barco",
    "Cariñitos",
    "Un verano juntos",
    "Otro momento especial",
    "Juntos en familia",
    "Una nueva aventura",
    "Nuestro recuerdo favorito",
    "Juntos hasta el final",
    "Un cumpleaños en familia",
    "Una celebración familiar",
    "Un recuerdo con la familia",
    "Un beso durante un paseo",
    "Un día de verano juntos",
    "Una selfie en familia",
    "Una noche especial en pareja",
    "Una foto familiar con la camiseta argentina",
    "Un momento familiar importante",
    "Una salida juntos",
    "Una celebración familiar en casa",
    "Un festejo en familia",
    "Una noche de celebración en pareja",
    "Un momento juntos en una salida",
    "Un recuerdo familiar especial",
    "Una noche divertida juntos",
    "Una salida para compartir"
  ];

  function pintarCarrusel() {
    var c = carrusel;
    var total = c.total;
    for (var j = 0; j < total; j++) {
      // offset relativo: -2, -1, 0 (centro), 1, 2 (y el resto oculto)
      var off = j - c.idx;
      if (off > total / 2) off -= total;
      if (off < -total / 2) off += total;
      var f = c.lista[j];
      var abs = Math.abs(off);
      var visible = abs <= 2;
      f.classList.toggle("frame--center", off === 0);
      f.classList.toggle("frame--left1", off === -1);
      f.classList.toggle("frame--right1", off === 1);
      f.classList.toggle("frame--left2", off === -2);
      f.classList.toggle("frame--right2", off === 2);
      f.classList.toggle("frame--hidden", !visible);
      f.setAttribute("data-off", String(off));
      f.style.zIndex = String(10 - abs);
    }
    if (c.caption) c.caption.textContent = FRASES[c.idx % FRASES.length];
    var puntos = c.barra ? c.barra.parentNode.querySelectorAll(".showcase__dot") : [];
    Array.prototype.forEach.call(puntos, function (d, k) { d.classList.toggle("on", k === c.idx); });
  }

  function avanzarCarrusel(dir) {
    var c = carrusel;
    if (!c.total) return;
    c.idx = (c.idx + (dir || 1) + c.total) % c.total;
    pintarCarrusel();
    reiniciarProgreso();
  }

  function reiniciarProgreso() {
    var c = carrusel;
    if (!c.activo) return;
    cancelAnimationFrame(c.raf);
    c.inicio = performance.now();
    if (c.barra) c.barra.style.width = "0%";
    var paso = function (t) {
      if (!c.activo) return;
      var p = Math.min(1, (t - c.inicio) / c.dur);
      if (c.barra) c.barra.style.width = (p * 100).toFixed(2) + "%";
      if (p >= 1) { avanzarCarrusel(1); return; }
      c.raf = requestAnimationFrame(paso);
    };
    c.raf = requestAnimationFrame(paso);
  }

  function iniciarCarrusel() {
    var c = carrusel;
    if (!c.lista) {
      var track = document.getElementById("carrusel-track");
      if (!track) return;
      c.track = track;
      c.lista = Array.prototype.slice.call(track.querySelectorAll(".frame"));
      c.total = c.lista.length;
      c.barra = document.getElementById("carrusel-progreso");
      c.caption = document.getElementById("carrusel-caption");
    }
    if (c.total < 2) return;
    c.activo = true;
    pintarCarrusel();
    reiniciarProgreso();
  }

  function pausarCarrusel() {
    var c = carrusel;
    if (!c.activo) return;
    c.activo = false;
    cancelAnimationFrame(c.raf);
    clearTimeout(c.t);
  }

  function iniciarGestosCarrusel() {
    var track = document.getElementById("carrusel-track");
    if (!track) return;

    // Click en las fotos laterales
    track.addEventListener("click", function (ev) {
      var f = ev.target.closest(".frame");
      if (!f) return;
      var off = parseInt(f.getAttribute("data-off"), 10);
      if (off === 0) { avanzarCarrusel(1); return; }
      if (off < 0) avanzarCarrusel(off);
      else avanzarCarrusel(1);
    });

    // Deslizar con el dedo
    var x0 = null;
    track.addEventListener("touchstart", function (ev) {
      x0 = ev.touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) < 36) return;
      avanzarCarrusel(dx < 0 ? 1 : -1);
    }, { passive: true });

    // Teclado cuando está la pantalla de fotos activa
    document.addEventListener("keydown", function (ev) {
      if (actual !== 1) return;
      if (ev.key === "," || ev.key === "a") avanzarCarrusel(-1);
      if (ev.key === "." || ev.key === "d") avanzarCarrusel(1);
    });
  }

  /* ---------- Fondo rotante de la pagina del evento ---------- */

  var eventoImgs = [];
  var eventoIdx = 0;
  var eventoReloj = null;
  var EVENTO_MS = 5000;   // cada cuanto cambia de foto

  function iniciarRotacionEvento() {
    eventoImgs = Array.prototype.slice.call(document.querySelectorAll(".evento__img"));
    if (eventoImgs.length < 2) return;
  }

  function mostrarEvento(i) {
    if (!eventoImgs.length) return;
    eventoIdx = (i + eventoImgs.length) % eventoImgs.length;
    eventoImgs.forEach(function (img, k) {
      img.classList.toggle("on", k === eventoIdx);
    });
  }

  function iniciarRotacion() {
    if (reduceMotion) return;
    detenerRotacion();
    eventoReloj = setInterval(function () { mostrarEvento(eventoIdx + 1); }, EVENTO_MS);
  }

  function detenerRotacion() {
    if (eventoReloj) { clearInterval(eventoReloj); eventoReloj = null; }
  }

  // Reinicia la animacion de zoom de la imagen activa
  function animarEvento() {
    if (!eventoImgs.length) { iniciarRotacionEvento(); }
    if (!eventoImgs.length) return;
    mostrarEvento(0);
    iniciarRotacion();
  }

  /* ---------- Bruma / luz que sigue al cursor (portada) ---------- */

  function iniciarBruma() {
    if (reduceMotion) return;
    var g = document.querySelector(".glow");
    if (!g) return;
    window.addEventListener("pointermove", function (ev) {
      var x = (ev.clientX / window.innerWidth) * 100;
      var y = (ev.clientY / window.innerHeight) * 100;
      g.style.setProperty("--mx", x.toFixed(1) + "%");
      g.style.setProperty("--my", y.toFixed(1) + "%");
    }, { passive: true });
  }

  /* ---------- Botones con efecto imán ---------- */

  function iniciarMagnet() {
    if (reduceMotion) return;
    document.querySelectorAll(".btn-magnet").forEach(function (b) {
      b.addEventListener("pointermove", function (ev) {
        var r = b.getBoundingClientRect();
        var dx = (ev.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (ev.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = "translate(" + (dx * 10).toFixed(1) + "px," + (dy * 6).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Música ---------- */

  function fileExists(url) {
    return new Promise(function (resolve) {
      var x = new XMLHttpRequest();
      x.open("HEAD", url, true);
      x.onload = function () { resolve(x.status >= 200 && x.status < 400); };
      x.onerror = function () { resolve(false); };
      x.send();
    });
  }

  function iniciarMusica() {
    var audio = document.getElementById("musica");
    var boton = document.getElementById("btn-musica");
    if (!boton) return;

    var generada = window.MusicaGenerada;
    var generadaLista = !!(generada && generada.disponible());
    var modo = null;

    function usarGenerada() {
      modo = "generada";
      if (audio) { audio.remove(); audio = null; }
      pintar();
    }

    function suena() {
      if (modo === "archivo") return !!audio && !audio.paused;
      return !!generada && generada.activo();
    }

    function pintar() {
      var on = suena();
      boton.classList.toggle("playing", on);
      boton.setAttribute("aria-pressed", on ? "true" : "false");
      boton.setAttribute("aria-label", on ? "Pausar música" : "Reproducir música");
      document.body.classList.toggle("sonando", on);
    }

    function jugar() {
      if (modo === "archivo") {
        var p = audio.play();
        if (p && typeof p.then === "function") p.then(pintar).catch(pintar);
        else pintar();
      } else if (modo === "generada") {
        generada.iniciar();
        pintar();
      }
    }

    if (audio && E.musica) {
      audio.src = E.musica;
      modo = "archivo";
    } else {
      if (audio) { audio.remove(); audio = null; }
      if (generadaLista) modo = "generada";
    }

    if (!modo) { boton.hidden = true; return; }

    if (modo === "archivo") {
      fileExists(E.musica).then(function (ok) {
        if (!ok) { if (generadaLista) usarGenerada(); else boton.hidden = true; }
      });
    }

    boton.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (suena()) {
        if (modo === "archivo") audio.pause(); else generada.pausar();
        pintar();
      } else {
        jugar();
      }
    });

    // Los navegadores no permiten audio con sonido sin un gesto del visitante,
    // pero SI permiten arrancar la reproduccion en silencio.
    //  1) Al cargar intentamos play() con sonido. Si el navegador lo permite,
    //     la musica empieza sola desde el primer segundo.
    //  2) Si lo bloquea, arrancamos en silencio para que el audio ya este
    //     corriendo, y con el PRIMER toque / tecla / scroll en cualquier parte
    //     le activamos el sonido. No hay que apretar ningun boton.
    var arrancando = false;
    var sonidoActivo = false;

    function marcarIniciada() {
      document.body.classList.add("musica-iniciada");
      GESTOS.forEach(function (e2) { window.removeEventListener(e2, primerGesto); });
      document.removeEventListener("scroll", primerGesto, true);
    }

    function intentarArranque() {
      if (modo !== "archivo" || arrancando) return;
      arrancando = true;
      audio.muted = false;
      var p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          sonidoActivo = true;
          arrancando = false;
          pintar();
          if (suena()) marcarIniciada();
        }).catch(function () {
          arrancando = false;
          arrancarSilenciado();
        });
      } else {
        arrancando = false;
        pintar();
        if (suena()) marcarIniciada();
      }
    }

    function arrancarSilenciado() {
      if (modo !== "archivo" || sonidoActivo || !audio.paused) return;
      audio.muted = true;
      var p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () { pintar(); }).catch(function () {});
      }
    }

    // El primer gesto del visitante (toque, tecla, scroll o mover) activa el sonido.
    function primerGesto() {
      if (!audio) return;
      if (audio.paused) { audio.muted = false; jugar(); }
      else if (audio.muted) { audio.muted = false; pintar(); }
      sonidoActivo = true;
      if (suena()) marcarIniciada();
    }
    var GESTOS = ["pointerdown", "touchstart", "keydown", "mousedown", "wheel"];
    GESTOS.forEach(function (evt) {
      window.addEventListener(evt, primerGesto, { passive: true });
    });
    document.addEventListener("scroll", primerGesto, { passive: true, capture: true });
    window.addEventListener("touchmove", primerGesto, { passive: true });

    if (modo === "archivo") {
      // Intento de autoplay con sonido (navegadores que lo permiten).
      intentarArranque();
      audio.addEventListener("loadedmetadata", intentarArranque, { once: true });
      audio.addEventListener("canplay", function () { if (!suena()) intentarArranque(); }, { once: true });

      audio.addEventListener("play", pintar);
      audio.addEventListener("pause", pintar);
      audio.addEventListener("error", function () {
        if (generadaLista) usarGenerada(); else boton.hidden = true;
      });
      fileExists(E.musica).then(function (ok) {
        if (!ok && generadaLista) usarGenerada();
      });
    }

    window.__musica = {
      jugar: jugar,
      suena: suena,
      iniciarSiPuede: function () { if (!suena()) intentarArranque(); }
    };

    pintar();
  }

  /* ---------- Pétalos y estrellas ---------- */

  function pintarPetalos() {
    var cont = document.querySelector(".petals");
    if (!cont || reduceMotion) return;
    for (var i = 0; i < 18; i++) {
      var p = document.createElement("span");
      p.className = "petal";
      p.style.left = (Math.random() * 100) + "%";
      p.style.animationDuration = (11 + Math.random() * 11).toFixed(1) + "s";
      p.style.animationDelay = (-Math.random() * 14).toFixed(1) + "s";
      p.style.setProperty("--drift", (Math.random() * 9 - 4.5).toFixed(1) + "vw");
      p.style.setProperty("--size", (8 + Math.random() * 9).toFixed(1) + "px");
      cont.appendChild(p);
    }
  }

  function pintarEstrellas() {
    var cont = document.querySelector(".gracias__stars");
    if (!cont || reduceMotion) return;
    for (var i = 0; i < 34; i++) {
      var s = document.createElement("span");
      s.className = "star";
      s.style.left = (Math.random() * 100) + "%";
      s.style.top = (Math.random() * 100) + "%";
      s.style.animationDelay = (Math.random() * 6).toFixed(2) + "s";
      s.style.animationDuration = (3 + Math.random() * 4).toFixed(2) + "s";
      s.style.setProperty("--s", (1 + Math.random() * 2).toFixed(1) + "px");
      cont.appendChild(s);
    }
  }

  /* ---------- Arranque ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    pintarEvento();
    pintarInvitado();
    iniciarRotacionEvento();
    iniciarPresentacion();
    iniciarGestosCarrusel();
    iniciarMusica();
    iniciarMagnet();
    iniciarCompartir();
    pintarPetalos();
    pintarEstrellas();
  });
})();
