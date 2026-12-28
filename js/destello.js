/* La luz de la apertura, en WebGL: primero los faros vienen de frente; después su luz atraviesa las letras.
   Si el navegador no tiene WebGL, la apertura empieza con la furgoneta ya de lado. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = document.getElementById('destello');
  const gl = lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const FRENTE = `
precision highp float;
uniform vec2 R; uniform float t, corte;
float az(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
float niebla(vec2 p){ return ru(p) * .55 + ru(p * 2.1 + 7.) * .3 + ru(p * 4.3 + 3.) * .15; }
void main(){
  vec2 p = (gl_FragCoord.xy - .5 * R) / min(R.x, R.y * .62);
  float u = clamp((t - .35) / (corte - .35), 0., 1.);
  float on = t < .35 ? 0. : t < .42 ? .8 : t < .5 ? .1 : 1.;
  float D = .62 + 26. * pow(1. - u, 2.1);               /* distancia de la furgoneta */
  float tiembla = (ru(vec2(t * 34., 2.)) - .5) * .03 * u * u;
  p.y += tiembla; p.x += tiembla * .6;
  float hy = -.02;                                      /* horizonte */
  vec3 cal = vec3(1., .82, .58), col = vec3(0.);
  float ab = 1.3 / D;                                   /* escala aparente */
  float centro = .12 * (1. - u);
  vec2 c0 = vec2(centro, hy - .16 * ab);
  float fuerza = on * (.35 + .9 * u);

  /* niebla que se enciende alrededor */
  float n = niebla(p * 2.6 + vec2(t * .25, -t * .5));
  float lejos = length((p - c0) * vec2(.8, 1.1));
  col += cal * fuerza * (.3 + .9 * n) * .2 / (.12 + lejos * lejos * (7. - 4.2 * u));

  /* asfalto en perspectiva */
  if (p.y < hy) {
    float z = .34 / (hy - p.y + .002), x = (p.x - centro * .6) * z;
    float viaja = z + t * 9.;
    float grano = .3 + .5 * ru(vec2(x * 90., viaja * 60.)) + .3 * ru(vec2(x * 34., viaja * 14.)) - .25 * ru(vec2(x * 3., viaja * 1.2));
    float llega = smoothstep(D * 1.25 + .2, D * .35, z) * exp(-abs(x) * .55) / (.5 + D * .16);
    col *= .35;
    col += cal * fuerza * grano * llega * .5;
    float raya = smoothstep(.07, .045, abs(x + 1.05)) * step(.45, fract(viaja * .32));
    float borde = smoothstep(.05, .03, abs(x - 1.75));
    col += vec3(1., .93, .8) * (raya + borde * .6) * fuerza * (.05 + llega) * exp(-z * .1) * .8;
  }

  /* silueta de la furgoneta, recortada contra su propia luz */
  vec2 q = (p - vec2(centro, hy + .17 * ab)) / ab;
  float sube = smoothstep(-.02, .42, q.y), ancho = .475 - .085 * sube * sube;
  vec2 b = abs(vec2(q.x * .475 / ancho, q.y)) - vec2(.475, .43) + .1;
  float cuerpo = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .1;
  /* espejos y baca */
  vec2 e = abs(vec2(abs(q.x) - .54, q.y - .1)) - vec2(.035, .075);
  float espejo = length(max(e, 0.)) - .015;
  float baca = max(abs(q.x) - .33, abs(q.y - .5) - .012);
  baca = min(baca, max(abs(abs(q.x) - .27) - .01, abs(q.y - .46) - .04));
  float caja = smoothstep(.012, -.008, min(min(cuerpo, espejo), baca));
  col *= 1. - .95 * caja * on;
  vec2 v = abs(vec2(q.x, q.y - .19)) - vec2(ancho - .1, .11) + .04;
  float cristal = smoothstep(.012, -.008, length(max(v, 0.)) - .04) * step(cuerpo, 0.);
  col += cal * cristal * fuerza * (.02 + .07 * smoothstep(.02, .3, q.y - .05 + q.x * .35));
  col += cal * smoothstep(.014, 0., abs(cuerpo)) * smoothstep(-.1, .4, q.y) * .16 * fuerza;
  float rejilla = step(abs(q.x), .2) * step(abs(q.y + .19), .05) * step(.5, fract(q.y * 46.));
  col += cal * rejilla * .05 * fuerza;

  /* los dos faros */
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1.;
    float vivo = i == 0 ? on : (t < .48 ? 0. : on);
    vec2 c = vec2(centro + s * .35 * ab, hy - .11 * ab), d = p - c;
    float r = .05 * ab + .004, l = length(d);
    float a = atan(d.y, d.x);
    float puas = .72 + .28 * ru(vec2(a * 9. + s * 3., 1.)) + .22 * pow(abs(cos(a * 3. + .5)), 24.);
    col += vec3(1., .96, .88) * vivo * smoothstep(r, r * .35, l) * 2.2;
    col += cal * vivo * pow(r / (l + r * .3), 1.55) * puas * (.55 + .6 * u);
    /* destello horizontal de objetivo de cine */
    col += vec3(1., .86, .66) * vivo * exp(-abs(d.y) / (.004 + .01 * ab)) * exp(-abs(d.x) * (3.2 - 2.4 * u)) * (.22 + .5 * u);
    /* reflejo en el asfalto */
    if (p.y < c.y) col += cal * vivo * exp(-pow(d.x / (r * 1.5 + .004), 2.)) * exp(d.y * (2.6 - u)) * (.35 + .65 * ru(vec2(p.x * 30., p.y * 70. + t * 40.))) * .42;
  }
  /* te deslumbra */
  float golpe = pow(clamp((t - corte + .24) / .24, 0., 1.), 2.2);
  col += vec3(1., .84, .62) * golpe * (1.2 + 5. * exp(-length((p - c0) * vec2(.55, 1.)) * 1.5));
  col = 1. - exp(-col * 1.25);
  col += (az(gl_FragCoord.xy + t) - .5) * .02;
  gl_FragColor = vec4(col, 1.);
}`;

  const RAYOS = `
precision highp float;
uniform vec2 R, L; uniform float t, corte, fuera, idle; uniform sampler2D letras;
float az(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / R, asp = vec2(R.x / R.y, 1.);
  vec2 d = (L - uv); float salto = az(gl_FragCoord.xy) ;
  float suma = 0., peso = 1.;
  /* camina hacia el faro y va sumando las letras que encuentra */
  for (int i = 0; i < 44; i++) {
    vec2 q = uv + d * (float(i) + salto) / 44. * .62;
    float m = texture2D(letras, vec2(q.x, 1. - q.y)).a;
    float cerca = exp(-length((q - L) * asp) * 1.15);
    suma += m * peso * cerca; peso *= .945;
  }
  float ang = atan(d.y * asp.y, d.x * asp.x);
  float hebras = .72 + .5 * ru(vec2(ang * 34., idle * .35)) * ru(vec2(ang * 13. + 4., -idle * .22)) ;
  float vida = smoothstep(corte, corte + .5, t);
  float calma = mix(2.6, 1., smoothstep(3.2, 4.7, t));
  vec3 col = vec3(1., .8, .52) * suma * .056 * hebras * vida * calma * (1. - .8 * texture2D(letras, vec2(uv.x, 1. - uv.y)).a);
  /* polvo en suspensión, solo donde hay luz */
  vec2 g = uv * asp * 26. + vec2(idle * .22, -idle * .13); vec2 gi = floor(g); float h = az(gi);
  float mota = smoothstep(.09, .0, length(fract(g) - .5 - .3 * (vec2(h, az(gi + 5.)) - .5))) * step(.86, h);
  col += vec3(1., .86, .64) * mota * exp(-length((uv - L) * asp) * 2.4) * (.35 + .5 * sin(idle * 1.3 + h * 40.)) * vida;
  /* resto del fogonazo */
  float f = exp(-(t - corte) * 6.4);
  col += vec3(1., .8, .55) * f * (1.1 + 4. * exp(-length((uv - L) * asp) * 2.2));
  col *= 1. - fuera;
  gl_FragColor = vec4(1. - exp(-col), 0.);
}`;

  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  function programa(f) {
    const pr = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    const u = {}; for (const n of ['R', 'L', 't', 'corte', 'fuera', 'idle', 'letras']) u[n] = gl.getUniformLocation(pr, n);
    return { pr, u };
  }
  const frente = programa(FRENTE), rayos = programa(RAYOS);
  if (!frente || !rayos) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let listo = false, visible = true, tx = 0, ty = 0, mx = 0, my = 0;
  /* En móviles lentos baja la resolución de la luz para no perder fluidez */
  let escala = 1, lentos = 0, antes = 0, texto;
  /* La luz sigue un poco al dedo o al ratón */
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });

  window.luzFaros = {
    /* Copia la forma del nombre a una textura: la luz pasará entre sus letras */
    preparar(trazar) {
      texto = trazar;
      const w = lienzo.clientWidth, h = lienzo.clientHeight, k = Math.min(1, 720 / Math.max(w, h) * 1.2) * escala;
      lienzo.width = Math.round(w * k); lienzo.height = Math.round(h * k); gl.viewport(0, 0, lienzo.width, lienzo.height);
      const m = document.createElement('canvas'); m.width = lienzo.width; m.height = lienzo.height;
      trazar(m.getContext('2d'), k);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); listo = true;
    },
    pintar(e) {
      const ver = listo && e.fuera < 1;
      if (ver !== visible) { visible = ver; lienzo.style.visibility = ver ? '' : 'hidden'; }
      if (!ver) return;
      const ya = performance.now(), dt = ya - antes; antes = ya;
      if (!e.fijo && dt > 26 && dt < 200) lentos++; else if (lentos > 0) lentos -= .5;
      if (lentos > 10 && escala > .3) { escala *= .62; lentos = 0; this.preparar(texto); }
      mx += (tx - mx) * .06; my += (ty - my) * .06;
      const { pr, u } = e.t < e.corte ? frente : rayos;
      gl.useProgram(pr); gl.uniform2f(u.R, lienzo.width, lienzo.height); gl.uniform1f(u.t, e.t); gl.uniform1f(u.corte, e.corte);
      if (u.L) {
        const quieta = Math.max(0, Math.min(1, (e.t - 4) / .7));
        gl.uniform2f(u.L, e.x / e.W + quieta * (mx * .5 + Math.sin(e.idle * .5) * .035), 1 - e.y / lienzo.clientHeight - quieta * (my * .22 + Math.sin(e.idle * .37) * .012));
        gl.uniform1f(u.fuera, e.fuera); gl.uniform1f(u.idle, e.idle % 1000);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  lienzo.addEventListener('webglcontextlost', () => { lienzo.style.visibility = 'hidden'; delete window.luzFaros; });
})();
