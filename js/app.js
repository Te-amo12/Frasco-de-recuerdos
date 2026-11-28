(() => {
  'use strict';

  const UN_DIA = 86400000;
  const INICIO = Date.parse('2026-11-26');
  const $ = id => document.getElementById(id);
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const azar = (a, b) => a + Math.random() * (b - a);
  const numero = fecha => Math.round((Date.parse(fecha) - INICIO) / UN_DIA) + 1;
  const formato = (fecha, opciones) => new Date(fecha).toLocaleDateString('es-PE', { timeZone: 'UTC', ...opciones });
  const MESES = Array.from({ length: 61 }, (_, i) => new Date(Date.UTC(2026, 10 + i)).toISOString().slice(0, 7));
  const delMes = mes => RECUERDOS.filter(([fecha]) => fecha.startsWith(mes)).sort((a, b) => a[0].localeCompare(b[0]));

  // Todos los días del mes: los que no tienen página quedan apagados
  const FIN = Date.parse('2031-11-26');
  function diasDelMes(mes) {
    const dias = [];
    for (let t = Date.parse(mes + '-01'); new Date(t).toISOString().startsWith(mes); t += UN_DIA) {
      if (t < INICIO || t > FIN) continue;
      const fecha = new Date(t).toISOString().slice(0, 10);
      dias.push(RECUERDOS.find(r => r[0] === fecha) || [fecha]);
    }
    return dias;
  }
  const encendida = datos => datos.length > 1;
  const avisarApagada = datos => $('aviso').textContent = `La estrella del Día ${numero(datos[0])} se encenderá pronto 🔒`;

  function crear(etiqueta, props = {}) {
    return Object.assign(document.createElement(etiqueta), props);
  }

  // Color de cada tema: [brillo, color, borde]. Agrega más si usas otro ícono.
  const TONOS = {
    '🧸': ['#fff3e6', '#ffb27a', '#d9702f'],
    '⭐': ['#fffbe6', '#ffd056', '#f09a1c'],
    '🌹': ['#fff0f4', '#ff7a9c', '#d81e55'],
    '💌': ['#f6efff', '#c39bff', '#7d4bd6'],
    '🌙': ['#eef7ff', '#8cc8ff', '#3f7fd6']
  };

  // ---------- Fondo y estantería ----------
  function pintarCielo() {
    for (let i = 0; i < 60; i++) {
      const estrella = crear('i');
      estrella.style.cssText = `left:${azar(0, 100)}%;top:${azar(0, 100)}%;animation-delay:-${azar(0, 6)}s`;
      $('cielo').append(estrella);
    }
  }

  function pintarLuces() {
    const tonos = ['#ffd877', '#ff7aa8', '#8cc8ff', '#c39bff'];
    for (let i = 0; i < 14; i++) {
      const foco = crear('b');
      foco.style.cssText = `--c:${tonos[i % 4]};top:${Math.sin(i / 13 * Math.PI) * 14}px;animation-delay:-${i * .3}s`;
      $('luces').append(foco);
    }
  }

  function pintarRepisa() {
    let anio, estante;
    MESES.forEach((mes, i) => {
      if (mes.slice(0, 4) !== anio) {
        anio = mes.slice(0, 4);
        estante = crear('div', { className: 'estante' });
        const adorno = { 2026: '🧸', 2027: '🪴', 2028: '🕯️', 2029: '🌷', 2030: '🐻', 2031: '💐' }[anio];
        $('repisa').append(crear('h2', { textContent: `${adorno} ${anio} ${adorno}` }), estante);
      }
      const cuantos = delMes(mes).length;
      const nombre = formato(mes + '-01', { month: 'long' });
      const boton = crear('button', { className: `frasco ${cuantos ? 'lleno' : 'vacio'}` });
      boton.setAttribute('aria-label', `${nombre} ${anio}: ${cuantos} recuerdos`);
      const vidrio = crear('span', { className: 'vidrio' });
      for (const [, , icono] of delMes(mes).slice(0, 12)) {
        const mini = crear('em', { textContent: '★' });
        mini.style.color = (TONOS[icono] || TONOS['⭐'])[1];
        vidrio.append(mini);
      }
      boton.append(vidrio, crear('span', { className: 'etiqueta', textContent: nombre }));
      boton.addEventListener('click', () => frasco.abrir(i));
      estante.append(boton);
    });
  }

  // ---------- Frasco con física ----------
  const frasco = (() => {
    const lienzo = $('lienzo');
    const g = lienzo.getContext('2d');
    let W = 0, H = 0, caja = {}, radio = 30, indice = 0;
    let estrellas = [], marcada = null, zoom = 1, metaZoom = 1;
    let inclinacion = 0, velocidadInclinacion = 0, cuadro = null, previo = null, recorrido = 0;
    const camara = { x: 0, y: 0 };

    // La estrella se dibuja una sola vez y luego se copia (más rápido)
    function sprite(claro, medio, borde) {
      const c = crear('canvas', { width: 160, height: 160 });
      const x = c.getContext('2d');
      const color = x.createRadialGradient(64, 56, 4, 80, 80, 62);
      color.addColorStop(0, claro); color.addColorStop(.6, medio); color.addColorStop(1, borde);
      x.shadowColor = medio; x.shadowBlur = 18;
      x.fillStyle = color; x.strokeStyle = color; x.lineWidth = 12; x.lineJoin = 'round';
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 36 : 62;
        x.lineTo(80 + Math.cos(a) * r, 80 + Math.sin(a) * r);
      }
      x.closePath(); x.stroke(); x.fill();
      return c;
    }
    const colores = {};                        // un color por ícono
    for (const [icono, tonos] of Object.entries(TONOS)) colores[icono] = sprite(...tonos);
    const dorada = sprite('#fffbe6', '#ffd056', '#f09a1c');
    const apagada = sprite('#8d86a3', '#615a7a', '#3d3754');
    let destape = 0, metaDestape = 0;
    const polvo = Array.from({ length: 30 }, () => ({ x: Math.random(), y: Math.random(), f: azar(0, 7) }));

    function medir() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = lienzo.clientWidth; H = lienzo.clientHeight;
      lienzo.width = W * dpr; lienzo.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ancho = Math.min(W * .86, H * .72);
      caja = { x: (W - ancho) / 2, y: H * .13, w: ancho, h: H * .83 };
      radio = limitar(ancho / 12, 15, 30);
    }

    function abrir(i, buscado) {
      indice = i;
      $('repisa').hidden = true;
      $('detalle').hidden = false;
      medir();
      const lista = diasDelMes(MESES[i]);
      const porFila = Math.max(1, Math.floor(caja.w / (radio * 2)));
      estrellas = lista.map((datos, n) => ({
        datos,
        x: caja.x + radio + (n % porFila) * radio * 2,
        y: caja.y + radio + Math.floor(n / porFila) * radio * 1.6,
        vx: azar(-2, 2), vy: 0, giro: azar(0, 7)
      }));
      marcada = estrellas.find(e => e.datos[0] === buscado?.[0]) || null;
      ponerZoom(1);
      $('mes').textContent = formato(MESES[i] + '-01', { month: 'long', year: 'numeric' });
      $('antes').disabled = i === 0;
      $('despues').disabled = i === MESES.length - 1;
      $('aviso').textContent = lista.some(encendida) ? 'Agita el frasco y toca una estrella encendida ✨' : 'Estas estrellas aún están apagadas 🔒';
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(animar);
    }

    function cerrar() {
      cancelAnimationFrame(cuadro);
      $('detalle').hidden = true;
      $('repisa').hidden = false;
      $('aviso').textContent = 'Toca un frasco para abrirlo 🫙';
    }

    function ponerZoom(valor) {
      metaZoom = valor;
      $('lupa').textContent = valor === 1 ? '🔍' : '↩';
    }

    function fisica() {
      for (const e of estrellas) {
        e.vy += .22; e.vx += inclinacion * .35;
        e.vx *= .99; e.vy *= .99;
        e.x += e.vx; e.y += e.vy; e.giro += e.vx * .015;
        const x = limitar(e.x, caja.x + radio, caja.x + caja.w - radio);
        const y = limitar(e.y, caja.y + radio, caja.y + caja.h - radio - 4);
        if (x !== e.x) { e.x = x; e.vx *= -.6; }
        if (y !== e.y) { e.y = y; e.vy *= -.45; e.vx *= .94; }
      }
      for (let i = 0; i < estrellas.length; i++) {
        for (let j = i + 1; j < estrellas.length; j++) {
          const a = estrellas[i], b = estrellas[j];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
          const falta = radio * 1.75 - d;
          if (falta <= 0) continue;
          const x = dx / d * falta / 2, y = dy / d * falta / 2;
          a.x -= x; a.y -= y; b.x += x; b.y += y;
          a.vx -= x * .08; a.vy -= y * .08; b.vx += x * .08; b.vy += y * .08;
        }
      }
      // El frasco vuelve a su sitio como un péndulo
      velocidadInclinacion = (velocidadInclinacion - inclinacion * .06) * .92;
      inclinacion += velocidadInclinacion;
    }

    function vidrio(t) {
      const { x, y, w, h } = caja;
      const brillo = g.createLinearGradient(x, 0, x + w, 0);
      brillo.addColorStop(0, '#ffffff40'); brillo.addColorStop(.18, '#ffffff08');
      brillo.addColorStop(.8, '#bfe3ff12'); brillo.addColorStop(1, '#ffffff38');
      g.fillStyle = brillo; g.strokeStyle = '#dcf0ffaa'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(x - 4, y, w + 8, h, [30, 30, 54, 54]); g.fill(); g.stroke();

      const corcho = g.createLinearGradient(-w * .28, 0, w * .28, 0);
      corcho.addColorStop(0, '#8d5d2c'); corcho.addColorStop(.4, '#e5bc80'); corcho.addColorStop(1, '#8d5d2c');
      g.fillStyle = corcho;
      destape += (metaDestape - destape) * .14;
      g.save();
      g.translate(x + w / 2 + destape * w * .22, y - H * .05 - destape * H * .06);
      g.rotate(destape * .6);
      g.beginPath(); g.roundRect(-w * .28, -H * .035, w * .56, H * .07, 10); g.fill();
      g.restore();
      g.fillStyle = '#ff5c93';
      g.beginPath(); g.roundRect(x + w * .17, y - H * .022, w * .66, H * .028, 6); g.fill();

      for (const p of polvo) {
        g.globalAlpha = .25 + .25 * Math.sin(t / 500 + p.f);
        g.fillStyle = '#fff';
        g.fillRect(x + p.x * w, y + 20 + p.y * (h - 50), 2, 2);
      }
      g.globalAlpha = 1;
    }

    function estrella(e, i, t) {
      if (e.oculta) return;
      const elegida = e === marcada;
      const lado = radio * 2.7 * (elegida ? 1.12 + Math.sin(t / 180) * .06 : 1);
      g.save();
      g.translate(e.x, e.y);
      g.save();
      g.rotate(Math.sin(e.giro) * .5);
      g.globalAlpha = encendida(e.datos) ? 1 : .6;
      g.drawImage(encendida(e.datos) ? colores[e.datos[2]] || dorada : apagada, -lado / 2, -lado / 2, lado, lado);
      g.globalAlpha = 1;
      g.restore();
      g.fillStyle = encendida(e.datos) ? '#4a1030' : '#ddd8ee';
      g.font = `700 ${radio * .4}px Quicksand, sans-serif`;
      g.fillText(`Día ${numero(e.datos[0])}`, 0, -radio * .12);
      g.font = `${radio * .42}px serif`;
      g.fillText(e.datos[2] || '', 0, radio * .36);
      if (zoom > 1.4 && encendida(e.datos)) {
        const texto = e.datos[1], alto = i % 2 ? -radio * 1.55 : radio * 1.55;
        g.font = `700 ${radio * .34}px Quicksand, sans-serif`;
        const ancho = g.measureText(texto).width + 12;
        g.fillStyle = '#1a0830dd';
        g.beginPath(); g.roundRect(-ancho / 2, alto - radio * .28, ancho, radio * .56, 8); g.fill();
        g.fillStyle = '#fff'; g.fillText(texto, 0, alto);
      }
      g.restore();
    }

    function animar(t) {
      fisica();
      zoom += (metaZoom - zoom) * .12;
      const foco = marcada || estrellas[0] || { x: W / 2, y: H / 2 };
      const metaX = metaZoom > 1 ? W / 2 - foco.x * metaZoom : 0;
      const metaY = metaZoom > 1 ? H / 2 - foco.y * metaZoom : 0;
      camara.x += (metaX - camara.x) * .12;
      camara.y += (metaY - camara.y) * .12;

      g.clearRect(0, 0, W, H);
      g.save();
      g.translate(camara.x, camara.y); g.scale(zoom, zoom);
      g.translate(W / 2, H); g.rotate(inclinacion * .25); g.translate(-W / 2, -H);
      vidrio(t);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      estrellas.forEach((e, i) => estrella(e, i, t));
      g.restore();
      cuadro = requestAnimationFrame(animar);
    }

    // ---------- Gestos ----------
    lienzo.addEventListener('pointerdown', ev => {
      previo = ev; recorrido = 0;
      lienzo.setPointerCapture(ev.pointerId);
    });
    lienzo.addEventListener('pointermove', ev => {
      if (!previo) return;
      const dx = ev.clientX - previo.clientX, dy = ev.clientY - previo.clientY;
      recorrido += Math.abs(dx) + Math.abs(dy);
      velocidadInclinacion += limitar(dx, -20, 20) * .002;
      for (const e of estrellas) {
        e.vx += limitar(dx, -20, 20) * .06;
        e.vy += limitar(dy, -20, 20) * .12 - Math.abs(dx) * .02;
      }
      previo = ev;
    });
    lienzo.addEventListener('pointercancel', () => previo = null);
    lienzo.addEventListener('pointerup', ev => {
      previo = null;
      if (recorrido > 10) return;
      const r = lienzo.getBoundingClientRect();
      const x = (ev.clientX - r.left - camara.x) / zoom, y = (ev.clientY - r.top - camara.y) / zoom;
      const tocada = estrellas.find(e => Math.hypot(e.x - x, e.y - y) < radio * 1.3);
      if (tocada) sacar(tocada);
    });

    // La estrella sale volando por la boca del frasco y se abre la carta
    let volando = false;
    async function sacar(e) {
      if (!e) return;
      if (!encendida(e.datos)) { marcada = e; return avisarApagada(e.datos); }
      if (volando) return;
      volando = true;
      marcada = e;
      ponerZoom(1);
      metaDestape = 1;
      navigator.vibrate?.(30);
      const r = lienzo.getBoundingClientRect();
      const vuela = crear('div', { className: 'voladora', textContent: e.datos[2] });
      vuela.style.setProperty('--tono', (TONOS[e.datos[2]] || TONOS['⭐'])[1]);
      document.body.append(vuela);
      const punto = (x, y, escala, giro) => ({ transform: `translate(${x - 40}px, ${y - 40}px) scale(${escala}) rotate(${giro}deg)` });
      e.oculta = true;
      await vuela.animate([
        punto(r.left + e.x, r.top + e.y, .6, 0),
        punto(r.left + W / 2, r.top + caja.y - 10, .8, 220),
        punto(innerWidth / 2, innerHeight / 2, 3, 720)
      ], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }).finished;
      vuela.remove();
      e.oculta = false;
      metaDestape = 0;
      volando = false;
      if (!$('detalle').hidden) mostrarTarjeta(e.datos);
    }

    $('volver').addEventListener('click', cerrar);
    $('antes').addEventListener('click', () => abrir(indice - 1));
    $('despues').addEventListener('click', () => abrir(indice + 1));
    $('lupa').addEventListener('click', () => ponerZoom(metaZoom === 1 ? 1.8 : 1));
    addEventListener('resize', () => { if (!$('detalle').hidden) medir(); });

    return { abrir, cerrar, buscar: datos => sacar(estrellas.find(e => e.datos[0] === datos[0])) };
  })();

  // ---------- Tarjeta y buscador ----------
  function mostrarTarjeta([fecha, tema, icono, enlace]) {
    $('vista').textContent = icono;
    $('insignia').textContent = `Día ${numero(fecha)}`;
    $('nombre').textContent = tema;
    $('fecha').textContent = `Creado el ${formato(fecha, { day: 'numeric', month: 'long', year: 'numeric' })}`;
    $('abrir').hidden = !enlace;
    $('pendiente').hidden = !!enlace;
    if (enlace) $('abrir').href = enlace;
    $('tarjeta').showModal();
  }

  $('cerrar').addEventListener('click', () => $('tarjeta').close());
  $('buscar').addEventListener('submit', ev => {
    ev.preventDefault();
    const n = Number($('texto').value.match(/\d+/)?.[0]);
    const hallado = MESES.flatMap(diasDelMes).find(([fecha]) => numero(fecha) === n);
    if (!hallado) {
      $('aviso').textContent = 'Ese número de día no existe 🔒';
      return;
    }
    $('texto').blur();
    frasco.abrir(MESES.indexOf(hallado[0].slice(0, 7)), hallado);
    frasco.buscar(hallado);
  });

  $('resumen').textContent = `✨ ${RECUERDOS.length} estrellas guardadas · 2026 – 2031`;
  pintarCielo();
  pintarLuces();
  pintarRepisa();
  frasco.cerrar();
})();
