/* Lo que pasa al bajar: vídeos, cifras, comparador, reels y contacto. */
(() => {
  const $ = id => document.getElementById(id), todos = s => [].slice.call(document.querySelectorAll(s));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Movimiento con el scroll: cada bloque sabe por dónde va (--p) */
  const mueve = todos('[data-mueve]'), barra = $('barra'); let pedido = 0;
  const mover = () => {
    pedido = 0; const V = innerHeight;
    barra.classList.toggle('baja', scrollY > V * .8);
    if (quieto) return;
    mueve.forEach(e => { const r = e.getBoundingClientRect(); if (r.bottom > -V * .2 && r.top < V * 1.2) e.style.setProperty('--p', Math.max(0, Math.min(1, (V - r.top) / (V + r.height))).toFixed(4)); });
  };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); mover();

  /* El iPhone solo reproduce un vídeo si el servidor sabe enviarlo por trozos, y Cloudflare Workers no lo hace.
     Por eso se descarga entero (pesan menos de 1 MB) y se reproduce desde la memoria. */
  const bajados = {};
  const traer = u => bajados[u] || (bajados[u] = !window.fetch || /^(blob|file):/.test(new URL(u, location.href).protocol) ? Promise.resolve(u)
    : fetch(u).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => u));
  const tocar = v => { const e = v.play(); if (e) e.catch(() => {}); };
  const videos = new IntersectionObserver(es => es.forEach(o => {
    const v = o.target; v.visto = o.isIntersecting;
    if (!v.visto) { v.pause(); return; }
    traer(v.dataset.src).then(u => { if (!v.visto) return; if (!v.src) { v.addEventListener('playing', () => v.classList.add('va'), { once: true }); v.src = u; } tocar(v); });
  }), { threshold: .3 });
  if (!quieto) todos('video[data-src]').forEach(v => videos.observe(v));

  /* Cifras: cuentan desde cero la primera vez que se ven */
  const miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const contar = el => {
    const fin = +el.dataset.cuenta; let ini = 0;
    const paso = ahora => { ini = ini || ahora; const u = Math.min(1, (ahora - ini) / 1700); el.textContent = miles(Math.round(fin * (1 - Math.pow(1 - u, 4)))); if (u < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  if (!quieto) {
    const cifras = new IntersectionObserver(es => es.forEach(o => { if (o.isIntersecting) { cifras.unobserve(o.target); contar(o.target); } }), { threshold: .5 });
    todos('[data-cuenta]').forEach(el => { el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.textContent); el.textContent = '0'; cifras.observe(el); });
  }

  /* Se encienden al llegar a su altura */
  const ver = new IntersectionObserver(es => es.forEach(o => { if (o.isIntersecting) { o.target.classList.add('ve'); ver.unobserve(o.target); } }), { rootMargin: '0px 0px -28% 0px', threshold: .15 });
  todos('.servicio').forEach(e => ver.observe(e)); ver.observe($('escala'));

  /* Comparador: del plano al salón */
  const comp = $('compara'), barrido = comp.querySelector('input'); let tocado = quieto;
  const poner = n => comp.style.setProperty('--x', n + '%');
  barrido.addEventListener('input', () => { tocado = true; poner(barrido.value); });
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); let ini = 0;
    const paso = a => { if (tocado) return; ini = ini || a; const u = Math.min(1, (a - ini) / 2200), e = u * u * (3 - 2 * u), n = 92 - 58 * e; poner(n); barrido.value = n; if (u < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso); }, { threshold: .5 }).observe(comp);

  /* Reels */
  const REELS = {
    ventilar: { fotos: [1, 2, 3, 4, 5, 6].map(n => `media/ventilar-${n}.webp`), enlace: 'https://www.instagram.com/grupojariza/reel/DhNTwhNo5rw/' },
    secarla: { video: 'media/reel-secarla.mp4', enlace: 'https://www.instagram.com/grupojariza/reel/DhQo8opBJTI/' }
  };
  const visor = $('visor'), marco = visor.querySelector('.marco'); let pase = 0;
  if (!visor.showModal) { /* iPhone anterior a iOS 15.4: no conoce <dialog> */
    visor.showModal = () => { visor.setAttribute('open', ''); visor.style.cssText = 'position:fixed;top:0;left:0;z-index:99'; };
    visor.close = () => { visor.removeAttribute('open'); visor.dispatchEvent(new Event('close')); };
  }
  todos('[data-reel]').forEach(b => b.addEventListener('click', () => {
    const r = REELS[b.dataset.reel]; marco.textContent = ''; visor.querySelector('a').href = r.enlace;
    if (r.video) { const v = document.createElement('video'); v.controls = v.loop = v.playsInline = true; marco.append(v); visor.showModal(); traer(r.video).then(u => { if (v.isConnected) { v.src = u; tocar(v); } }); }
    else { const f = r.fotos.map((s, i) => { const g = new Image(); g.src = s; g.alt = i ? '' : 'Deja de ventilar así, fotogramas del reel'; if (!i) g.className = 'va'; marco.append(g); return g; }); let i = 0;
      visor.showModal(); if (!quieto) pase = setInterval(() => { f[i].className = ''; i = (i + 1) % f.length; f[i].className = 'va'; }, 1700); }
  }));
  visor.querySelector('.cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });
  visor.addEventListener('close', () => { clearInterval(pase); const v = marco.querySelector('video'); if (v) v.pause(); marco.textContent = ''; });

  /* Contacto: la respuesta se convierte en el mensaje */
  const que = $('que'), chips = todos('#chips button'); let interes = '';
  const enlaces = () => {
    const q = que.value.trim().replace(/[.\s]+$/, ''), t = 'Hola Aleix, ' + (q ? 'quiero que encuentren ' + q.charAt(0).toLowerCase() + q.slice(1) + '.' : 'he visto tu web y quiero hablar contigo.') + (interes ? ' Me interesa ' + interes + '.' : '');
    const m = encodeURIComponent(t.replace('interesa los', 'interesan los'));
    $('wa').href = 'https://wa.me/34633716169?text=' + m; $('correo').href = 'mailto:aleixjimenez21@gmail.com?subject=Hola%20Aleix&body=' + m;
    chips.forEach(b => b.classList.toggle('si', que.value.indexOf(b.textContent) === 0));
  };
  chips.forEach(b => b.addEventListener('click', () => { const v = chips.reduce((s, c) => s.indexOf(c.textContent) === 0 ? s.slice(c.textContent.length) : s, que.value); que.value = b.textContent + v; enlaces(); if (matchMedia('(hover:hover)').matches) que.focus(); }));
  que.addEventListener('input', enlaces); enlaces();
  todos('[data-interes]').forEach(a => a.addEventListener('click', () => { interes = a.dataset.interes; $('sobre').textContent = 'Añado al mensaje que te interesa ' + interes + '.'; $('sobre').textContent = $('sobre').textContent.replace('interesa los', 'interesan los'); enlaces(); }));
  $('escribe').addEventListener('submit', e => e.preventDefault());
})();
