/* Lo que pasa dentro de las paradas: reels, comparadores, luces y contacto. */
(() => {
  const $ = id => document.getElementById(id);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Reels: cambia aquí los números cuando los tengas ---- */
  const REELS = {
    ava: {
      titulo: 'Ava Carter', fotos: ['ava-1', 'ava-2'],
      datos: { Visitas: 'De 15,9 mil a 171 mil por reel (25 de diciembre de 2026)' },
      nota: 'Son fotogramas.'
    },
    ventilar: {
      titulo: 'Deja de ventilar así', fotos: [1, 2, 3, 4, 5, 6].map(n => 'ventilar-' + n),
      datos: { Visitas: '199 mil (30 de diciembre de 2026)', 'Me gusta': '439 (26 de diciembre)', Comentarios: '28 (26 de diciembre)' },
      porque: 'Señala un error que mucha gente comete en casa, da la solución en 15 segundos y acaba con una pregunta.',
      nota: 'Son fotogramas.', enlace: 'https://www.instagram.com/grupojariza/reel/DhNTwhNo5rw/'
    },
    secarla: {
      titulo: 'Deja de secarla así', video: 'reel-secarla',
      datos: { Visitas: '5.411 (30 de diciembre de 2026)', 'Me gusta': '17 (26 de diciembre)', Comentarios: '0 (26 de diciembre)' },
      porque: 'Mismo formato que el anterior y muchas menos visitas. Nadie sabe de antemano cuál va a subir.',
      enlace: 'https://www.instagram.com/grupojariza/reel/DhQo8opBJTI/'
    }
  };

  const visor = $('visor'), marco = visor.querySelector('.marco'), ficha = visor.querySelector('.ficha');
  /* iPhone con Safari anterior a 15.4: no conoce <dialog> */
  if (!visor.showModal) {
    visor.showModal = () => { visor.setAttribute('open', ''); Object.assign(visor.style, { position: 'fixed', inset: '0', zIndex: 99 }); };
    visor.close = () => { visor.removeAttribute('open'); visor.dispatchEvent(new Event('close')); };
  }
  let pase = 0;

  /* El iPhone solo reproduce un vídeo si el servidor sabe enviarlo por trozos, y Cloudflare Workers no lo hace.
     Por eso se descarga entero (pesan menos de 1 MB) y se reproduce desde la memoria. */
  const bajados = {};
  const traer = u => bajados[u] || (bajados[u] = !window.fetch || /^(blob|file):/.test(new URL(u, location.href).protocol) ? Promise.resolve(u)
    : fetch(u).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => u));

  const pasar = (imgs, ms) => { let i = 0; return setInterval(() => { imgs[i].classList.remove('va'); i = (i + 1) % imgs.length; imgs[i].classList.add('va'); }, ms); };

  function abrir(k) {
    const r = REELS[k]; marco.textContent = '';
    if (r.video) {
      const v = document.createElement('video');
      Object.assign(v, { poster: `media/${r.video}.webp`, controls: true, playsInline: true, loop: true });
      marco.append(v); visor.showModal();
      traer(`media/${r.video}.mp4`).then(u => { if (!v.isConnected) return; v.src = u; const e = v.play(); if (e) e.catch(() => {}); });
    } else {
      const imgs = r.fotos.map((f, i) => { const g = new Image(); g.src = `media/${f}.webp`; g.alt = i ? '' : r.titulo; if (!i) g.className = 'va'; marco.append(g); return g; });
      visor.showModal(); if (!quieto) pase = pasar(imgs, 1700);
    }
    ficha.querySelector('h3').textContent = r.titulo;
    const dl = ficha.querySelector('dl'); dl.textContent = '';
    for (const [n, v] of Object.entries(r.datos)) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = n; b.textContent = v; dl.append(a, b); }
    ficha.querySelector('.porque').textContent = r.porque || '';
    const fu = ficha.querySelector('.fuera'); fu.textContent = r.nota || '';
    if (r.enlace) { const a = document.createElement('a'); Object.assign(a, { href: r.enlace, target: '_blank', rel: 'noopener', textContent: 'Ver el reel en Instagram' }); if (r.nota) fu.append(' '); fu.append(a); }
    visor.scrollTop = 0;
  }
  document.querySelectorAll('[data-reel]').forEach(b => b.addEventListener('click', () => abrir(b.dataset.reel)));
  visor.querySelector('.cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', ev => { if (ev.target === visor) visor.close(); });
  visor.addEventListener('close', () => { clearInterval(pase); const v = marco.querySelector('video'); if (v) v.pause(); marco.textContent = ''; });

  /* Los vídeos se descargan y arrancan, sin sonido, solo al entrar en pantalla */
  const videos = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: si }) => {
    v.visto = si;
    if (!si) { v.pause(); return; }
    traer(v.dataset.src).then(u => {
      if (!v.visto) return;
      if (!v.src) { v.addEventListener('playing', () => v.classList.add('va'), { once: true }); v.src = u; }
      const e = v.play(); if (e) e.catch(() => {});
    });
  }), { threshold: .35 });
  if (!quieto) document.querySelectorAll('video[data-src]').forEach(v => videos.observe(v));

  /* ---- Cifras: cuentan desde cero la primera vez que se ven ---- */
  const miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  function contar(el) {
    const fin = +el.dataset.cuenta, tras = el.dataset.tras || '', ms = 1700; let ini = 0;
    const paso = ahora => {
      ini = ini || ahora; const u = Math.min(1, (ahora - ini) / ms);
      el.textContent = miles(Math.round(fin * (1 - (1 - u) ** 4))) + tras;
      if (u < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  if (!quieto) {
    const cifras = new IntersectionObserver(es => es.forEach(({ target: el, isIntersecting: si }) => { if (si) { cifras.unobserve(el); contar(el); } }), { rootMargin: '0px 0px -12% 0px', threshold: .5 });
    document.querySelectorAll('[data-cuenta]').forEach(el => { el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.textContent); el.textContent = '0' + (el.dataset.tras || ''); cifras.observe(el); });
  }

  /* ---- 160 luces: el Camp de noche, visto desde la carretera ---- */
  let sem = 7; const azar = () => (sem = sem * 16807 % 2147483647) / 2147483647;
  const svg = $('luces');
  for (let i = 0; i < 160; i++) {
    const f = azar() ** 1.5, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (200 + (azar() - .5) * (380 - f * 20)).toFixed(1));
    c.setAttribute('cy', (60 + f * 620 + Math.sin(i) * 12).toFixed(1));
    c.setAttribute('r', (.8 + f * 1.9).toFixed(2));
    c.style.setProperty('--o', (.55 + azar() * .45).toFixed(2));
    if (!quieto) c.style.transitionDelay = (azar() * 1.4).toFixed(2) + 's';
    svg.append(c);
  }
  const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ve'); ver.unobserve(e.target); } }), { threshold: .3 });
  ver.observe(document.querySelector('.lucesp .fondo')); ver.observe($('barras'));

  /* ---- Contacto ---- */
  const TEL = '34633716169', MAIL = 'aleixjimenez21@gmail.com';
  const QUIEN = [
    ['Promotora', 'Hola Aleix, soy de una promotora. Tenemos una promoción en [zona] y quiero ver cómo quedaría con un showroom 3D.'],
    ['Inmobiliaria', 'Hola Aleix, tengo una inmobiliaria en [zona]. Quiero captar más propietarios y ordenar los contactos.'],
    ['Cliente', 'Hola Aleix, quiero presupuesto para [ventanas, cerramiento o terraza] en [población].'],
    ['Fabricante', 'Hola Aleix, fabrico [producto] y me gustaría trabajar con MG Reus o MG Outdoor.'],
    ['Otro', 'Hola Aleix, he visto tu historia y quiero proponerte ']
  ];
  const caja = $('quien'), men = $('mensaje'); let previo = QUIEN[0][1];
  const enlaces = () => {
    const t = encodeURIComponent(men.value);
    $('wa').href = `https://wa.me/${TEL}?text=${t}`;
    $('correo').href = `mailto:${MAIL}?subject=${encodeURIComponent('Hola Aleix')}&body=${t}`;
  };
  QUIEN.forEach(([n, m], i) => {
    const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span');
    Object.assign(r, { type: 'radio', name: 'quien', value: n, checked: !i, id: 'quien-' + n.toLowerCase() }); s.textContent = n;
    /* Cambia el mensaje solo si no lo han editado */
    r.addEventListener('change', () => { if (men.value === previo || !men.value.trim()) men.value = m; previo = m; enlaces(); });
    l.append(r, s); caja.append(l);
  });
  men.value = previo; men.addEventListener('input', enlaces); enlaces();
  $('escribe').addEventListener('submit', e => e.preventDefault());
  /* Si queda algo entre corchetes, lo señala una vez antes de abrir WhatsApp o el correo */
  let avisado = '';
  const revisar = e => {
    const h = men.value.match(/\[[^\]]*\]/);
    if (!h || avisado === men.value) return;
    e.preventDefault(); avisado = men.value;
    $('aviso').textContent = `Cambia ${h[0]} por tus datos y vuelve a enviar.`;
    men.focus(); men.setSelectionRange(h.index, h.index + h[0].length);
  };
  $('wa').addEventListener('click', revisar); $('correo').addEventListener('click', revisar);
  men.addEventListener('input', () => { $('aviso').textContent = ''; });
})();
