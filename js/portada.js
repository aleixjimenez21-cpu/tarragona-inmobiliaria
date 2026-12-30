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
  ver.observe($('escala'));

  /* Servicios: al bajar se abre una tira y se cierran las otras; también al tocarlas */
  const serv = $('servicios'), fijos = serv.querySelector('.fijos'), tiras = todos('.tira'); let hs = 0, abierta = 0;
  const abrirTira = i => { if (i === abierta) return; abierta = i; tiras.forEach((t, k) => t.classList.toggle('abre', k === i)); };
  const tirar = () => { if (hs) abrirTira(Math.max(0, Math.min(2, Math.floor((-serv.getBoundingClientRect().top + hs * .08) / (hs * .55))))); };
  const medirTiras = () => { if (quieto) return; serv.classList.add('pasa'); const h = fijos.offsetHeight; if (h === hs) return; hs = h; serv.style.height = hs * 2.6 + 'px'; tirar(); };
  tiras.forEach((t, i) => t.addEventListener('click', e => { if (hs && i !== abierta && !e.target.closest('a')) scrollTo({ top: serv.getBoundingClientRect().top + scrollY + hs * (.55 * i + .2), behavior: 'smooth' }); }));
  medirTiras(); addEventListener('scroll', () => requestAnimationFrame(tirar), { passive: true }); addEventListener('resize', medirTiras);

  /* Proyectos: al bajar, cada uno entra de lado y tapa al anterior */
  const pista = $('pista'), ventana = pista.querySelector('.ventana'), mundos = todos('.mundo'), indice = $('indice');
  const PASO = 1.35, ENTRA = .5; /* pantallas de scroll por proyecto; parte del paso que dura la entrada */
  const suave = u => u * u * (3 - 2 * u), lim = u => Math.max(0, Math.min(1, u));
  let V = 0, aqui = -1, enLado = false;
  const guias = mundos.map((m, i) => {
    const a = document.createElement('a'), s = document.createElement('span');
    a.href = '#' + m.id; s.textContent = m.dataset.nombre; a.setAttribute('aria-label', m.dataset.nombre); if (i > 2) a.className = 'fin';
    a.append(s); a.addEventListener('click', e => { if (enLado) { e.preventDefault(); irA(i); } }); indice.append(a); return a;
  });
  /* Ver más: el problema, lo que hice, el resultado y lo que aprendí */
  const cerrarSaber = () => todos('.saber.si').forEach(s => { s.classList.remove('si'); s.parentNode.querySelector('.mas').setAttribute('aria-expanded', 'false'); pista.firstElementChild.classList.remove('leyendo'); });
  mundos.forEach(m => {
    const mas = m.querySelector('.mas'), s = m.querySelector('.saber');
    mas.addEventListener('click', () => { s.scrollTop = 0; s.classList.add('si'); pista.firstElementChild.classList.add('leyendo'); mas.setAttribute('aria-expanded', 'true'); s.querySelector('.menos').focus({ preventScroll: true }); });
    s.querySelector('.menos').addEventListener('click', () => { cerrarSaber(); mas.focus({ preventScroll: true }); });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') cerrarSaber(); });
  const irA = i => scrollTo({ top: pista.getBoundingClientRect().top + scrollY + i * PASO * V + (i ? 4 : 0), behavior: quieto ? 'auto' : 'smooth' });
  const activar = i => {
    if (i === aqui) return; aqui = i;
    cerrarSaber(); const sb = getComputedStyle(mundos[i]); barra.style.setProperty('--color-barra', sb.getPropertyValue('--barra').trim() || sb.color);
    guias.forEach((g, k) => { g.classList.toggle('aqui', k === i); if (k === i) g.setAttribute('aria-current', 'true'); else g.removeAttribute('aria-current'); });
    const s = getComputedStyle(mundos[i]); indice.style.setProperty('--color-guia', s.getPropertyValue('--guia').trim() || s.color);
    /* Solo se mueve el vídeo del proyecto que se ve */
    mundos.forEach((m, k) => { const v = m.querySelector('video[data-src]'); if (v && v.src) { if (k === i) tocar(v); else v.pause(); } });
  };
  const colocar = () => {
    if (!enLado) return;
    const caja = pista.getBoundingClientRect(); barra.classList.toggle('dentro-de', caja.top < 30 && caja.bottom > 40);
    const L = -pista.getBoundingClientRect().top / (V * PASO), es = mundos.map((m, i) => i ? suave(lim((L - i + ENTRA) / ENTRA)) : 1);
    mundos.forEach((m, i) => { m.style.setProperty('--e', es[i].toFixed(4)); m.style.setProperty('--s', (es[i + 1] || 0).toFixed(4)); m.classList.toggle('fuera', es[i] === 0); });
    let k = 0; es.forEach((e, i) => { if (e > .5) k = i; }); activar(k);
    if (!tocado) { const n = 100 - 76 * suave(lim((L - 2.62) / .62)); poner(n); barrido.value = n; }
  };
  const montar = () => {
    pista.classList.add('lado'); V = ventana.offsetHeight;
    enLado = !quieto;
    pista.classList.toggle('lado', enLado);
    pista.style.height = enLado ? V * (PASO * (mundos.length - 1) + 1.6) + 'px' : '';
    if (!enLado) { mundos.forEach(m => { m.style.removeProperty('--e'); m.style.removeProperty('--s'); }); if (!tocado) poner(50); }
    colocar();
  };
  const comp = $('compara'), barrido = comp.querySelector('input'); let tocado = false;
  const poner = n => comp.style.setProperty('--x', n + '%');
  barrido.addEventListener('input', () => { tocado = true; poner(barrido.value); });
  let ancho = innerWidth;
  addEventListener('scroll', () => { if (enLado) requestAnimationFrame(colocar); }, { passive: true });
  addEventListener('resize', () => { if (innerWidth !== ancho || ventana.offsetHeight !== V) { ancho = innerWidth; montar(); } });
  montar(); if (document.fonts) document.fonts.ready.then(montar);
  /* También se pasa con el dedo hacia el lado */
  let dedo = null;
  ventana.addEventListener('touchstart', e => { dedo = e.target === barrido ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  ventana.addEventListener('touchend', e => { if (!dedo || !enLado) return; const x = e.changedTouches[0].clientX - dedo[0], y = e.changedTouches[0].clientY - dedo[1]; dedo = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) irA(Math.max(0, Math.min(mundos.length - 1, aqui + (x < 0 ? 1 : -1)))); }, { passive: true });
  ventana.addEventListener('focusin', e => { const m = e.target.closest('.mundo'), i = mundos.indexOf(m); ventana.scrollLeft = 0; if (enLado && i >= 0 && i !== aqui) irA(i); });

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
