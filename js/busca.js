/* Portada: un foco recorre a oscuras el muro de trabajos y va encontrando cosas. Sigue al dedo o al ratón. */
(() => {
  const raiz = document.documentElement, lienzo = document.getElementById('busca'), caja = document.getElementById('portada'), titular = caja.querySelector('h1');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
  uniform vec2 R,L; uniform float t,on,radio,escala,sube; uniform sampler2D T;
  float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
    float m=min(R.x,R.y);
    /* El muro está girado y se aleja hacia la derecha */
    vec2 q=(f-.5*R)/m; q/=1.-q.x*.16+q.y*.05;
    float c=cos(-.13),s=sin(-.13); q=mat2(c,s,-s,c)*q;
    vec2 u=q*escala+vec2(.5,.36+sube);
    float col=floor(u.x*6.); u.y+=(mod(col,2.)*2.-1.)*t*.0052;
    vec3 foto=texture2D(T,fract(u)).rgb;
    /* Luz: centro cálido, borde blando */
    vec2 d=(f-L*R)/(m*radio); d=vec2(d.x*.94+d.y*.1,d.y);
    float r=length(d), luz=smoothstep(1.,.12,r); luz=luz*luz*(1.12+.12*smoothstep(.7,0.,r));
    float corona=exp(-r*r*.55);
    vec3 calido=vec3(1.,.87,.66);
    vec3 k=foto*(.042+luz*mix(calido,vec3(1.04,1.,.94),smoothstep(.75,.1,r))*on*1.08+corona*.05*on*calido);
    /* Haz desde fuera de la pantalla */
    vec2 o=vec2(1.08,-.32)*R, e=L*R-o; float la=dot(f-o,e)/dot(e,e); vec2 cerca=o+e*la;
    float ancho=m*radio*(.1+.72*la), h=length(f-cerca)/ancho;
    float haz=exp(-h*h*1.5)*smoothstep(0.,.2,la)*smoothstep(1.12,.55,la);
    k+=calido*haz*.17*on+calido*corona*.022*on;
    k+=(azar(f+fract(t)*91.)-.5)*.022;
    gl_FragColor=vec4(k,1.);
  }`;
  const sinLuz = () => { raiz.classList.add('sinluz'); lienzo.style.display = 'none'; };
  if (!gl) { sinLuz(); return; }
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { sinLuz(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'L', 't', 'on', 'radio', 'escala', 'sube'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });

  let W = 0, H = 0, calidad = 1, lentos = 0, ancha = false, visible = true, pedido = 0, listo = false, ini = 0, antes = 0;
  let x = .1, y = .1, px = .5, py = .3, mandado = -9e9, tit = { l: 0, t: 0 };
  /* Paradas del foco, en partes de la pantalla */
  const ALTO = [[-.1, .1], [.78, .2], [.24, .34], [.7, .4], [.3, .17]], ANCHO = [[-.1, .2], [.36, .26], [.74, .3], [.54, .44], [.86, .22]];
  const suave = u => u * u * (3 - 2 * u), lim = u => Math.max(0, Math.min(1, u));

  function medir() {
    W = caja.clientWidth; H = caja.clientHeight; ancha = W > H;
    const d = Math.min(devicePixelRatio || 1, ancha ? 1.5 : 2) * calidad;
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); gl.viewport(0, 0, lienzo.width, lienzo.height);
    const a = caja.getBoundingClientRect(), b = titular.getBoundingClientRect(); tit = { l: b.left - a.left, t: b.top - a.top };
  }
  function sitio(s) {
    const P = ancha ? ANCHO : ALTO, dura = 2.5;
    /* Entrada: tres hallazgos rápidos; luego sigue buscando sin prisa */
    let i, u;
    if (s < 2.7) { i = Math.floor(s / .9); u = suave(lim((s / .9 - i) / .85)); }
    else { const k = (s - 2.7) / dura; i = 3 + Math.floor(k); u = suave(lim((k - Math.floor(k)) / .5)); }
    const n = P.length - 1, de = i === 0 ? P[0] : P[(i - 1) % n + 1], a = P[i % n + 1];
    return [de[0] + (a[0] - de[0]) * u, de[1] + (a[1] - de[1]) * u, Math.sin(u * Math.PI)];
  }
  function pintar(s) {
    const g = sitio(s), sigue = performance.now() - mandado < 2600;
    const mx = sigue ? px : g[0], my = sigue ? py : g[1], v = sigue ? .13 : s < 3 ? .3 : .07;
    x += (mx - x) * v; y += (my - y) * v;
    const on = s < .12 ? 0 : s < .2 ? .7 : s < .27 ? .12 : lim((s - .27) * 3);
    gl.uniform2f(U.R, lienzo.width, lienzo.height); gl.uniform2f(U.L, x, y); gl.uniform1f(U.t, s); gl.uniform1f(U.on, quieto ? 1 : on);
    gl.uniform1f(U.radio, (ancha ? .5 : .56) * (1 - .14 * (sigue ? 0 : g[2]))); gl.uniform1f(U.escala, ancha ? .72 : .52); gl.uniform1f(U.sube, Math.max(0, scrollY) / H * .16);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* El titular recibe la misma luz */
    titular.style.setProperty('--lx', (x * W - tit.l).toFixed(0) + 'px'); titular.style.setProperty('--ly', (y * H + H * .2 - tit.t).toFixed(0) + 'px');
  }
  function bucle(ahora) {
    pedido = 0; if (!ini) ini = ahora;
    const dt = ahora - antes; antes = ahora;
    if (dt > 45 && dt < 250) lentos++; else if (lentos > 0) lentos -= .5;
    if (lentos > 9 && calidad > .5) { calidad *= .75; lentos = 0; medir(); }
    pintar((ahora - ini) / 1000);
    if (visible && !document.hidden) pedir();
  }
  const pedir = () => { if (!pedido && listo && !quieto) pedido = requestAnimationFrame(bucle); };

  const foto = new Image();
  foto.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]));
    listo = true; medir();
    if (quieto) { x = ancha ? .72 : .6; y = .28; pintar(6); } else pedir();
  };
  const chica = innerWidth < 900;
  foto.onerror = () => { foto.onerror = sinLuz; foto.src = 'media/compat/muro.jpg'; };
  foto.src = chica ? 'media/muro-movil.webp' : 'media/muro.webp';

  const mira = e => { const a = caja.getBoundingClientRect(); px = (e.clientX - a.left) / W; py = Math.min(ancha ? .8 : .6, (e.clientY - a.top) / H); if (ini && performance.now() - ini > 1500) mandado = performance.now(); };
  caja.addEventListener('pointermove', mira, { passive: true }); caja.addEventListener('pointerdown', mira, { passive: true });
  addEventListener('resize', () => { if (listo) { medir(); if (quieto) pintar(6); } });
  if (document.fonts) document.fonts.ready.then(() => { if (listo) medir(); });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) { antes = performance.now(); pedir(); } }).observe(caja);
  document.addEventListener('visibilitychange', () => { antes = performance.now(); pedir(); });
  lienzo.addEventListener('webglcontextlost', () => { visible = false; listo = false; sinLuz(); });
  /* Para revisar un instante desde la consola: busca.ver(segundos) */
  window.busca = { ver(s) { listo = false; cancelAnimationFrame(pedido); x = sitio(s)[0]; y = sitio(s)[1]; medir(); pintar(s); } };
})();
