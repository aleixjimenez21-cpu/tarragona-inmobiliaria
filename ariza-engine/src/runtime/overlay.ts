import * as THREE from 'three';
import type { Director, Timeline, Ev, Line } from './director';
import { W, H } from './stage';
import { clamp, ease, EASE, lerp, noise1 } from './anim/ease';
import { CHAR_COLORS } from './anim/library';

// ─────────────────────────────────────────────────────────────────────────────
// Compositor 2D: grading, grano, viñeta, subtítulos sincronizados, rótulos
// de marca y efectos de montaje. Zonas seguras pensadas para TikTok/Reels.
// ─────────────────────────────────────────────────────────────────────────────

export const SAFE = { top: 230, bottom: 1520, right: 930, left: 60 };
const FONT_HEAD = '"Archivo Black"';
const FONT_TALL = '"Anton"';
const FONT_BODY = '"Bricolage Grotesque"';

export async function loadFonts() {
  const fonts = [
    new FontFace('Archivo Black', 'url(/assets/fonts/ArchivoBlack-Regular.ttf)'),
    new FontFace('Anton', 'url(/assets/fonts/Anton-Regular.ttf)'),
    new FontFace('Bricolage Grotesque', 'url(/assets/fonts/BricolageGrotesque.ttf)', { weight: '200 800' }),
  ];
  for (const f of fonts) {
    await f.load();
    (document as any).fonts.add(f);
  }
}

export class Overlay {
  canvas = document.createElement('canvas');
  ctx: CanvasRenderingContext2D;
  grain: HTMLCanvasElement[] = [];
  vignette: HTMLCanvasElement;
  tl!: Timeline;
  dir!: Director;

  constructor() {
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d')!;
    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas');
      c.width = 270;
      c.height = 480;
      const g = c.getContext('2d')!;
      const img = g.createImageData(270, 480);
      for (let p = 0; p < img.data.length; p += 4) {
        const v = 128 + (Math.random() - 0.5) * 255;
        img.data[p] = img.data[p + 1] = img.data[p + 2] = v;
        img.data[p + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      this.grain.push(c);
    }
    this.vignette = document.createElement('canvas');
    this.vignette.width = W;
    this.vignette.height = H;
    const vg = this.vignette.getContext('2d')!;
    const grd = vg.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H / 2, H * 0.75);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(10,5,0,0.55)');
    vg.fillStyle = grd;
    vg.fillRect(0, 0, W, H);
  }

  load(tl: Timeline, dir: Director) {
    this.tl = tl;
    this.dir = dir;
  }

  active(type: string, t: number) {
    return (this.dir.byType[type] || []).filter((e) => t >= e.t && t < e.t + (e.dur ?? 1e9));
  }

  compose(gl: HTMLCanvasElement, t: number, info: { whip: number }, frame: number, opts: { thumbnail?: boolean } = {}) {
    const g = this.ctx;
    g.save();
    g.clearRect(0, 0, W, H);
    // ── punch zoom / grading
    let zoom = 1;
    for (const e of this.active('fx', t)) if (e.fx === 'punch') zoom = Math.max(zoom, 1 + (e.amount ?? 0.08) * (1 - EASE.out(clamp((t - e.t) / (e.dur || 0.35)))));
    const frozen = this.dir.isFrozen(t);
    let filter = 'contrast(1.07) saturate(1.12)';
    for (const e of this.active('fx', t)) {
      if (e.fx === 'desat') filter = 'contrast(1.05) saturate(0.25)';
      if (e.fx === 'cold') filter = 'contrast(1.1) saturate(0.9) hue-rotate(-8deg) brightness(1.02)';
      if (e.fx === 'hot') filter = 'contrast(1.1) saturate(1.35) sepia(0.15)';
      if (e.fx === 'noir') filter = 'contrast(1.35) grayscale(1)';
    }
    if (frozen) filter = 'contrast(1.12) saturate(0.35) brightness(0.95)';
    g.filter = filter;
    g.translate(W / 2, H / 2);
    g.scale(zoom, zoom);
    g.translate(-W / 2, -H / 2);
    g.drawImage(gl, 0, 0, W, H);
    // whip blur horizontal
    if (info.whip > 0.02) {
      g.globalAlpha = 0.18;
      for (let i = 1; i <= 6; i++) {
        const dx = i * 40 * info.whip;
        g.drawImage(gl, dx, 0, W, H);
        g.drawImage(gl, -dx, 0, W, H);
      }
      g.globalAlpha = 1;
    }
    g.restore();
    g.filter = 'none';

    // tintes
    for (const e of this.active('fx', t)) {
      if (e.fx === 'tint') {
        const k = clamp((t - e.t) / 0.3) * (e.amount ?? 0.25);
        g.globalCompositeOperation = 'soft-light';
        g.globalAlpha = k;
        g.fillStyle = e.color || '#5fb8ff';
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
    }
    // líneas de impacto (manga) para golpes cómicos
    for (const e of this.active('fx', t)) if (e.fx === 'impact') this.speedLines(t - e.t, e.dur || 0.4, e.color || '#ffffff');

    // viñeta + grano
    g.drawImage(this.vignette, 0, 0);
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.09;
    g.drawImage(this.grain[frame % 4], 0, 0, W, H);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    // bandas de cine
    for (const e of this.active('fx', t)) {
      if (e.fx === 'letterbox') {
        const inK = EASE.out(clamp((t - e.t) / 0.4));
        const outK = e.dur ? EASE.in(clamp((t - (e.t + e.dur - 0.3)) / 0.3)) : 0;
        const bh = 210 * inK * (1 - outK);
        g.fillStyle = '#000';
        g.fillRect(0, 0, W, bh);
        g.fillRect(0, H - bh, W, bh);
      }
    }

    // ── rótulos
    for (const e of this.active('text', t)) this.drawText(e, t);
    if (!this.tl.meta?.noSubs) this.subtitles(t);
    if (!opts.thumbnail) this.brandBug(t);
    // badge de serie
    if (this.tl.meta?.badge && !opts.thumbnail) this.badge(this.tl.meta.badge, t);

    // flashes y fundidos
    for (const e of this.active('fx', t)) {
      if (e.fx === 'flash') {
        g.globalAlpha = 1 - clamp((t - e.t) / (e.dur || 0.2));
        g.fillStyle = e.color || '#fff';
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
      }
      if (e.fx === 'black') {
        const d = e.dur || 0.5;
        const k = Math.min(clamp((t - e.t) / (e.fade ?? 0.15)), clamp((e.t + d - t) / (e.fade ?? 0.15)));
        g.globalAlpha = k;
        g.fillStyle = '#000';
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
      }
    }
    return this.canvas;
  }

  // ── Subtítulos: bloques cortos, palabra activa en el color del personaje.
  subtitles(t: number) {
    const lines = this.tl.lines.filter((l) => l.sub !== false && t >= l.t - 0.02 && t < l.t + l.dur + 0.15);
    if (this.tl.meta?.subMode === 'word') {
      for (const ln of lines.slice(-1)) {
        const ws = ln.words;
        let cur = -1;
        for (let i = 0; i < ws.length; i++) if (t >= ws[i].t0 - 0.03) cur = i;
        if (cur < 0 || t > ws[ws.length - 1].t1 + 0.15) continue;
        const w = ws[cur];
        if (cur < ws.length - 1 ? false : t > w.t1 + 0.15) continue;
        const word = w.w.toLowerCase().replace(/^[¿¡"«(]+|[,;:"».!?…)]+$/g, '');
        const g = this.ctx;
        const size = this.tl.meta?.subSize ?? 104;
        g.font = `${size}px ${FONT_HEAD}`;
        g.textBaseline = 'middle';
        g.textAlign = 'center';
        g.lineJoin = 'round';
        const pop = EASE.backOut(clamp((t - w.t0 + 0.03) / 0.12));
        const mw = g.measureText(word).width;
        const fit = Math.min(1, 940 / Math.max(1, mw));
        g.save();
        g.translate(W / 2, this.tl.meta?.subY ?? 1100);
        g.scale(fit * (0.75 + 0.25 * pop), fit * (0.75 + 0.25 * pop));
        g.lineWidth = size * 0.24;
        g.strokeStyle = '#111';
        g.strokeText(word, 0, 0);
        g.fillStyle = '#ffffff';
        g.fillText(word, 0, 0);
        g.restore();
      }
      return;
    }
    for (const ln of lines.slice(-1)) {
      const chunks = chunkWords(ln.words, 16);
      const ch = chunks.find((c) => t >= c[0].t0 - 0.05 && t < c[c.length - 1].t1 + 0.12) || (t >= ln.t + ln.dur ? chunks[chunks.length - 1] : null);
      if (!ch) continue;
      const g = this.ctx;
      const color = CHAR_COLORS[ln.who.split('#')[0]] || '#FFD23F';
      const size = ln.who === 'narrador' ? 74 : 84;
      g.font = `${size}px ${ln.who === 'narrador' ? FONT_TALL : FONT_HEAD}`;
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      const words = ch.map((w) => w.w.toUpperCase());
      const space = size * 0.28;
      // reparto en hasta 2 renglones
      const widths = words.map((w) => g.measureText(w).width);
      const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
      const maxW = 860;
      let rows: number[][] = [[...words.keys()]];
      if (total > maxW) {
        let acc = 0, split = 0;
        for (let i = 0; i < words.length; i++) {
          acc += widths[i] + space;
          if (acc > total / 2) { split = i + (acc - total / 2 > widths[i] / 2 ? 0 : 1); break; }
        }
        split = Math.max(1, Math.min(words.length - 1, split));
        rows = [[...words.keys()].slice(0, split), [...words.keys()].slice(split)];
      }
      const baseY = this.tl.meta?.subY ?? 1240;
      const lh = size * 1.12;
      const chunkStart = ch[0].t0;
      const pop = EASE.backOut(clamp((t - chunkStart + 0.05) / 0.16));
      rows.forEach((row, ri) => {
        const rw = row.reduce((a, i) => a + widths[i], 0) + space * (row.length - 1);
        let x = W / 2 - rw / 2;
        const y = baseY + (ri - (rows.length - 1) / 2) * lh;
        for (const i of row) {
          const w = ch[i];
          const activeW = t >= w.t0 && t < w.t1 + 0.05;
          const said = t >= w.t0;
          const sc = activeW ? 1.0 + 0.08 * (1 - clamp((t - w.t0) / 0.12)) : 1;
          g.save();
          g.translate(x + widths[i] / 2, y);
          g.scale(sc * (0.7 + 0.3 * pop), sc * (0.7 + 0.3 * pop));
          g.globalAlpha = clamp(pop * 1.4);
          g.lineWidth = size * 0.2;
          g.strokeStyle = '#111';
          g.shadowColor = 'rgba(0,0,0,0.45)';
          g.shadowOffsetY = 6;
          g.shadowBlur = 0;
          g.textAlign = 'center';
          g.strokeText(words[i], 0, 0);
          g.shadowColor = 'transparent';
          g.fillStyle = activeW ? color : said ? '#FFFFFF' : '#FFFFFF';
          g.fillText(words[i], 0, 0);
          g.restore();
          x += widths[i] + space;
        }
      });
    }
  }

  sticker(text: string, x: number, y: number, o: { size?: number; bg?: string; fg?: string; rot?: number; scale?: number; shadow?: string; font?: string; maxW?: number; pad?: number; alpha?: number } = {}) {
    const g = this.ctx;
    const size = o.size || 64;
    g.save();
    g.font = `${size}px ${o.font || FONT_HEAD}`;
    const lines = wrap(g, text.toUpperCase(), o.maxW || 880);
    const lw = Math.max(...lines.map((l) => g.measureText(l).width));
    const pad = o.pad ?? size * 0.42;
    const bw = lw + pad * 2, bh = lines.length * size * 1.08 + pad * 1.3;
    g.translate(x, y);
    g.rotate(((o.rot ?? -2.5) * Math.PI) / 180);
    g.scale(o.scale ?? 1, o.scale ?? 1);
    g.globalAlpha = o.alpha ?? 1;
    if (o.shadow !== 'none') {
      g.fillStyle = o.shadow || '#111';
      roundRect(g, -bw / 2 + 12, -bh / 2 + 14, bw, bh, 22);
      g.fill();
    }
    g.fillStyle = o.bg || '#FFFFFF';
    roundRect(g, -bw / 2, -bh / 2, bw, bh, 22);
    g.fill();
    g.fillStyle = o.fg || '#111';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.08 + size * 0.04));
    g.restore();
    return { w: bw, h: bh };
  }

  drawText(e: Ev, t: number) {
    const g = this.ctx;
    const lt = t - e.t;
    const dur = e.dur ?? 2;
    const inK = EASE.backOut(clamp(lt / 0.22));
    const outK = clamp((t - (e.t + dur - 0.15)) / 0.15);
    const sc = inK * (1 - outK * 0.6);
    const alpha = 1 - outK;
    switch (e.style) {
      case 'hook':
        this.sticker(e.text, W / 2, Math.max(450, e.y ?? 450), { size: e.size || 66, bg: e.bg || '#FFFFFF', fg: e.fg || '#111', shadow: e.shadow || '#FF5A1F', rot: e.rot ?? -2.5, scale: sc, alpha });
        break;
      case 'label': {
        let x = e.x ?? W / 2, y = e.y ?? 600;
        if (e.anchor) {
          const p = this.anchorPos(e.anchor);
          if (p) {
            const tx = clamp(p.x + (e.dx ?? 0), 320, 760), ty = p.y + (e.dy ?? -160);
            g.save();
            g.globalAlpha = alpha;
            g.strokeStyle = '#fff';
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(tx, ty);
            g.lineTo(lerp(tx, p.x, inK), lerp(ty, p.y, inK));
            g.stroke();
            g.fillStyle = '#fff';
            g.beginPath();
            g.arc(p.x, p.y, 12 * inK, 0, Math.PI * 2);
            g.fill();
            g.restore();
            x = tx;
            y = ty;
          }
        }
        this.sticker(e.text, x, y, { size: e.size || 46, bg: e.bg || '#FFD23F', fg: '#111', rot: e.rot ?? 2, scale: sc, alpha, shadow: '#111' });
        break;
      }
      case 'title': {
        // tarjeta de tráiler a pantalla completa
        g.save();
        g.globalAlpha = Math.min(clamp(lt / 0.12), 1 - outK);
        if (e.bg !== 'none') {
          g.fillStyle = e.bg || '#000';
          g.fillRect(0, 0, W, H);
        }
        g.font = `${e.size || 120}px ${FONT_TALL}`;
        g.fillStyle = e.fg || '#F4EBDD';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const lines = wrap(g, e.text.toUpperCase(), 900);
        const s = 1 + lt * 0.04;
        g.translate(W / 2, e.y ?? H / 2);
        g.scale(s, s);
        lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * (e.size || 120) * 1.05));
        g.restore();
        break;
      }
      case 'poll': {
        const y = e.y ?? 430;
        this.sticker(e.text, W / 2, y, { size: e.size || 58, bg: '#111', fg: '#fff', shadow: '#FF5A1F', rot: -2, scale: sc, alpha });
        if (e.options) {
          e.options.forEach((op: string, i: number) => {
            const k = EASE.backOut(clamp((lt - 0.15 - i * 0.1) / 0.25));
            const n = e.options.length;
            const dx = n === 2 ? (i === 0 ? -230 : 230) : (i - (n - 1) / 2) * 310;
            this.sticker(op, W / 2 + dx, y + 170, { size: 46, bg: ['#FF5A1F', '#29C5F6', '#34C759', '#FFD23F'][i % 4], fg: '#fff', rot: i % 2 === 0 ? -4 : 4, scale: k * (1 - outK * 0.6), alpha, shadow: '#111' });
          });
        }
        break;
      }
      case 'price': {
        const v = e.value * EASE.out(clamp(lt / (e.roll ?? 0.8)));
        const txt = (e.prefix || '') + Math.round(v).toLocaleString('es-ES') + (e.suffix ?? ' €');
        this.sticker(txt, e.x ?? W / 2, e.y ?? 520, { size: e.size || 110, bg: '#FFD23F', fg: '#111', rot: -3, scale: sc, alpha, font: FONT_TALL });
        if (e.sub) this.sticker(e.sub, e.x ?? W / 2, (e.y ?? 520) + 130, { size: 36, bg: '#111', fg: '#fff', rot: 2, scale: sc, alpha, shadow: 'none' });
        break;
      }
      case 'notif': {
        // notificación de móvil (cae desde arriba)
        const y = lerp(-200, e.y ?? 420, EASE.backOut(clamp(lt / 0.35))) - outK * 300;
        g.save();
        g.globalAlpha = alpha;
        g.fillStyle = 'rgba(250,250,250,0.97)';
        g.shadowColor = 'rgba(0,0,0,0.35)';
        g.shadowBlur = 30;
        roundRect(g, 70, y - 90, 940, 180, 40);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = e.color || '#34C759';
        roundRect(g, 105, y - 55, 110, 110, 26);
        g.fill();
        g.fillStyle = '#fff';
        g.font = `64px ${FONT_HEAD}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(e.icon || '✉', 160, y + 4);
        g.textAlign = 'left';
        g.fillStyle = '#111';
        g.font = `40px ${FONT_HEAD}`;
        g.fillText(e.title || 'MAMÁ', 245, y - 35);
        g.font = `600 38px ${FONT_BODY}`;
        const ls = wrap(g, e.text, 720);
        ls.slice(0, 2).forEach((l, i) => g.fillText(l, 245, y + 18 + i * 44));
        g.restore();
        break;
      }
      case 'review': {
        // reseña de hotel en pantalla: estrellas + texto que se escribe solo
        const y0 = lerp(2100, e.y ?? 980, EASE.backOut(clamp(lt / 0.45))) + outK * 900;
        g.save();
        g.globalAlpha = alpha;
        g.shadowColor = 'rgba(0,0,0,0.4)';
        g.shadowBlur = 40;
        g.fillStyle = '#ffffff';
        roundRect(g, 80, y0 - 250, 920, 500, 44);
        g.fill();
        g.shadowBlur = 0;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.fillStyle = '#111';
        g.font = `44px ${FONT_HEAD}`;
        g.fillText(e.title || 'Tu reseña', 130, y0 - 170);
        const stars = e.stars ?? 4;
        for (let i = 0; i < 5; i++) {
          const k = clamp((lt - 0.35 - i * 0.12) / 0.2);
          g.save();
          g.translate(150 + i * 70, y0 - 105);
          g.scale(0.6 + 0.4 * EASE.backOut(k), 0.6 + 0.4 * EASE.backOut(k));
          g.fillStyle = i < stars && k > 0 ? '#FFB400' : '#dddddd';
          g.font = `64px ${FONT_HEAD}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('★', 0, 0);
          g.restore();
        }
        // texto a máquina
        const full: string = e.text || '';
        const typed = full.slice(0, Math.floor(clamp((lt - 0.9) / (e.typeDur ?? 2.2)) * full.length));
        g.font = `600 42px ${FONT_BODY}`;
        g.fillStyle = '#222';
        const paras = typed.split('\n');
        let yy = y0 - 25;
        for (const para of paras) {
          for (const l of wrap(g, para, 820)) {
            const m = /^(.*?)(\d+\/10\.?)(.*)$/.exec(l);
            if (m) {
              g.fillStyle = '#222';
              g.fillText(m[1], 130, yy);
              const w1 = g.measureText(m[1]).width;
              g.fillStyle = '#E0301E';
              g.font = `44px ${FONT_HEAD}`;
              g.fillText(m[2], 130 + w1, yy);
              const w2 = g.measureText(m[2]).width;
              g.font = `600 42px ${FONT_BODY}`;
              g.fillStyle = '#222';
              g.fillText(m[3], 130 + w1 + w2, yy);
            } else g.fillText(l, 130, yy);
            yy += 54;
          }
        }
        g.font = `600 32px ${FONT_BODY}`;
        g.fillStyle = '#888';
        g.fillText(e.author || '', 130, y0 + 215);
        g.restore();
        break;
      }
      case 'bignum': {
        // cifra gigante que cuenta hacia arriba (admite rango "a–b")
        const k = EASE.out(clamp(lt / (e.roll ?? 0.7)));
        const fmt = (v: number) => (e.dec ? v.toFixed(e.dec).replace('.', ',') : Math.round(v).toLocaleString('es-ES'));
        const txt = (e.prefix || '') + fmt((e.from ?? 0) + (e.value - (e.from ?? 0)) * k) + (e.to !== undefined ? '–' + fmt(e.to * k) : '') + (e.suffix ?? '');
        const y = e.y ?? 640;
        const pop = 1 + 0.18 * Math.max(0, 1 - Math.abs(lt - (e.roll ?? 0.7)) / 0.15);
        g.save();
        g.globalAlpha = alpha;
        g.translate(W / 2, y);
        g.rotate(((e.rot ?? -3) * Math.PI) / 180);
        g.scale(sc * pop, sc * pop);
        g.font = `${e.size || 260}px ${FONT_TALL}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.lineWidth = 34;
        g.strokeStyle = '#111';
        g.strokeText(txt, 10, 14);
        g.strokeText(txt, 0, 0);
        g.fillStyle = e.color || '#FFD23F';
        g.fillText(txt, 0, 0);
        g.restore();
        if (e.sub) this.sticker(e.sub, W / 2, y + (e.size || 260) * 0.62, { size: e.subSize || 44, bg: '#111', fg: '#fff', rot: 2, scale: sc, alpha, shadow: 'none' });
        break;
      }
      case 'bars': {
        // gráfico de barras animado: [{label, value, max?, color, text}]
        const items: any[] = e.items || [];
        const max = e.max ?? Math.max(...items.map((it) => it.value));
        const y0 = e.y ?? 560;
        g.save();
        g.globalAlpha = alpha;
        g.fillStyle = 'rgba(255,255,255,0.96)';
        g.shadowColor = 'rgba(0,0,0,0.35)';
        g.shadowBlur = 30;
        const hgt = 120 + items.length * 150;
        roundRect(g, 70, y0 - 90, 940, hgt, 40);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = '#111';
        g.font = `46px ${FONT_HEAD}`;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(e.text || '', 115, y0 - 20);
        items.forEach((it, i) => {
          const skip = e.skip ?? 0;
          const k = i < skip ? 1 : EASE.out(clamp((lt - 0.1 - (i - skip) * 0.35) / 0.6));
          const yy = y0 + 70 + i * 150;
          g.font = `600 36px ${FONT_BODY}`;
          g.fillStyle = '#333';
          g.fillText(it.label, 115, yy - 28);
          const bw = 640 * (it.value / max) * k;
          g.fillStyle = '#eee';
          roundRect(g, 115, yy, 640, 56, 28);
          g.fill();
          g.fillStyle = it.color || '#FF5A1F';
          roundRect(g, 115, yy, Math.max(56, bw), 56, 28);
          g.fill();
          g.fillStyle = '#111';
          g.font = `52px ${FONT_TALL}`;
          g.globalAlpha = alpha * (i < (e.skip ?? 0) ? 1 : clamp((lt - 0.3 - (i - (e.skip ?? 0)) * 0.35) / 0.2));
          g.fillText(it.text, 775, yy + 30);
          g.globalAlpha = alpha;
        });
        g.restore();
        break;
      }
      case 'source': {
        g.save();
        g.globalAlpha = alpha * 0.92;
        g.font = `600 26px ${FONT_BODY}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const tw = g.measureText(e.text).width + 40;
        g.fillStyle = 'rgba(0,0,0,0.55)';
        roundRect(g, W / 2 - tw / 2, (e.y ?? 1700) - 24, tw, 48, 24);
        g.fill();
        g.fillStyle = '#fff';
        g.fillText(e.text, W / 2, e.y ?? 1700);
        g.restore();
        break;
      }
      case 'money': {
        // billetes de euro que salen volando desde (x,y) hacia (tx,ty)
        const n = e.count ?? 14;
        for (let i = 0; i < n; i++) {
          const delay = (i / n) * (e.spread ?? 1.2);
          const u = clamp((lt - delay) / (e.fly ?? 0.9));
          if (u <= 0 || u >= 1) continue;
          const r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12543.123;
          const a = r1 - Math.floor(r1), b = r2 - Math.floor(r2);
          const x = lerp(e.x ?? W / 2, (e.tx ?? 200) + (a - 0.5) * 300, EASE.in(u)) + Math.sin(u * 9 + i) * 40;
          const y = lerp(e.y0 ?? 1100, (e.ty ?? 700) + (b - 0.5) * 300, u) - Math.sin(u * Math.PI) * 220;
          const sz = lerp(1.1, 0.45, u);
          g.save();
          g.globalAlpha = alpha * (u < 0.85 ? 1 : (1 - u) / 0.15);
          g.translate(x, y);
          g.rotate(u * 6 * (a > 0.5 ? 1 : -1) + a);
          g.scale(sz, sz * (0.6 + 0.4 * Math.abs(Math.cos(u * 10 + i))));
          g.fillStyle = '#6FBF73';
          roundRect(g, -70, -38, 140, 76, 8);
          g.fill();
          g.strokeStyle = '#2f6b33';
          g.lineWidth = 4;
          g.stroke();
          g.fillStyle = '#1f4d22';
          g.font = `46px ${FONT_TALL}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('€', 0, 2);
          g.restore();
        }
        break;
      }
      case 'caption':
        this.sticker(e.text, e.x ?? W / 2, e.y ?? 1500, { size: e.size || 40, bg: e.bg || 'rgba(17,17,17,0.85)', fg: e.fg || '#fff', rot: e.rot ?? 0, scale: sc, alpha, shadow: 'none' });
        break;
      case 'sfx': {
        // onomatopeya cómica (¡CRACK!, ¡ZAS!)
        const k = EASE.elastic(clamp(lt / 0.35));
        g.save();
        g.translate(e.x ?? W / 2, e.y ?? 700);
        g.rotate(((e.rot ?? -8) * Math.PI) / 180);
        g.scale(k * (1 - outK), k * (1 - outK));
        g.font = `${e.size || 150}px ${FONT_HEAD}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.lineWidth = 26;
        g.strokeStyle = '#111';
        g.strokeText(e.text, 0, 0);
        g.fillStyle = e.color || '#FFD23F';
        g.fillText(e.text, 0, 0);
        g.restore();
        break;
      }
      case 'stamp': {
        // sello que cae (veredicto)
        const k = clamp(lt / 0.18);
        const s = lerp(2.2, 1, EASE.out(k));
        this.sticker(e.text, e.x ?? W / 2, e.y ?? 800, { size: e.size || 90, bg: e.bg || '#FF5A1F', fg: '#fff', rot: e.rot ?? -8, scale: s * (1 - outK * 0.5), alpha: k * alpha, shadow: '#111' });
        break;
      }
    }
  }

  anchorPos(anchor: string) {
    const d = this.dir;
    let p: THREE.Vector3 | null = null;
    if (d.chars[anchor]) p = d.charPoint(anchor, 0.25);
    else if (d.set.anchors[anchor]) p = d.set.anchors[anchor].clone();
    if (!p) return null;
    return d.project(p);
  }

  speedLines(lt: number, dur: number, color: string) {
    const g = this.ctx;
    const k = 1 - clamp(lt / dur);
    g.save();
    g.globalAlpha = 0.8 * k;
    g.fillStyle = color;
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = 420 + rnd() * 300;
      const r1 = 1500;
      const wdt = 0.006 + rnd() * 0.012;
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(a) * r0, H * 0.45 + Math.sin(a) * r0);
      g.lineTo(W / 2 + Math.cos(a - wdt) * r1, H * 0.45 + Math.sin(a - wdt) * r1);
      g.lineTo(W / 2 + Math.cos(a + wdt) * r1, H * 0.45 + Math.sin(a + wdt) * r1);
      g.fill();
    }
    g.restore();
  }

  brandBug(t: number) {
    const g = this.ctx;
    g.save();
    g.globalAlpha = 0.9;
    g.font = `34px ${FONT_HEAD}`;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.lineJoin = 'round';
    g.strokeText('ARIZA', 1000, 262);
    g.fillStyle = '#fff';
    g.fillText('ARIZA', 1000, 262);
    g.fillStyle = '#FF5A1F';
    g.beginPath();
    g.arc(1016, 270, 8, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  badge(b: { series: string; ep?: string; color?: string }, t: number) {
    const g = this.ctx;
    const k = EASE.backOut(clamp((t - 0.1) / 0.3));
    g.save();
    g.translate(70, 262);
    g.scale(k, k);
    g.font = `30px ${FONT_HEAD}`;
    const txt = b.series.toUpperCase();
    const w = g.measureText(txt).width;
    g.fillStyle = b.color || '#FF5A1F';
    roundRect(g, 0, -26, w + 36, 52, 26);
    g.fill();
    g.fillStyle = '#fff';
    g.textBaseline = 'middle';
    g.fillText(txt, 18, 2);
    if (b.ep) {
      g.font = `26px ${FONT_HEAD}`;
      const ew = g.measureText(b.ep).width;
      g.fillStyle = '#111';
      roundRect(g, w + 44, -22, ew + 26, 44, 22);
      g.fill();
      g.fillStyle = '#fff';
      g.fillText(b.ep, w + 57, 2);
    }
    g.restore();
  }
}

function chunkWords(words: Line['words'], maxChars: number) {
  const out: Line['words'][] = [];
  let cur: Line['words'] = [];
  let n = 0;
  for (const w of words) {
    if (cur.length && (n + w.w.length > maxChars || /[.?!…]$/.test(cur[cur.length - 1].w))) {
      out.push(cur);
      cur = [];
      n = 0;
    }
    cur.push(w);
    n += w.w.length + 1;
  }
  if (cur.length) out.push(cur);
  return out;
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (g.measureText(test).width > maxW && cur) {
        out.push(cur);
        cur = w;
      } else cur = test;
    }
    out.push(cur);
  }
  return out;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
