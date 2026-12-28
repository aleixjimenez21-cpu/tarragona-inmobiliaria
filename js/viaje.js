/* La escena se dibuja en un solo canvas: carretera, furgoneta, puerta corredera e interior.
   El tiempo mueve los 4 primeros segundos; después todo lo mueve el scroll. */
(() => {
  const $ = id => document.getElementById(id);
  const raiz = document.documentElement;
  const lienzo = $('escena'), ctx = lienzo.getContext('2d', { alpha: false });
  const titular = $('titular'), apertura = $('apertura'), corte = $('apagon');
  const paradas = [...document.querySelectorAll('.parada')], viajes = [...document.querySelectorAll('.viaje')];
  const nombres = [...document.querySelectorAll('.linea a')].map(a => a.getAttribute('aria-label').replace(/^Parada (\d): /, '$1. '));
  const lugar = $('lugar'), luz = $('luz');
  /* El viaje que sale de la parada donde se apagan las luces */
  const trasCorte = +corte.closest('.parada').dataset.parada - 1;
  const planos = [...document.querySelectorAll('.escena')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  /* Medidas de la furgoneta en su dibujo original (2720 × 1530) */
  const F = {
    w: 2720, h: 1530, k: .8, suelo: 1359, medio: 1360,
    puerta: { x: 937, y: 326, w: 663, h: 886 },
    faro: { x: 2492, y: 940 }, faro2: { x: 2588, y: 932 },
    ruedas: [[668, 1208], [2217, 1208]], llanta: 102, rueda: 154
  };
  /* ALEIX, dibujado con la letra de la web: 2139 × 688, apoyado en y = 0 */
  const NOMBRE = new Path2D('M0 0 137 -688H393L530 0H337L323 -101H201L188 0ZM222 -253H303L282 -407Q281 -416 280 -431Q278 -446 276 -464Q274 -483 272 -502Q269 -520 267 -535H258Q256 -516 254 -492Q251 -469 248 -446Q246 -424 243 -407ZM556 0V-688H739V-158H938V0ZM974 0V-688H1369V-530H1157V-428H1333V-270H1157V-158H1374V0ZM1422 0V-688H1605V0ZM1623 0 1760 -363 1639 -688H1833L1884 -505H1888L1939 -688H2124L2004 -363L2139 0H1944L1879 -221H1875L1809 0Z'), NW = 2139, NH = 688;
  const DURACION = 4.7, DE_LADO = 1.95; /* antes de DE_LADO la furgoneta viene de frente */

  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const tramo = (v, a, b) => lim((v - a) / (b - a));
  const suave = u => u * u * (3 - 2 * u);
  const mezcla = (a, b, u) => a + (b - a) * u;

  const img = {};
  const cargar = (n, src) => new Promise(ok => {
    const i = new Image();
    i.onload = () => { img[n] = i; ok(); };
    /* Sin WebP (iOS 13 o anterior) prueba la copia en PNG o JPG */
    i.onerror = () => { i.onerror = ok; i.src = src.replace('media/', 'media/compat/').replace('.webp', n === 'furgo' ? '.png' : '.jpg'); };
    i.src = src;
  });

  /* Si el móvil no llega a dibujar fluido, la escena baja de resolución */
  let calidad = 1, lentos = 0;
  let alto = true, W = 0, H = 0, V = 0, D = 1, esc = 1, suelo = 0, vx = 0;
  let t = 0, prisa = 1, arrancado = false, reloj = 0, pedido = 0, y = 0, yMeta = 0, manual = false;
  let sombra, haz, halo, ultimo = '';
  const foco = document.createElement('canvas');
  let tops = {};

  function sprites() {
    /* Silueta para apagar la furgoneta en lo oscuro */
    sombra = document.createElement('canvas'); sombra.width = F.w / 4; sombra.height = F.h / 4;
    let c = sombra.getContext('2d');
    if (img.furgo) { c.drawImage(img.furgo, 0, 0, sombra.width, sombra.height); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#020202'; c.fillRect(0, 0, 999, 999); }

    /* Haz de luz: cono suave hacia la derecha */
    haz = document.createElement('canvas'); haz.width = 640; haz.height = 320;
    c = haz.getContext('2d');
    const d = c.createImageData(640, 320);
    for (let j = 0; j < 320; j++) for (let i = 0; i < 640; i++) {
      const x = (i + 1) / 640, ang = (j - 150) / 320 / (x * .72 + .012);
      const cono = Math.exp(-((ang * 2.5) ** 2)), lejos = (1 - x) ** 1.7 / (1 + x * 2.2);
      const q = (j * 640 + i) * 4;
      d.data[q] = 255; d.data[q + 1] = 219; d.data[q + 2] = 168;
      d.data[q + 3] = 255 * lim(cono * lejos * .62 * lim(x * 26)) * (.95 + Math.random() * .1);
    }
    c.putImageData(d, 0, 0);

    halo = document.createElement('canvas'); halo.width = halo.height = 256;
    c = halo.getContext('2d');
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,248,232,1)'); g.addColorStop(.07, 'rgba(255,234,200,.95)');
    g.addColorStop(.2, 'rgba(255,212,150,.32)'); g.addColorStop(.5, 'rgba(255,200,130,.07)'); g.addColorStop(1, 'rgba(255,200,130,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);

    /* Grano de película */
    const n = document.createElement('canvas'); n.width = n.height = 256;
    c = n.getContext('2d'); const r = c.createImageData(256, 256);
    for (let i = 0; i < r.data.length; i += 4) { r.data[i] = r.data[i + 1] = r.data[i + 2] = Math.random() * 255; r.data[i + 3] = 255; }
    c.putImageData(r, 0, 0);
    document.querySelector('.grano').style.backgroundImage = `url(${n.toDataURL()})`;
  }

  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2) * calidad;
    if (w !== W || d !== D || Math.abs(h - H) > 1) {
      W = w; H = h; D = d;
      lienzo.width = Math.round(W * D); lienzo.height = Math.round(H * D);
    }
    /* Alto estable: no salta cuando el móvil esconde su barra */
    V = apertura.firstElementChild.offsetHeight;
    const ancho = Math.min(W * 1.045, 1800, H * 1.12);
    esc = ancho / F.w;
    vx = W / 2 - 1361 * esc;
    alto = W < 900 && !(W > H && H <= 500);
    suelo = alto ? Math.min(V * .715, V - 192) : V * .8;
    const top = e => e.getBoundingClientRect().top + scrollY;
    tops = {
      a: apertura.offsetHeight - V,
      p: paradas.map(top), v: viajes.map(e => [top(e), e.offsetHeight - V]),
      corte: top(corte), futuro: top($('futuro')), contacto: top($('contacto')),
      f: planos.map(e => [top(e), e.offsetHeight])
    };
    ultimo = '';
  }

  /* El nombre ocupa el cielo entero y la furgoneta lo tapa por abajo */
  function sitioNombre() {
    const margen = alto ? W * .045 : W * .04, techo = suelo - 1235 * esc, pie = techo + (alto ? 170 : 300) * esc;
    const sx = (W - margen * 2) / NW, talla = Math.min((pie - V * (alto ? .085 : .07)), NH * sx * (alto ? 2.45 : 1.15));
    return { x: margen, y: pie, sx, sy: talla / NH };
  }
  function trazarNombre(c, k = 1) {
    const n = sitioNombre();
    c.save(); c.scale(k, k); c.translate(n.x, n.y); c.scale(n.sx, n.sy); c.fillStyle = '#fff'; c.fill(NOMBRE); c.restore();
  }
  function nombre(e) {
    const n = sitioNombre(), fx = (e.xFaro - n.x) / n.sx, pasa = e.nombre;
    ctx.save(); ctx.translate(n.x, n.y); ctx.scale(n.sx, n.sy);
    /* El metal se enciende por donde ya ha pasado el faro */
    let g = ctx.createLinearGradient(0, -NH, 0, 0);
    g.addColorStop(0, '#8f918f'); g.addColorStop(.42, '#efeeea'); g.addColorStop(.7, '#ffe6bd'); g.addColorStop(1, '#ffc980');
    ctx.fillStyle = g; ctx.globalAlpha = 1; ctx.fill(NOMBRE);
    const borde = mezcla(fx - 250, NW + 1200, pasa);
    g = ctx.createLinearGradient(borde - 700, 0, borde + 250, 0);
    g.addColorStop(0, 'rgba(5,5,5,0)'); g.addColorStop(1, 'rgba(5,5,5,.93)');
    ctx.fillStyle = g; ctx.fill(NOMBRE);
    ctx.restore();
  }

  /* Una franja de la foto de la carretera, repetida en espejo */
  function capa(c, dx, a, b) {
    const r = img.carretera, e = esc * 1.72, rw = 3061 * e, rh = 1312 * e, y0 = suelo - rh * .815;
    const sy = r.height * a, sh = r.height * (b - a);
    let n = Math.floor(-dx / rw) - 1;
    for (let x = dx + n * rw; x < W * 2; x += rw, n++) {
      if (x + rw < -W) continue;
      c.save(); c.translate(x, y0 + rh * a);
      if (n & 1) { c.translate(rw, 0); c.scale(-1, 1); }
      c.drawImage(r, 0, sy, r.width, sh, 0, 0, rw + .6, rh * (b - a) + .6);
      c.restore();
    }
  }
  const pisa = desp => -desp - 3061 * esc * 1.72 * .3;

  /* Del negro de la noche al gris cálido del amanecer */
  const cielo = (alba, a = 1) => `rgba(${5 + 47 * alba | 0},${5 + 41 * alba | 0},${5 + 37 * alba | 0},${a})`;

  function carretera(desp, nivel, alba) {
    if (!img.carretera) return;
    const e = esc * 1.72, rw = 3061 * e, rh = 1312 * e, corte = .53, y0 = suelo - rh * .815;
    ctx.globalAlpha = nivel;
    capa(ctx, -desp * .22 - rw * .3, 0, corte);
    capa(ctx, pisa(desp), corte, 1);
    ctx.globalAlpha = 1;
    let g = ctx.createLinearGradient(0, y0, 0, y0 + rh * .4);
    g.addColorStop(0, cielo(alba)); g.addColorStop(1, cielo(alba, 0));
    ctx.fillStyle = g; ctx.fillRect(-W, y0 - 2, W * 3, rh * .4 + 2);
    if (alba > 0) {
      /* Amanece: la luz cálida sube desde el horizonte */
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alba;
      const hy = y0 + rh * corte, alto = Math.max(rh * .62, hy * .8), baja = rh * .13, k = alto / (alto + baja), c = ctx.createLinearGradient(0, hy - alto, 0, hy + baja);
      c.addColorStop(0, 'rgba(160,140,118,0)'); c.addColorStop(.5 * k, 'rgba(176,146,112,.28)'); c.addColorStop(.86 * k, 'rgba(255,200,136,.6)'); c.addColorStop(k, 'rgba(255,208,150,.62)'); c.addColorStop(k + (1 - k) * .35, 'rgba(255,200,140,.3)'); c.addColorStop(1, 'rgba(255,200,140,0)');
      ctx.fillStyle = c; ctx.fillRect(-W, hy - alto, W * 3, alto + baja);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    g = ctx.createLinearGradient(0, suelo + rh * .015, 0, y0 + rh);
    g.addColorStop(0, 'rgba(5,5,5,0)'); g.addColorStop(1, '#050505');
    ctx.fillStyle = g; ctx.fillRect(-W, suelo, W * 3, y0 + rh - suelo + 2);
    ctx.fillStyle = '#050505'; ctx.fillRect(-W, y0 + rh, W * 3, H);
  }

  /* Farola al borde de la carretera: se enciende al llegar a cada parada */
  function farola(x, nivel) {
    if (x < -W * .6 || x > W * 1.6) return;
    const s = esc, alto = 1780 * s, y0 = suelo - 150 * s, b = 330 * s, yl = y0 - alto + 26 * s;
    ctx.save();
    ctx.strokeStyle = '#2b2d2d'; ctx.lineCap = 'round'; ctx.lineWidth = 24 * s;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 - alto + 90 * s); ctx.quadraticCurveTo(x, y0 - alto, x + 90 * s, y0 - alto); ctx.lineTo(x + b, y0 - alto); ctx.stroke();
    ctx.fillStyle = '#3a3c3c'; ctx.fillRect(x + b - 40 * s, y0 - alto - 6 * s, 190 * s, 30 * s);
    if (nivel > 0) {
      const lx = x + b + 55 * s;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = nivel;
      const g = ctx.createLinearGradient(0, yl, 0, suelo + 60 * s);
      g.addColorStop(0, 'rgba(255,217,160,.42)'); g.addColorStop(.5, 'rgba(255,212,150,.12)'); g.addColorStop(1, 'rgba(255,212,150,.03)');
      for (const q of [1, .88, .76, .64, .52]) {
        ctx.globalAlpha = nivel * .25; ctx.fillStyle = g; ctx.beginPath();
        ctx.moveTo(lx - 70 * s, yl); ctx.lineTo(lx + 70 * s, yl); ctx.lineTo(lx + 1050 * s * q, suelo + 60 * s); ctx.lineTo(lx - 1050 * s * q, suelo + 60 * s); ctx.fill();
      }
      ctx.globalAlpha = nivel * .9; const h = 300 * s; ctx.drawImage(halo, lx - h, yl - h, 2 * h, 2 * h);
    }
    ctx.restore();
  }

  /* Mancha de luz: la misma foto del asfalto, iluminada solo donde llega el faro */
  function mancha(x, yy, rx, ry, a, desp) {
    if (a <= .003 || !img.carretera || x - rx > W) return;
    const q = .75, w = Math.ceil(rx * 2 * q), h = Math.ceil(ry * 2 * q);
    if (foco.width !== w || foco.height !== h) { foco.width = w; foco.height = h; }
    const c = foco.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
    c.setTransform(q, 0, 0, q, -(x - rx) * q, -(yy - ry) * q);
    capa(c, pisa(desp), .53, 1);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(255,216,164)'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    c.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#000'); g.addColorStop(.4, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let v = a; v > .003; v -= 1) { ctx.globalAlpha = Math.min(1, v); ctx.drawImage(foco, x - rx, yy - ry, rx * 2, ry * 2); }
    ctx.restore();
  }

  function dibujar(e) {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = cielo(e.alba); ctx.fillRect(0, 0, W, H);
    const P = F.puerta, s = esc, bx = vx + e.x, by = suelo - F.suelo * s;

    /* Cámara: se acerca al hueco de la puerta hasta que el interior llena la pantalla */
    const cx = bx + (P.x + P.w * .5) * s, cy = by + (P.y + P.h * .47) * s;
    const Z = Math.max(W / (P.w * .8 * s), H / (P.h * .84 * s));
    const z = Z ** e.zoom, k = Z > 1 ? (1 - 1 / z) / (1 - 1 / Z) : 0;
    const dentro = e.zoom > .999;
    ctx.save();
    ctx.translate(mezcla(cx, W / 2, k), mezcla(cy, H / 2, k)); ctx.scale(z, z); ctx.translate(-cx, -cy);

    if (!dentro) {
      carretera(e.camino, e.carretera, e.alba);
      if (e.nombre >= 0) nombre(e);
      for (const f of e.farolas) {
        farola(f.x, f.nivel);
        mancha(f.x + 385 * s, suelo + 20 * s, 1250 * s, 330 * s, f.nivel * 1.5, e.camino);
      }
      mancha(bx + 3250 * s, suelo - 40 * s, 1250 * s, 420 * s, e.faros * 2, e.camino);
      if (e.puerta > 0) mancha(cx, suelo + 60 * s, 820 * s, 260 * s, e.puerta * 1.7, e.camino);
      /* sombra bajo el chasis */
      ctx.save(); ctx.translate(bx + F.medio * s, suelo - 4 * s); ctx.scale(1, .045);
      const g = ctx.createRadialGradient(0, 0, 200 * s, 0, 0, 1400 * s);
      g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.75, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(-1400 * s, -1400 * s, 2800 * s, 2800 * s); ctx.restore();
    }

    ctx.translate(bx, by); ctx.scale(s, s);
    if (!dentro && img.furgo) {
      ctx.save();
      /* La carrocería cabecea al frenar; las ruedas no */
      ctx.translate(F.medio, 1200); ctx.rotate(e.cabeceo); ctx.translate(-F.medio, -1200);
      ctx.drawImage(img.furgo, 0, 0, F.w, F.h);
    }
    if (e.puerta > 0 && img.interior) {
      ctx.drawImage(img.interior, P.x, P.y, P.w, P.h);
      const o = (1 - e.puerta) * .55;
      if (o > .01) { ctx.fillStyle = `rgba(0,0,0,${o})`; ctx.fillRect(P.x, P.y, P.w, P.h); }
    }
    if (!dentro && img.furgo) {
      if (e.oscuro > .01) { ctx.globalAlpha = e.oscuro; pintarSombra(e); ctx.globalAlpha = 1; }
      if (e.puerta > 0) {
        /* La puerta sale un poco hacia fuera y corre hacia atrás */
        const f = lim(e.puerta * 9), dx = -P.w * .955 * e.puerta;
        ctx.save(); ctx.translate(P.x + dx, P.y + P.h / 2); ctx.scale(1 + .012 * f, 1 + .01 * f); ctx.translate(0, -P.h / 2);
        const g = ctx.createLinearGradient(P.w, 0, P.w + 46, 0);
        g.addColorStop(0, `rgba(0,0,0,${.75 * f})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(P.w, 0, 46, P.h);
        ctx.drawImage(img.furgo, P.x * F.k, P.y * F.k, P.w * F.k, P.h * F.k, 0, 0, P.w, P.h);
        ctx.fillStyle = `rgba(2,2,2,${e.oscuro})`; ctx.fillRect(0, 0, P.w, P.h);
        ctx.restore();
      }
      ctx.restore();

      /* Llantas girando con la distancia recorrida */
      for (const [rx, ry] of F.ruedas) {
        const r = F.llanta;
        ctx.save(); ctx.beginPath(); ctx.arc(rx, ry, r, 0, 7); ctx.clip();
        ctx.translate(rx, ry); ctx.rotate(e.giro); 
        ctx.drawImage(img.furgo, (rx - r) * F.k, (ry - r) * F.k, 2 * r * F.k, 2 * r * F.k, -r, -r, 2 * r, 2 * r);
        ctx.fillStyle = `rgba(2,2,2,${e.oscuro})`; ctx.fillRect(-r, -r, 2 * r, 2 * r);
        ctx.restore();
      }
      faros(e);
    }
    ctx.restore();

    if (e.velo > 0) { ctx.fillStyle = `rgba(5,5,5,${e.velo})`; ctx.fillRect(0, 0, W, H); }
  }

  function pintarSombra(e) {
    if (e.puerta <= 0) { ctx.drawImage(sombra, 0, 0, F.w, F.h); return; }
    /* con la puerta abierta, el interior no se apaga */
    const P = F.puerta;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, F.w, F.h); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip('evenodd');
    ctx.drawImage(sombra, 0, 0, F.w, F.h); ctx.restore();
  }

  function faros(e) {
    ctx.globalCompositeOperation = 'lighter';
    const { faro: a, faro2: b } = F;
    if (e.f1 > 0) {
      ctx.globalAlpha = e.f1 * e.haz; ctx.drawImage(haz, a.x - 10, a.y - 525, 2500, 1120);
      const r = 330; ctx.globalAlpha = e.f1; ctx.drawImage(halo, a.x - r, a.y - r, 2 * r, 2 * r);
    }
    if (e.f2 > 0) { const r = 170; ctx.globalAlpha = e.f2 * .75; ctx.drawImage(halo, b.x - r, b.y - r, 2 * r, 2 * r); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  const parpadeo = (q, t0) => q < t0 ? 0 : q < t0 + .07 ? .8 : q < t0 + .13 ? .12 : lim(.45 + (q - t0 - .13) * 4);

  function estado() {
    /* 1. Apertura, por tiempo */
    const u = tramo(t, DE_LADO, 4), rec = 1 - (1 - u) ** 2.7;
    const x0 = W * -.06 - (vx + F.faro.x * esc);
    const x = x0 * (1 - rec);
    const frena = u > .12 && u < 1 ? Math.sin(Math.min(1, (u - .12) / .4) * Math.PI / 2) : 0;
    const vuelve = t > 4 ? Math.exp(-(t - 4) * 6) * Math.cos((t - 4) * 13) : 0;
    const e = {
      x, camino: -x0 * .5 * rec, giro: (x - x0) / (F.rueda * esc),
      cabeceo: (u >= 1 ? vuelve : frena) * .0125,
      f1: t < DE_LADO ? 0 : 1, f2: t < DE_LADO ? 0 : 1, haz: 1,
      carretera: .3 + .36 * suave(tramo(t, DE_LADO, 3.6)), oscuro: mezcla(.8, .16, suave(tramo(t, DE_LADO, 3.8))),
      puerta: 0, zoom: 0, velo: 0, alba: 0, farolas: []
    };
    e.faros = e.f1;

    /* 2. Se abre la puerta y la cámara entra, por scroll */
    const a = tops.a > 0 ? lim(y / tops.a) : 0;
    e.puerta = suave(tramo(a, .05, .46)); e.zoom = suave(tramo(a, .3, .97));
    e.haz *= 1 - .5 * e.puerta;
    /* 3. Dentro de cada parada la luz baja para poder leer */
    tops.p.forEach((p, i) => {
      if (y < p - H) return;
      const sale = tops.v[i][0];
      e.velo = (i === tops.p.length - 1 ? .66 : .9) * suave(tramo(y, p - H * .5, p + H * .1)) * (1 - suave(tramo(y, sale - H * .3, sale + H * .05)));
    });

    /* 4. Entre paradas la furgoneta avanza; una farola marca la llegada */
    const paso = W * 1.5 + 1500 * esc;
    let andado = 0; e.tramoActual = -1; e.s = 0;
    tops.v.forEach(([ini, largo], i) => {
      const s = lim((y - ini) / largo);
      if (y > ini - H) { e.tramoActual = i; e.s = s; }
      const m = i ? tramo(s, .02, .96) : tramo(s, .6, .98);
      andado += paso * suave(m);
      if (i === 0 && y > ini - H) {
        e.zoom = 1 - suave(tramo(s, .02, .46)); e.puerta = 1 - suave(tramo(s, .36, .58));
        e.haz = 1 - .5 * e.puerta;
      }
      if (m > 0 && m < 1) { e.cabeceo = -.006 * Math.sin(m * Math.PI * 2); e.x = Math.sin(m * Math.PI) * W * .03; }
      if (i < tops.v.length - 1) {
        const n = tramo(s, .86, .97);
        e.farolas.push({ d: paso * (i + 1), nivel: n < .25 ? n * 3 : n < .4 ? .15 : suave(n) });
      }
    });
    e.camino += andado; e.giro += (andado + (e.tramoActual >= 0 ? e.x : 0)) / (F.rueda * esc);
    for (const f of e.farolas) f.x = W * .5 - 1500 * esc + f.d - andado;

    /* 5. Cuando cierran la cuenta se apaga todo de golpe */
    e.apagado = y > tops.corte - H * .55 && y < tops.v[trasCorte][0] - H * .1;
    if (e.apagado) e.velo = 1;
    if (e.tramoActual === trasCorte) { const f = parpadeo(e.s * 6, .3); e.f1 = e.faros = f; e.f2 = parpadeo(e.s * 6, .46); e.velo = Math.max(e.velo, e.s < .01 ? 1 : 0); }

    /* 6. Final: empieza a clarear camino del taller y acaba de amanecer después */
    const u7 = tops.v.length - 1;
    if (e.tramoActual === u7 - 1) aclarar(e, .5 * suave(tramo(e.s, .25, 1)));
    if (e.tramoActual === u7) {
      aclarar(e, .5 + .5 * suave(tramo(y, tops.v[u7][0] - H * .2, tops.v[u7][0] + tops.v[u7][1])));
      if (y > tops.v[u7][0]) e.velo = .76 * suave(tramo(y, tops.futuro - H * .8, tops.futuro - H * .1)) + .16 * suave(tramo(y, tops.contacto - H * .7, tops.contacto));
      /* Sigue rodando mientras lees: la carretera no se acaba */
      const extra = Math.max(0, y - tops.v[u7][0] - tops.v[u7][1]) * .5;
      e.camino += extra; e.giro += extra / (F.rueda * esc);
    }
    e.a = a; e.xFaro = bxFaro(e);
    e.nombre = y <= tops.a && t >= DE_LADO ? suave(tramo(t, 3, 4.3)) : -1;
    return e;
  }
  function aclarar(e, n) {
    e.alba = n; e.carretera = mezcla(e.carretera, 1, n); e.oscuro *= 1 - n * .8;
    e.f1 *= 1 - n * .55; e.f2 *= 1 - n * .7; e.haz *= 1 - n * .85; e.faros *= 1 - n * .8;
  }
  const bxFaro = e => vx + e.x + F.faro.x * esc;

  function interfaz(e) {
    if (t < DURACION) {
      titular.classList.add('revelando');
      /* Las letras se encienden al paso del faro */
      titular.style.setProperty('--luz', mezcla(-60, 110, suave(tramo(t, 3.1, 4.5))) + '%');
    } else titular.classList.remove('revelando');
    const fuera = tramo(e.a, .12, .34);
    titular.style.opacity = 1 - fuera; titular.style.transform = `translate3d(0,${-fuera * 40}px,0)`;
    $('pista').style.opacity = t >= DURACION ? 1 - tramo(e.a, .01, .08) : '';
    viajes.forEach((v, i) => {
      const n = i < e.tramoActual ? 1 : i > e.tramoActual ? 0 : i ? suave(tramo(e.s, .04, .2)) : suave(tramo(e.s, .5, .66));
      poner(v.querySelector('.siguiente'), 'opacity', n);
    });
    /* Cada plano sabe cuánto ha entrado (--e) y por dónde va (--p) */
    planos.forEach((el, i) => {
      const [ini, alto] = tops.f[i];
      if (y < ini - V * 1.2 || y > ini + alto) return;
      poner(el, '--e', tramo(y, ini - V, ini).toFixed(3));
      poner(el, '--p', tramo(y, ini - V * .5, ini + alto - V * 1.25).toFixed(3));
    });
    raiz.classList.toggle('apagado', e.apagado);

    /* Línea de carretera: parada a parada */
    const k = e.tramoActual, n = tops.p.length;
    let pr = e.a, txt = e.a > .8 ? nombres[0] : '';
    if (k >= 0) {
      const llega = k + 1 < n ? tramo(y, tops.v[k][0], tops.p[k + 1]) : 0;
      pr = Math.min(n, k + 1 + llega);
      txt = k === n - 1 ? (y > tops.contacto - V * .5 ? 'Contacto' : y > tops.v[k][0] ? 'Lo que viene' : nombres[k])
        : llega >= .8 ? nombres[k + 1] : y > tops.v[k][0] ? 'Hacia la parada ' + (k + 2) : nombres[k];
      if (k + 1 < n && y >= tops.p[k + 1] - 2) txt = nombres[k + 1];
    }
    poner(luz, 'transform', `scaleX(${pr / n})`);
    if (lugar.textContent !== txt) lugar.textContent = txt;
  }

  /* Solo toca el estilo si ha cambiado */
  const puesto = new WeakMap();
  function poner(el, prop, val) {
    const m = puesto.get(el) || {}; val = String(val);
    if (m[prop] === val) return;
    m[prop] = val; puesto.set(el, m); el.style.setProperty(prop, val);
  }

  function pintar() {
    const e = estado();
    /* Si la escena no cambia (leyendo una parada), no se vuelve a dibujar */
    const huella = e.velo >= 1 ? 'negro' : JSON.stringify(e, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v === undefined ? 0 : k === 'a' || k === 's' ? 0 : v);
    if (huella !== ultimo || t < DURACION) { dibujar(e); ultimo = huella; }
    interfaz(e);
    if (window.luzFaros) luzFaros.pintar({ t, fijo: manual, corte: DE_LADO, W, H: V, x: e.xFaro, y: suelo + (F.faro.y - F.suelo) * esc, fuera: tramo(e.a, .02, .3), idle: manual ? t : performance.now() / 1000 });
  }

  function acabar() { apertura.classList.add('lista'); }

  function bucle(ahora) {
    pedido = 0;
    const tarda = ahora - reloj, dt = Math.min(.05, tarda / 1000 || 0); reloj = ahora;
    /* 33 ms es el modo de bajo consumo del iPhone, que va a 30 imágenes por segundo: ahí no hay que bajar nada */
    if (tarda > 45 && tarda < 250) lentos++; else if (lentos > 0) lentos -= .5;
    if (lentos > 9 && calidad > .6) { calidad *= .8; lentos = 0; medir(); }
    if (arrancado && t < DURACION) { t = Math.min(DURACION, t + dt * prisa); if (t >= DURACION) acabar(); }
    const d = yMeta - y;
    y = Math.abs(d) < .4 ? yMeta : y + d * (1 - Math.exp(-dt * 11));
    pintar();
    if (t < DURACION || y !== yMeta || (window.luzFaros && y < tops.a * .3)) pedir();
  }
  function pedir() { if (!pedido && !manual) { pedido = requestAnimationFrame(bucle); } }

  function alScroll() {
    yMeta = Math.max(0, scrollY);
    /* Quien baja antes de tiempo no espera: la apertura se acelera */
    if (yMeta > 12 && t < DURACION) prisa = 7;
    if (!pedido) reloj = performance.now();
    pedir();
  }

  function fija() {
    /* Sin animaciones: furgoneta parada, faros encendidos y puerta abierta */
    raiz.classList.add('quieto');
    t = DURACION; y = 0; medir();
    /* El amanecer del final, como una foto fija */
    const alba = estado();
    Object.assign(alba, { alba: 1, nombre: -1, carretera: 1, oscuro: .03, haz: .15, f1: .45, f2: .3, faros: .2, farolas: [] }); dibujar(alba);
    const caja = document.querySelector('#amanecer .toma');
    const foto = caja.querySelector('canvas') || caja.appendChild(document.createElement('canvas'));
    foto.width = lienzo.width; foto.height = lienzo.height; foto.setAttribute('aria-hidden', 'true');
    foto.getContext('2d').drawImage(lienzo, 0, 0);
    const e = estado(); e.puerta = 1; e.zoom = 0; e.farolas = []; dibujar(e);
    titular.classList.remove('revelando'); acabar();
    linea();
  }
  /* Sin animaciones, la línea solo dice dónde estás */
  function linea() {
    const pasa = id => $(id).getBoundingClientRect().top < innerHeight * .5;
    const n = nombres.filter((_, i) => pasa('parada-' + (i + 1))).length;
    lugar.textContent = pasa('contacto') ? 'Contacto' : pasa('amanecer') ? 'Lo que viene' : nombres[Math.max(0, n - 1)];
    luz.style.transform = `scaleX(${n / nombres.length})`;
  }

  async function empezar() {
    titular.classList.add('revelando');
    medir(); ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    const interior = cargar('interior', 'media/interior.webp');
    await Promise.all([cargar('furgo', 'media/furgoneta.webp'), cargar('carretera', innerWidth < 900 ? 'media/carretera-movil.webp' : 'media/carretera.webp'),
      Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 1200))])]);
    sprites(); medir(); raiz.classList.add('cargada');
    if (quieto.matches) { await interior; fija(); addEventListener('resize', fija); addEventListener('scroll', linea, { passive: true }); return; }
    interior.then(() => { ultimo = ''; pedir(); });
    yMeta = y = scrollY;
    if (y > 40) { t = DURACION; acabar(); }
    if (window.luzFaros) luzFaros.preparar(trazarNombre); else if (t < DE_LADO) t = DE_LADO;
    arrancado = true; reloj = performance.now();
    addEventListener('scroll', alScroll, { passive: true });
    addEventListener('resize', () => { medir(); if (window.luzFaros) luzFaros.preparar(trazarNombre); pedir(); });
    const remedir = () => { medir(); pedir(); };
    if (window.ResizeObserver) new ResizeObserver(remedir).observe(document.querySelector('main'));
    else { addEventListener('load', remedir); document.addEventListener('toggle', remedir, true); }
    $('saltar').addEventListener('click', () => { t = DURACION; acabar(); pedir(); });
    if (quieto.addEventListener) quieto.addEventListener('change', () => location.reload());
    pedir();
  }

  /* Para revisar un instante concreto desde la consola: viaje.ver(segundos, scroll) */
  window.viaje = { ver(s, sc = 0) { manual = true; t = s; y = yMeta = sc; if (s >= DURACION) acabar(); medir(); pintar(); }, get tops() { return tops; } };
  empezar();
})();
