import * as THREE from 'three';
import { Stage } from './stage';
import { Character, CharState, NEUTRAL_FACE, NEUTRAL_POSE, Pose, Face } from './characters/rig';
import { CAST } from './characters/cast';
import { BlockCharacter } from './characters/blocky';
import { POSES, FACES, GESTURES, blendPose, blendFace } from './anim/library';
import { ease, lerp, clamp, noise1, hash, sampleTrack, Key, smooth, EASE } from './anim/ease';
import { SETS, SetInstance } from './sets/sets';

// ─────────────────────────────────────────────────────────────────────────────
// Director: evalúa la línea de tiempo compilada en un instante t (sin estado).
// Cualquier fotograma se puede renderizar aislado → render paralelo y fiable.
// ─────────────────────────────────────────────────────────────────────────────

export interface Ev { t: number; dur?: number; type: string; who?: string; [k: string]: any }
export interface Line { t: number; dur: number; who: string; text: string; words: { w: string; t0: number; t1: number }[]; env: number[]; sub?: boolean }
export interface Timeline {
  id: string;
  fps: number;
  duration: number;
  set: string;
  setOptions?: any;
  cast: Record<string, { pos: number[]; rotY?: number; props?: string[]; visible?: boolean; emo?: string; pose?: string }>;
  events: Ev[];
  lines: Line[];
  meta?: any;
  post?: boolean | { ao?: boolean; dof?: boolean; bloom?: boolean };
}

const FRAMES: Record<string, { h: number; dy: number }> = {
  // h = altura visible en metros a la distancia del sujeto; dy = desplazamiento vertical del punto de interés
  ecu: { h: 0.75, dy: 0.0 },
  cu: { h: 1.35, dy: -0.12 },
  mcu: { h: 1.85, dy: -0.3 },
  ms: { h: 2.5, dy: -0.5 },
  mws: { h: 3.2, dy: -0.65 },
  ws: { h: 4.2, dy: -0.7 },
  est: { h: 6.5, dy: -0.5 },
};

export class Director {
  stage: Stage;
  tl!: Timeline;
  chars: Record<string, Character | BlockCharacter> = {};
  headH: Record<string, number> = {};
  set!: SetInstance;
  byType: Record<string, Ev[]> = {};
  freezes: Ev[] = [];

  constructor(stage: Stage) {
    this.stage = stage;
  }

  load(tl: Timeline) {
    this.tl = tl;
    const sc = this.stage.scene;
    const mk = SETS[tl.set];
    if (!mk) throw new Error('Set desconocido: ' + tl.set);
    this.set = mk(this.stage, tl.setOptions || {});
    sc.add(this.set.group);
    for (const id of Object.keys(tl.cast)) {
      const base = id.split('#')[0];
      const spec = CAST[base];
      if (!spec) throw new Error('Personaje desconocido: ' + id);
      const c = (tl as any).meta?.style === 'blocky' ? new BlockCharacter(spec) : new Character(spec);
      sc.add(c.root);
      this.chars[id] = c;
      c.apply(this.neutralState([0, 0, 0]));
      c.root.updateMatrixWorld(true);
      this.headH[id] = c.headWorld().y;
    }
    tl.events.sort((a, b) => a.t - b.t);
    for (const e of tl.events) (this.byType[e.type] ||= []).push(e);
    this.freezes = this.byType['freeze'] || [];
  }

  neutralState(pos: number[]): CharState {
    return {
      pos: [pos[0], pos.length === 3 ? pos[1] : 0, pos.length === 3 ? pos[2] : pos[1]],
      rotY: 0, pose: { ...NEUTRAL_POSE }, face: { ...NEUTRAL_FACE }, talk: 0, look: [0, 0], blink: 0, squash: 1,
      walk: 0, walkAmt: 0, visible: true, props: {}, blush: 0, sweat: 0,
    };
  }

  /** Tiempo de escena (descontando congelados). */
  sceneTime(t: number) {
    let s = t;
    for (const f of this.freezes) s -= clamp(t - f.t, 0, f.dur || 0);
    return s;
  }
  isFrozen(t: number) {
    return this.freezes.some((f) => t >= f.t && t < f.t + (f.dur || 0));
  }

  evs(type: string, who?: string) {
    const l = this.byType[type] || [];
    return who ? l.filter((e) => e.who === who) : l;
  }

  charState(id: string, t: number, rt: number): CharState {
    const init = this.tl.cast[id];
    const st = this.neutralState(init.pos);
    st.rotY = ((init.rotY || 0) * Math.PI) / 180;
    st.visible = init.visible !== false;
    for (const p of init.props || []) st.props[p] = true;
    const seed = hash(id.length * 13.7 + id.charCodeAt(0));

    // Posición / desplazamientos
    let walkAmt = 0, walkPhase = 0;
    for (const e of this.evs('move', id)) {
      if (e.t > t) break;
      const from = [...st.pos];
      const to = e.to.length === 3 ? e.to : [e.to[0], 0, e.to[1]];
      const dur = e.dur || 1;
      const u = clamp((t - e.t) / dur);
      const k = ease(e.ease || (e.walk === false ? 'inOut' : 'linear'), u);
      st.pos = [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)];
      const dx = to[0] - from[0], dz = to[2] - from[2];
      if (e.face !== false && (Math.abs(dx) + Math.abs(dz) > 0.01) && e.walk !== false) {
        const heading = Math.atan2(dx, dz);
        const turnK = smooth(clamp((t - e.t) / 0.25));
        st.rotY = lerpAngle(st.rotY, heading, turnK);
      }
      if (u < 1 && e.walk !== false) {
        const fade = Math.min(1, (t - e.t) / 0.15, (e.t + dur - t) / 0.15);
        walkAmt = Math.max(walkAmt, fade * (e.run ? 1.4 : 1));
        walkPhase = (t - e.t) * (e.run ? 16 : e.speed || 9);
      }
      if (u >= 1 && e.endRot !== undefined) {
        const k2 = smooth(clamp((t - e.t - dur) / 0.3));
        st.rotY = lerpAngle(st.rotY, (e.endRot * Math.PI) / 180, k2);
      }
    }
    for (const e of this.evs('turn', id)) {
      if (e.t > t) break;
      const k = ease(e.ease || 'inOut', clamp((t - e.t) / (e.dur || 0.3)));
      st.rotY = lerpAngle(st.rotY, (e.rotY * Math.PI) / 180, k);
    }
    st.walk = walkPhase;
    st.walkAmt = walkAmt;

    // Visibilidad / props
    for (const e of this.evs('visible', id)) if (e.t <= t) st.visible = !!e.on;
    for (const e of this.evs('prop', id)) if (e.t <= t) st.props[e.prop] = e.on !== false;

    // Pose base (persistente, con fundido)
    let pose: Pose = init.pose ? { ...POSES[init.pose] } : { ...NEUTRAL_POSE };
    for (const e of this.evs('pose', id)) {
      if (e.t > t) break;
      const target = POSES[e.pose] || NEUTRAL_POSE;
      const k = ease(e.ease || 'backOut', clamp((t - e.t) / (e.blend ?? 0.28)));
      pose = blendPose(pose, target, k);
      if (e.dur && t > e.t + e.dur) {
        // vuelve a idle al terminar si tiene duración
        const k2 = ease('inOut', clamp((t - e.t - e.dur) / 0.3));
        pose = blendPose(pose, POSES[e.then || 'idle'], k2);
      }
    }
    // Emoción
    let face: Face = init.emo ? { ...FACES[init.emo] } : { ...NEUTRAL_FACE };
    for (const e of this.evs('emo', id)) {
      if (e.t > t) break;
      const k = ease('out', clamp((t - e.t) / (e.blend ?? 0.15)));
      face = blendFace(face, FACES[e.emo] || NEUTRAL_FACE, k);
      if (e.dur && t > e.t + e.dur) face = blendFace(face, FACES[e.then || 'neutral'], ease('inOut', clamp((t - e.t - e.dur) / 0.25)));
    }

    // Respiración e idle vivo
    const br = Math.sin(t * 2.1 + seed * 10);
    pose.spineX += br * 0.012;
    pose.shrug += br * 0.04;
    pose.headZ += noise1(t * 0.35, seed * 40) * 0.05;
    pose.headX += noise1(t * 0.3, seed * 50 + 3) * 0.03;
    pose.spineZ += noise1(t * 0.25, seed * 60) * 0.02;

    // Lip-sync + gestos automáticos al hablar
    let talk = 0;
    for (const ln of this.tl.lines) {
      if (ln.who !== id) continue;
      if (rt >= ln.t && rt < ln.t + ln.dur) {
        const fi = Math.floor((rt - ln.t) * this.tl.fps);
        const v = ln.env[Math.min(ln.env.length - 1, fi)] || 0;
        const v2 = ln.env[Math.min(ln.env.length - 1, fi + 1)] || 0;
        talk = Math.max(talk, (v + v2) * 0.5);
        const lt = rt - ln.t;
        pose.headX += noise1(lt * 3.2, seed * 7) * 0.07 + v * 0.05;
        pose.headY += noise1(lt * 1.7, seed * 9) * 0.08;
        pose.headZ += noise1(lt * 1.3, seed * 11) * 0.05;
        if (!this.tl.meta?.noAutoGesture) {
          const g = Math.max(0, noise1(lt * 1.6, seed * 13)) * 0.9;
          pose.rFwd += g * 0.55;
          pose.rEl += g * 0.9;
          pose.rTw += g * -0.3;
          const g2 = Math.max(0, noise1(lt * 1.4 + 5, seed * 17)) * 0.6;
          pose.lFwd += g2 * 0.4;
          pose.lEl += g2 * 0.7;
        }
      }
    }
    st.talk = talk * 0.85;

    // Parpadeo determinista
    const period = 3.1 + seed * 1.6;
    const ph = (t + seed * 7) % period;
    st.blink = ph < 0.13 ? Math.sin((ph / 0.13) * Math.PI) : 0;

    // Mirada (cabeza + ojos)
    let look: any = null;
    for (const e of this.evs('look', id)) if (e.t <= t) look = e.at;
    if (look) {
      let tp: THREE.Vector3 | null = null;
      if (look === 'camera') tp = this.stage.camera.position.clone();
      else if (typeof look === 'string' && this.tl.cast[look]) {
        const o = this._lastPos[look] || this.tl.cast[look].pos;
        tp = new THREE.Vector3(o[0], this.headH[look] || 1.5, o.length === 3 ? o[2] : o[1]);
      } else if (typeof look === 'string' && this.set.anchors[look]) tp = this.set.anchors[look].clone();
      else if (Array.isArray(look)) tp = new THREE.Vector3(look[0], look[1], look[2]);
      if (tp) {
        const dx = tp.x - st.pos[0], dz = tp.z - st.pos[2];
        let yaw = Math.atan2(dx, dz) - st.rotY;
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        const dist = Math.hypot(dx, dz);
        const pitch = Math.atan2(tp.y - (this.headH[id] || 1.5), Math.max(0.3, dist));
        const hy = clamp(yaw * 0.65, -1.0, 1.0);
        pose.headY += hy;
        pose.headX += -pitch * 0.5;
        st.look = [clamp((yaw - hy) * 1.6, -1, 1), clamp(pitch * 1.2, -1, 1)];
      }
    }

    // Gestos temporales (aditivos)
    let offset = [0, 0, 0], extraRot = 0, tilt = 0, roll = 0;
    for (const e of this.evs('gesture', id)) {
      if (e.t > t) break;
      const dur = e.dur || 0.6;
      if (t > e.t + dur && !e.hold) continue;
      const fn = GESTURES[e.g];
      if (!fn) continue;
      const u = clamp((t - e.t) / dur);
      const o = fn(u, t - e.t);
      const amt = e.amount ?? 1;
      if (o.pose) for (const k in o.pose) (pose as any)[k] += (o.pose as any)[k] * amt;
      if (o.face) for (const k in o.face) (face as any)[k] += (o.face as any)[k] * amt;
      if (o.squash) st.squash *= 1 + (o.squash - 1) * amt;
      if (o.offset) offset = offset.map((v, i) => v + o.offset![i] * amt);
      if (o.rot) extraRot += o.rot;
      if (o.tilt) tilt += o.tilt;
      if (o.roll) roll += o.roll;
    }
    // Trayectorias libres (vuelos, caídas, gags físicos)
    for (const e of this.evs('offset', id)) {
      if (e.t > t) break;
      const keys: Key[] = e.keys.map((k: any) => [e.t + k[0], k[1], k[2]]);
      const v = sampleTrack(keys, t) as number[];
      offset = [offset[0] + v[0], offset[1] + v[1], offset[2] + v[2]];
      if (v[3]) tilt += v[3];
      if (v[4]) extraRot += v[4];
      if (v[5]) roll += v[5];
    }
    st.pos = [st.pos[0] + offset[0], st.pos[1] + offset[1], st.pos[2] + offset[2]];
    st.rotY += extraRot;
    (st as any).tilt = tilt;
    (st as any).roll = roll;

    // Rubor / sudor
    for (const e of this.evs('blush', id)) if (e.t <= t) st.blush = clamp((t - e.t) / 0.3) * (e.on === false ? 0 : 1) * (e.dur && t > e.t + e.dur ? 0 : 1);
    for (const e of this.evs('sweat', id)) if (e.t <= t) st.sweat = (e.dur && t > e.t + e.dur ? 0 : 1) * ease('backOut', clamp((t - e.t) / 0.3));

    st.pose = pose;
    st.face = face;
    this._lastPos[id] = st.pos;
    return st;
  }
  private _lastPos: Record<string, number[]> = {};

  applySet(t: number) {
    const tracks: Record<string, Key[]> = {};
    for (const e of this.evs('set')) {
      (tracks[e.key] ||= []).push(...e.keys.map((k: any) => [e.t + k[0], k[1], k[2]] as Key));
    }
    for (const key of Object.keys(tracks)) {
      const ks = tracks[key].sort((a, b) => a[0] - b[0]);
      const v = sampleTrack(ks, t) as number;
      const [obj, ctl] = key.includes('.') ? key.split('.') : [null, key];
      if (obj) this.set.props[obj]?.controls[ctl]?.(v);
      else this.set.controls[ctl]?.(v);
    }
  }

  /** Punto de interés de un personaje para encuadre. */
  charPoint(id: string, dy = 0) {
    const c = this.chars[id];
    const p = c.root.position;
    return new THREE.Vector3(p.x, (this.headH[id] || 1.5) + dy + (p.y > 0.01 ? p.y : 0), p.z);
  }

  shotAt(e: Ev, t: number, ws = 1) {
    const s = e.shot || e;
    const cam = this.stage.camera;
    const fov = s.fov || 34;
    const fr = FRAMES[s.frame || 'ms'];
    let target: THREE.Vector3;
    let h = fr.h * (s.zoom ? 1 / s.zoom : 1);
    if (Array.isArray(s.target) && typeof s.target[0] === 'string') {
      const ps = (s.target as string[]).map((id) => this.charPoint(id, fr.dy));
      target = ps.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / ps.length);
      let span = 0;
      for (const p of ps) span = Math.max(span, p.distanceTo(target));
      h = Math.max(h, (span * 2 + 0.9) / (1080 / 1920));
    } else if (typeof s.target === 'string' && this.chars[s.target]) target = this.charPoint(s.target, fr.dy);
    else if (typeof s.target === 'string' && this.set.anchors[s.target]) target = this.set.anchors[s.target].clone();
    else if (Array.isArray(s.target)) target = new THREE.Vector3(...(s.target as [number, number, number]));
    else target = new THREE.Vector3(0, 1.2, 0);
    if (s.offset) target.add(new THREE.Vector3(...(s.offset as [number, number, number])));

    const dur = e.dur || 2;
    const u = clamp((t - e.t) / dur);
    const ku = ease(s.ease || 'inOut', u);
    let yaw = ((s.angle || 0) * Math.PI) / 180;
    let pitch = ((s.pitch ?? 6) * Math.PI) / 180;
    let dist = h / 2 / Math.tan(((fov / 2) * Math.PI) / 180);
    const amt = s.amount ?? 1;
    let rise = 0, truck = 0;
    switch (s.move) {
      case 'push': dist *= lerp(1, 1 - 0.28 * amt, ku); break;
      case 'pull': dist *= lerp(1 - 0.28 * amt, 1, ku); break;
      case 'crash': dist *= lerp(1, 1 - 0.5 * amt, EASE.expoOut(clamp((t - e.t) / 0.3))); break;
      case 'crashOut': dist *= lerp(1 - 0.5 * amt, 1, EASE.expoOut(clamp((t - e.t) / 0.35))); break;
      case 'orbitL': yaw += lerp(0, 0.5 * amt, ku); break;
      case 'orbitR': yaw -= lerp(0, 0.5 * amt, ku); break;
      case 'rise': rise = lerp(-0.4 * amt, 0.2 * amt, ku); pitch += lerp(-0.1, 0.1, ku) * amt; break;
      case 'drop': rise = lerp(0.4 * amt, -0.1 * amt, ku); break;
      case 'truckL': truck = lerp(0.35, -0.35, ku) * amt; break;
      case 'truckR': truck = lerp(-0.35, 0.35, ku) * amt; break;
      case 'vertigo': {
        const f2 = lerp(fov, fov * (1 + 0.6 * amt), ku);
        dist = h / 2 / Math.tan(((f2 / 2) * Math.PI) / 180) * (fov / f2) * 1.0;
        cam.fov = f2;
        break;
      }
    }
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    let pos = target.clone().addScaledVector(dir, dist).addScaledVector(right, truck);
    pos.y += rise;
    let look = target.clone();
    look.y -= h * 0.07; // sujeto en el tercio superior (deja hueco a subtítulos)
    if (s.pos) pos = new THREE.Vector3(...(s.pos as [number, number, number]));
    if (s.look) look = new THREE.Vector3(...(s.look as [number, number, number]));
    if (s.from && s.to) {
      pos = new THREE.Vector3().lerpVectors(new THREE.Vector3(...s.from), new THREE.Vector3(...s.to), ku);
      if (s.lookFrom && s.lookTo) look = new THREE.Vector3().lerpVectors(new THREE.Vector3(...s.lookFrom), new THREE.Vector3(...s.lookTo), ku);
    }
    if (s.move !== 'vertigo') cam.fov = fov;
    // cámara viva (respiración de operador)
    const hh = (s.handheld ?? 0.25) * ws;
    pos.x += noise1(t * 0.7, 1) * 0.012 * hh;
    pos.y += noise1(t * 0.6, 2) * 0.012 * hh;
    look.x += noise1(t * 0.9, 3) * 0.02 * hh;
    look.y += noise1(t * 0.8, 4) * 0.02 * hh;
    return { pos, look, roll: ((s.dutch || 0) * Math.PI) / 180 };
  }

  applyCamera(t: number, fxShake: number) {
    const cams = this.evs('cam');
    let cur: Ev | null = null, idx = -1;
    for (let i = 0; i < cams.length; i++) if (cams[i].t <= t) { cur = cams[i]; idx = i; }
    if (!cur) cur = { t: 0, type: 'cam', shot: { frame: 'ws' } };
    // duración implícita = hasta el siguiente plano
    if (!cur.dur) cur.dur = (cams[idx + 1]?.t ?? this.tl.duration) - cur.t;
    let { pos, look, roll } = this.shotAt(cur, t);
    // transición suave (blend) desde el plano anterior
    const bl = cur.blend || 0;
    if (bl > 0 && idx > 0 && t < cur.t + bl) {
      const prev = { ...cams[idx - 1], dur: cams[idx - 1].dur || cur.t - cams[idx - 1].t };
      const a = this.shotAt(prev, t);
      const k = ease('inOut', (t - cur.t) / bl);
      pos = a.pos.lerp(pos, k);
      look = a.look.lerp(look, k);
      roll = lerp(a.roll, roll, k);
    }
    // whip pan: barrido rápido hacia/desde el corte
    let whip = 0;
    const next = cams[idx + 1];
    if (next && next.whip && t > next.t - 0.12) {
      const k = (t - (next.t - 0.12)) / 0.12;
      whip = k;
      const side = new THREE.Vector3().subVectors(look, pos).cross(new THREE.Vector3(0, 1, 0)).normalize();
      look.addScaledVector(side, EASE.in(k) * 2.5);
    }
    if (cur.whip && t < cur.t + 0.14) {
      const k = 1 - (t - cur.t) / 0.14;
      whip = Math.max(whip, k);
      const side = new THREE.Vector3().subVectors(look, pos).cross(new THREE.Vector3(0, 1, 0)).normalize();
      look.addScaledVector(side, -EASE.in(k) * 2.5);
    }
    if (fxShake > 0) {
      pos.x += noise1(t * 40, 7) * 0.03 * fxShake;
      pos.y += noise1(t * 38, 8) * 0.03 * fxShake;
      look.x += noise1(t * 35, 9) * 0.05 * fxShake;
    }
    const cam = this.stage.camera;
    this.stage.focus = pos.distanceTo(look);
    this.stage.dof = cur.shot?.dof ?? cur.dof ?? 1;
    cam.position.copy(pos);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(look);
    cam.updateProjectionMatrix();
    return { whip };
  }

  /** Fotogramas por segundo de animación (12 = stop-motion "a doses"); 0 = fluido. */
  stop = 0;

  /** Avanza la escena al instante real rt. */
  update(rt: number) {
    const t = this.sceneTime(rt);
    let shake = 0;
    for (const e of this.evs('fx')) {
      if (e.fx === 'shake' && rt >= e.t && rt < e.t + (e.dur || 0.4)) shake = Math.max(shake, (e.amount ?? 1) * (1 - (rt - e.t) / (e.dur || 0.4)));
    }
    this.applySet(t);
    // dos pasadas: la mirada "a cámara" necesita la cámara de ESTE fotograma
    let cam = { whip: 0 };
    for (let pass = 0; pass < 2; pass++) {
      for (const id of Object.keys(this.chars)) {
        const st = this.charState(id, t, rt);
        const c = this.chars[id];
        c.apply(st);
        // "boiling" de stop-motion: cada pose sostenida tiene un temblor mínimo distinto
        const bf = this.stop ? Math.floor(rt * this.stop) : 0;
        const hb = (k: number) => (this.stop ? hash(bf * 7.31 + k + id.charCodeAt(0) * 3.1) - 0.5 : 0);
        c.body.rotation.x = ((st as any).tilt || 0) + hb(1) * 0.012;
        c.body.rotation.z = ((st as any).roll || 0) + hb(2) * 0.012;
        c.body.position.x = hb(3) * 0.004;
      }
      cam = this.applyCamera(t, shake);
    }
    return { t, whip: cam.whip, shake };
  }

  project(p: THREE.Vector3) {
    const v = p.clone().project(this.stage.camera);
    return { x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, behind: v.z > 1 };
  }
}

function lerpAngle(a: number, b: number, k: number) {
  let d = b - a;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return a + d * k;
}
