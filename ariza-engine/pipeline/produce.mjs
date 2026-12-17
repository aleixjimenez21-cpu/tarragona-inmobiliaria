#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Ariza Viral Engine · orquestador de producción
//   node pipeline/produce.mjs episodes/ep01.json [--preview] [--frames=a-b] [--stills=1,2,3]
// Pasos: guion → locuciones → línea de tiempo → render 3D → audio → MP4 → miniatura → textos
// ─────────────────────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { openPage, saveDataURL } = require('./browser.cjs');
const { publishPack } = require('./publish.cjs');

const args = process.argv.slice(2);
const epFile = args.find((a) => !a.startsWith('--'));
const flag = (k) => args.find((a) => a.startsWith('--' + k))?.split('=')[1] ?? (args.includes('--' + k) ? true : undefined);
const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));
const OUT = path.join(ROOT, 'out', ep.id);
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log('▸', ...a);

// ── 1. Locuciones ────────────────────────────────────────────────────────────
function synthVoices() {
  const lines = [];
  ep.beats.forEach((b, i) => {
    const says = Array.isArray(b.say) ? b.say : b.say ? [b.say] : [];
    says.forEach((s, j) => lines.push({ id: `${b.id || 'b' + i}_${j}`, ...s }));
  });
  const lj = path.join(OUT, 'lines.json');
  fs.writeFileSync(lj, JSON.stringify(lines, null, 1));
  log(`locuciones (${lines.length})`);
  // v2: Chatterbox (voces naturales) · ARIZA_VOICES=piper vuelve al sistema ligero
  const piper = process.env.ARIZA_VOICES === 'piper';
  const py = piper ? 'python3' : process.env.ARIZA_TTS_PY || '/opt/tts/bin/python';
  const script = piper ? 'pipeline/voices.py' : 'pipeline/voices_cb.py';
  const r = spawnSync(py, [path.join(ROOT, script), lj, path.join(OUT, 'voices')], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(script + ' falló');
  return JSON.parse(fs.readFileSync(path.join(OUT, 'voices', 'voices.json'), 'utf8'));
}

// ── 2. Compilar beats → línea de tiempo absoluta ─────────────────────────────
function compile(voices) {
  const events = [];
  const lines = [];
  let cursor = 0;
  const beatTimes = {};
  ep.beats.forEach((b, i) => {
    const id = b.id || 'b' + i;
    const start = Math.max(0, cursor - (b.overlap || 0));
    const says = Array.isArray(b.say) ? b.say : b.say ? [b.say] : [];
    let lt = start + (b.pre ?? 0.05);
    const lineSpans = [];
    says.forEach((s, j) => {
      const v = voices[`${id}_${j}`];
      if (j > 0) lt += s.gap ?? 0.12;
      if (s.at !== undefined) lt = start + s.at;
      lines.push({
        t: lt, dur: v.dur, who: s.who, text: s.text, file: v.file, env: v.env, gain: s.gain || 0, sub: s.sub,
        words: v.words.map((w) => ({ w: w.w, t0: lt + w.t0, t1: lt + w.t1 })),
      });
      if (s.emo) events.push({ t: Math.max(start, lt - 0.12), type: 'emo', who: s.who, emo: s.emo });
      lineSpans.push([lt, lt + v.dur]);
      lt += v.dur;
    });
    const lineStart = lineSpans.length ? lineSpans[0][0] : start;
    const lineEnd = lineSpans.length ? lineSpans[lineSpans.length - 1][1] : start;
    const dur = Math.max(b.dur || 0, lineEnd - start + (b.hold ?? 0.25));
    const end = start + dur;
    beatTimes[id] = { start, end, lineStart, lineEnd };
    const at = (v) => {
      if (v === undefined) return start;
      if (typeof v === 'number') return start + v;
      const m = /^([SLE])([+-][\d.]+)?$/.exec(v) || /^L(\d+)([+-][\d.]+)?$/.exec(v);
      if (!m) throw new Error('at inválido: ' + v);
      if (/^L\d/.test(v)) {
        const k = parseInt(m[1]);
        return lineSpans[k][1] + parseFloat(m[2] || 0);
      }
      const base = m[1] === 'S' ? lineStart : m[1] === 'L' ? lineEnd : end;
      return base + parseFloat(m[2] || 0);
    };
    const cams = b.cams || (b.cam ? [{ at: 0, ...b.cam }] : []);
    for (const c of cams) {
      const { at: a, whip, blend, dur: cd, ...shot } = c;
      events.push({ t: at(a), type: 'cam', shot, whip, blend, dur: cd });
    }
    for (const d of b.do || []) {
      const t = at(d.at);
      if (d.until !== undefined) d.dur = at(d.until) - t;
      const base = { t, who: d.who, dur: d.dur };
      if (d.pose) events.push({ ...base, type: 'pose', pose: d.pose, blend: d.blend, then: d.then });
      if (d.emo) events.push({ ...base, type: 'emo', emo: d.emo, then: d.then });
      if (d.gesture) events.push({ ...base, type: 'gesture', g: d.gesture, amount: d.amount });
      if (d.move) events.push({ ...base, type: 'move', to: d.move, walk: d.walk, run: d.run, ease: d.ease, endRot: d.endRot, face: d.face, speed: d.speed, dur: d.dur || 1 });
      if (d.turn !== undefined) events.push({ ...base, type: 'turn', rotY: d.turn, dur: d.dur || 0.3 });
      if (d.look !== undefined) events.push({ ...base, type: 'look', at: d.look });
      if (d.prop) events.push({ ...base, type: 'prop', prop: d.prop, on: d.on });
      if (d.visible !== undefined) events.push({ ...base, type: 'visible', on: d.visible });
      if (d.offset) events.push({ ...base, type: 'offset', keys: d.offset });
      if (d.blush !== undefined) events.push({ ...base, type: 'blush', on: d.blush });
      if (d.sweat !== undefined) events.push({ ...base, type: 'sweat', on: d.sweat });
      if (d.set) events.push({ t, type: 'set', key: d.set, keys: d.keys.map(([kt, v, e]) => [typeof kt === 'string' ? at(kt) - t : kt, v, e]) });
      if (d.sfx) events.push({ t, type: 'sfx', name: d.sfx, gain: d.gain, pitch: d.pitch, len: d.len });
      if (d.fx) events.push({ t, type: 'fx', fx: d.fx, dur: d.dur, amount: d.amount, color: d.color, fade: d.fade });
      if (d.text !== undefined) events.push({ t, type: 'text', text: d.text, style: d.style || 'hook', dur: d.dur, ...(d.textOpts || {}) });
      if (d.freeze) events.push({ t, type: 'freeze', dur: d.freeze });
      if (d.amb) events.push({ t, type: 'amb', name: d.amb, gain: d.gain, dur: d.dur });
      if (d.music) events.push({ t, type: 'music', track: d.music, gain: d.gain, dur: d.dur, fadeOut: d.fadeOut, fadeIn: d.fadeIn });
    }
    cursor = end;
  });
  const duration = Math.round((ep.tail ?? 0) * 30) / 30 + cursor;
  for (const a of ep.amb || []) events.push({ t: a.at || 0, type: 'amb', name: a.name, gain: a.gain, dur: a.dur });
  for (const m of ep.music || []) events.push({ t: m.at || 0, type: 'music', track: m.track, gain: m.gain, dur: m.dur, fadeOut: m.fadeOut ?? 0.5 });
  const tl = { id: ep.id, fps: ep.fps || 30, duration, set: ep.set, setOptions: ep.setOptions, cast: ep.cast, events, lines, meta: ep.meta || {}, beatTimes, post: ep.post ?? true };
  fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify(tl));
  log(`línea de tiempo: ${duration.toFixed(2)} s · ${events.length} eventos · ${lines.length} frases`);
  return tl;
}

// ── 3. Render de vídeo ──────────────────────────────────────────────────────
async function renderRange(tl, from, to, file, workerId) {
  const { page, close } = await openPage('dist/runtime.js');
  await page.evaluate((t) => window.ARIZA.load(t), tl);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(tl.fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(tl.fps), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = from; i < to; i++) {
    const url = await page.evaluate((i) => window.ARIZA.frame(i), i);
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - from) % 60 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`   [w${workerId}] fotograma ${i}/${to} · ${((i - from + 1) / el).toFixed(2)} fps`);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await close();
}

async function renderVideo(tl) {
  const total = Math.ceil(tl.duration * tl.fps);
  const workers = parseInt(flag('workers') || '3');
  const per = Math.ceil(total / workers);
  log(`render: ${total} fotogramas · ${workers} procesos`);
  const parts = [];
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const a = w * per, b = Math.min(total, a + per);
    if (a >= b) break;
    const f = path.join(OUT, `part${w}.mp4`);
    parts.push(f);
    jobs.push(renderRange(tl, a, b, f, w));
  }
  await Promise.all(jobs);
  const list = path.join(OUT, 'parts.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(OUT, 'video.mp4')], { stdio: 'inherit' });
  for (const p of parts) fs.unlinkSync(p);
}

async function stills(tl, frames, prefix = 'still') {
  const { page, close } = await openPage('dist/runtime.js');
  await page.evaluate((t) => window.ARIZA.load(t), tl);
  const out = [];
  for (const f of frames) {
    const url = await page.evaluate((i) => window.ARIZA.frame(i, { quality: 0.9 }), f);
    const file = path.join(OUT, `${prefix}_${String(f).padStart(4, '0')}.jpg`);
    saveDataURL(url, file);
    out.push(file);
  }
  await close();
  return out;
}

async function thumbnail(tl) {
  const th = ep.thumbnail || {};
  const frame = th.frame ?? Math.round((tl.beatTimes[th.beat]?.start ?? 0.6) * tl.fps + (th.offset || 0) * tl.fps);
  const tl2 = { ...tl, events: [...tl.events.filter((e) => e.type !== 'text'), ...(th.texts || []).map((x) => ({ t: 0, dur: 1e9, type: 'text', ...x }))], meta: { ...tl.meta, noSubs: true } };
  const { page, close } = await openPage('dist/runtime.js');
  await page.evaluate((t) => window.ARIZA.load(t), tl2);
  const url = await page.evaluate((i) => window.ARIZA.frame(i, { quality: 0.95, thumbnail: true }), frame);
  saveDataURL(url, path.join(OUT, 'miniatura.jpg'));
  await close();
  log('miniatura:', path.join(OUT, 'miniatura.jpg'));
}

// ── Principal ───────────────────────────────────────────────────────────────
const t0 = Date.now();
spawnSync('node', [path.join(ROOT, 'pipeline/build.mjs')], { stdio: 'inherit', cwd: ROOT });
const voices = synthVoices();
const tl = compile(voices);
if (flag('stills')) {
  const fr = String(flag('stills')).split(',').map((s) => (s.includes('s') ? Math.round(parseFloat(s) * tl.fps) : parseInt(s)));
  const files = await stills(tl, fr);
  log('stills:', files.join(' '));
  process.exit(0);
}
if (flag('timeline')) process.exit(0);
log('audio');
const r = spawnSync('python3', [path.join(ROOT, 'pipeline/audio.py'), path.join(OUT, 'timeline.json'), path.join(OUT, 'audio.wav')], { stdio: 'inherit' });
if (r.status !== 0) throw new Error('audio.py falló');
if (flag('audio')) process.exit(0);
await renderVideo(tl);
const final = path.join(OUT, `${ep.id}.mp4`);
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'video.mp4'), '-i', path.join(OUT, 'audio.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final], { stdio: 'inherit' });
fs.unlinkSync(path.join(OUT, 'video.mp4'));
await thumbnail(tl);
publishPack(ep, tl, OUT);
log(`✔ ${final} · ${((Date.now() - t0) / 60000).toFixed(1)} min`);
