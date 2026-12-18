import * as THREE from 'three';
import { emissive } from '../materials';
import type { Prop } from '../props/products';
import type { Stage } from '../stage';
import { buildPiso, type SetInstance } from './sets';
import { buildHotel } from './hotel';

// ─────────────────────────────────────────────────────────────────────────────
// PUEBLO — pueblo costero mediterráneo de bloques (de noche), pensado para el
// formato "En este pueblo todos… menos yo". Reúne en un solo set:
//   · el pueblo exterior (desplazado a X = TX): calle, plaza, fuente, iglesia,
//     casas encaladas y terracota, mar con luna, moto y camión de la basura;
//   · el cuarto de Quim (el set "hotel" sin maleta ni cisne, en el origen);
//   · el salón de la vecina (el set "piso", desplazado a X = PX).
// Las anclas del pueblo van con prefijo "t_" y las del salón con "p_".
// ─────────────────────────────────────────────────────────────────────────────

export const TX = -60, PX = 30;

const toy = (color: string, rough = 0.55, glow = 0.18) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  m.emissive = new THREE.Color(color);
  m.emissiveIntensity = glow;
  return m;
};

function rb(w: number, h: number, d: number, m: THREE.Material, cast = true) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.castShadow = cast;
  b.receiveShadow = true;
  return b;
}

function nightSky() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 512;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#0a1230');
  gr.addColorStop(0.6, '#1f2d63');
  gr.addColorStop(1, '#3a3f78');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const WALLS = ['#f4efe6', '#efe3cc', '#e3b48a', '#f6ead2', '#d9e4ea', '#e8c39b', '#f2dcc2', '#cf8c63'];
const SHUT = ['#2f7d5b', '#2a5f8f', '#2f7d5b', '#b4532a', '#2a5f8f'];

function house(w: number, h: number, d: number, seed: number, lit: number[], opts: { roof?: 'tile' | 'flat'; shutter?: string } = {}) {
  const g = new THREE.Group();
  let s = seed * 7919 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const wall = toy(WALLS[seed % WALLS.length], 0.8, 0.12);
  const body = rb(w, h, d, wall);
  body.position.y = h / 2;
  g.add(body);
  // zócalo
  const base = rb(w + 0.04, 0.45, d + 0.04, toy('#b9a58a', 0.9, 0.1), false);
  base.position.y = 0.22;
  g.add(base);
  if ((opts.roof ?? (seed % 3 === 0 ? 'flat' : 'tile')) === 'tile') {
    const rm = toy('#b5532e', 0.7, 0.12);
    for (const sgn of [-1, 1]) {
      const r = rb(w + 0.3, 0.14, d / 2 + 0.35, rm);
      r.position.set(0, h + 0.42, sgn * d / 4);
      r.rotation.x = sgn * 0.42;
      g.add(r);
    }
    const ridge = rb(w + 0.32, 0.6, 0.12, rm, false);
    ridge.position.set(0, h + 0.3, 0);
    g.add(ridge);
  } else {
    const par = toy(WALLS[(seed + 3) % WALLS.length], 0.8, 0.12);
    const p = rb(w + 0.08, 0.35, d + 0.08, par);
    p.position.y = h + 0.17;
    g.add(p);
  }
  // ventanas en la fachada (+z)
  const floors = Math.max(1, Math.floor((h - 0.6) / 1.5));
  const cols = Math.max(1, Math.floor(w / 1.3));
  const litM = emissive('#ffc66b', 1.4);
  const darkM = toy('#273455', 0.3, 0.05);
  const shM = toy(opts.shutter || SHUT[seed % SHUT.length], 0.6, 0.12);
  let k = 0;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + (w / cols) * (c + 0.5);
      const y = 1.2 + f * 1.5 + (f === 0 ? 0.15 : 0);
      if (f === 0 && c === Math.floor(cols / 2) && cols > 1 && rnd() < 0.7) {
        const door = rb(0.62, 1.15, 0.06, toy('#6b4a32', 0.6, 0.1), false);
        door.position.set(x, 0.58, d / 2 + 0.02);
        g.add(door);
        continue;
      }
      const on = lit.includes(k++);
      const win = rb(0.5, 0.72, 0.05, on ? litM : darkM, false);
      win.position.set(x, y, d / 2 + 0.02);
      g.add(win);
      for (const sg of [-1, 1]) {
        const sh = rb(0.24, 0.76, 0.05, shM, false);
        sh.position.set(x + sg * 0.38, y, d / 2 + 0.035);
        g.add(sh);
      }
      if (f > 0 && rnd() < 0.45) {
        const bal = rb(0.85, 0.08, 0.32, toy('#e9e2d6', 0.8, 0.1), false);
        bal.position.set(x, y - 0.42, d / 2 + 0.16);
        g.add(bal);
        const rail = rb(0.85, 0.32, 0.03, toy('#2b2b2b', 0.5, 0.05), false);
        rail.position.set(x, y - 0.24, d / 2 + 0.31);
        g.add(rail);
      }
    }
  }
  return g;
}

function palm(h = 3.2) {
  const g = new THREE.Group();
  const trunkM = toy('#8a6540', 0.9, 0.12);
  for (let i = 0; i < 6; i++) {
    const seg = rb(0.24, h / 6 + 0.02, 0.24, trunkM);
    seg.position.set(Math.sin(i * 0.5) * 0.05, (h / 6) * (i + 0.5), 0);
    g.add(seg);
  }
  const leafM = toy('#3f9a4e', 0.7, 0.15);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const l = rb(1.3, 0.08, 0.32, leafM);
    l.position.set(Math.cos(a) * 0.6, h + 0.05, Math.sin(a) * 0.6);
    l.rotation.y = -a;
    l.rotation.z = -0.35;
    g.add(l);
  }
  return g;
}

function lampPost() {
  const g = new THREE.Group();
  const m = toy('#2a2a2e', 0.5, 0.05);
  const p = rb(0.1, 2.6, 0.1, m);
  p.position.y = 1.3;
  const arm = rb(0.5, 0.08, 0.08, m);
  arm.position.set(0.22, 2.6, 0);
  const bulb = rb(0.26, 0.26, 0.26, emissive('#ffd27a', 2.2), false);
  bulb.position.set(0.44, 2.45, 0);
  g.add(p, arm, bulb);
  return g;
}

function moto(): Prop {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  const red = toy('#d22f2f', 0.35, 0.15);
  const blk = toy('#1d1d20', 0.6, 0.05);
  const body = rb(1.1, 0.32, 0.34, red);
  body.position.y = 0.62;
  const seat = rb(0.5, 0.1, 0.32, blk);
  seat.position.set(-0.15, 0.82, 0);
  inner.add(body, seat);
  for (const x of [-0.45, 0.45]) {
    const w = rb(0.5, 0.5, 0.14, blk);
    w.position.set(x, 0.28, 0);
    inner.add(w);
  }
  const head = rb(0.12, 0.16, 0.16, emissive('#fff4c8', 3), false);
  head.position.set(0.6, 0.85, 0);
  inner.add(head);
  // piloto de bloques con casco
  const rider = toy('#3a3a46', 0.6, 0.12);
  const torso = rb(0.4, 0.5, 0.3, rider);
  torso.position.set(-0.1, 1.15, 0);
  const helm = rb(0.38, 0.38, 0.38, toy('#f2c230', 0.3, 0.2));
  helm.position.set(-0.05, 1.6, 0);
  inner.add(torso, helm);
  // humo
  const smokeM = new THREE.MeshStandardMaterial({ color: '#9aa0aa', transparent: true, opacity: 0.6, roughness: 1 });
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const p = rb(0.25, 0.25, 0.25, smokeM, false);
    p.position.set(-0.7 - i * 0.35, 0.35 + i * 0.08, 0);
    inner.add(p);
    puffs.push(p);
  }
  return {
    group: g, anchors: {},
    controls: {
      x: (v) => { inner.position.x = v; inner.rotation.z = Math.sin(v * 3) * 0.04; for (const [i, p] of puffs.entries()) p.scale.setScalar(0.7 + ((v * 4 + i * 0.3) % 1)); },
      visible: (v) => (g.visible = v > 0.5),
    },
  };
}

function camion(): Prop {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  const green = toy('#3e8a4a', 0.5, 0.15);
  const white = toy('#f2f2ee', 0.5, 0.15);
  const blk = toy('#1d1d20', 0.6, 0.05);
  const box1 = rb(2.6, 1.7, 1.5, green);
  box1.position.set(-0.5, 1.35, 0);
  const cab = rb(1.1, 1.4, 1.5, white);
  cab.position.set(1.4, 1.2, 0);
  const glassM = toy('#2b3f5c', 0.2, 0.1);
  const wind = rb(0.05, 0.6, 1.3, glassM, false);
  wind.position.set(1.96, 1.5, 0);
  inner.add(box1, cab, wind);
  for (const x of [-1.3, 0.2, 1.4]) for (const z of [-0.7, 0.7]) {
    const w = rb(0.6, 0.6, 0.2, blk);
    w.position.set(x, 0.3, z);
    inner.add(w);
  }
  const beacon = rb(0.2, 0.15, 0.2, emissive('#ffa020', 3), false);
  beacon.position.set(1.4, 2.0, 0);
  inner.add(beacon);
  for (const z of [-0.5, 0.5]) {
    const hl = rb(0.06, 0.16, 0.26, emissive('#fff4c8', 3), false);
    hl.position.set(1.97, 0.85, z);
    inner.add(hl);
  }
  return {
    group: g, anchors: {},
    controls: {
      x: (v) => { inner.position.x = v; inner.position.y = Math.abs(Math.sin(v * 5)) * 0.03; },
      visible: (v) => (g.visible = v > 0.5),
    },
  };
}

function gull(): Prop {
  const g = new THREE.Group();
  const white = toy('#f7f7f4', 0.5, 0.2);
  const grey = toy('#9aa3ad', 0.5, 0.15);
  const yellow = toy('#f1b81c', 0.4, 0.2);
  const body = rb(0.42, 0.26, 0.24, white);
  body.position.y = 0.3;
  const head = new THREE.Group();
  head.position.set(0.2, 0.5, 0);
  const hb = rb(0.2, 0.2, 0.18, white);
  head.add(hb);
  const beakU = rb(0.16, 0.04, 0.06, yellow);
  beakU.position.set(0.17, -0.01, 0);
  const beakL = new THREE.Group();
  beakL.position.set(0.1, -0.035, 0);
  const bl = rb(0.14, 0.035, 0.055, yellow);
  bl.position.x = 0.07;
  beakL.add(bl);
  head.add(beakU, beakL);
  for (const z of [-1, 1]) {
    const eye = rb(0.035, 0.035, 0.01, toy('#111', 0.3, 0), false);
    eye.position.set(0.04, 0.04, z * 0.092);
    head.add(eye);
  }
  const wings: THREE.Group[] = [];
  for (const z of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(0, 0.38, z * 0.12);
    const w = rb(0.36, 0.05, 0.3, grey);
    w.position.set(-0.04, 0, z * 0.15);
    wg.add(w);
    g.add(wg);
    wings.push(wg);
  }
  const tail = rb(0.14, 0.06, 0.18, grey);
  tail.position.set(-0.26, 0.34, 0);
  for (const z of [-0.06, 0.06]) {
    const leg = rb(0.03, 0.18, 0.03, yellow);
    leg.position.set(0, 0.09, z);
    g.add(leg);
  }
  g.add(body, head, tail);
  return {
    group: g, anchors: {},
    controls: {
      squawk: (v) => { beakL.rotation.z = -v * 0.7; head.rotation.z = v * 0.35; for (const [i, w] of wings.entries()) w.rotation.x = (i ? -1 : 1) * v * 0.9; },
      visible: (v) => (g.visible = v > 0.5),
    },
  };
}

export function buildPueblo(stage: Stage, opts: any = {}): SetInstance {
  // 1) cuarto de Quim (hotel de noche, sin cosas de hotel)
  const room = buildHotel(stage, { night: true });
  for (const k of ['cisne', 'maleta']) if (room.props[k]) room.props[k].group.visible = false;
  const g = room.group;
  const props: Record<string, Prop> = { ...room.props };
  const anchors: Record<string, THREE.Vector3> = { ...room.anchors };
  const controls: Record<string, (v: number) => void> = { ...room.controls };

  // gaviota en la barandilla del balcón
  const gv = gull();
  gv.group.position.set(-0.05, 1.03, -5.4 / 2 - 1.4);
  gv.group.rotation.y = Math.PI / 2 + 0.5;
  gv.group.scale.setScalar(1.4);
  g.add(gv.group);
  props.gaviota = gv;
  anchors.gaviota = new THREE.Vector3(-0.05, 1.6, -2.7 - 1.4);

  // 2) salón de la vecina (piso), desplazado
  const piso: SetInstance = buildPiso(stage, { night: true });
  piso.group.position.x = PX;
  g.add(piso.group);
  for (const [k, p] of Object.entries(piso.props)) props['p_' + k] = p;
  for (const [k, a] of Object.entries(piso.anchors)) anchors['p_' + k] = a.clone().add(new THREE.Vector3(PX, 0, 0));
  piso.props.aire && (piso.props.aire.group.visible = false);

  // 3) el pueblo
  const town = new THREE.Group();
  town.position.x = TX;
  g.add(town);
  const ground = rb(80, 0.1, 60, toy('#8d8478', 0.95, 0.12), false);
  ground.position.set(0, -0.05, 4);
  town.add(ground);
  // calle adoquinada
  const street = rb(60, 0.02, 3.6, toy('#6f6a63', 0.95, 0.1), false);
  street.position.set(0, 0.01, 0);
  town.add(street);
  for (let i = -14; i <= 14; i++) {
    const line = rb(0.9, 0.02, 0.12, toy('#e8e2cf', 0.8, 0.2), false);
    line.position.set(i * 2, 0.025, 0);
    town.add(line);
  }
  // aceras
  for (const z of [-2.2, 2.2]) {
    const sw = rb(60, 0.14, 0.8, toy('#b7ada0', 0.9, 0.12), false);
    sw.position.set(0, 0.07, z);
    town.add(sw);
  }
  // casas: fila norte (miran a +z) y fila sur (miran a -z)
  let seed = 1;
  let x = -26;
  while (x < 26) {
    const w = 2.6 + ((seed * 37) % 15) / 10;
    if (Math.abs(x + w / 2) < 3.2) { x = 3.2; continue; } // hueco de la plaza
    const h = 3.4 + ((seed * 53) % 30) / 10;
    const hN = house(w, h, 4, seed, [seed % 3, (seed + 2) % 5]);
    hN.position.set(x + w / 2, 0, -4.7);
    town.add(hN);
    seed++;
    x += w + 0.04;
  }
  x = -26;
  while (x < 26) {
    const w = 2.6 + ((seed * 37) % 15) / 10;
    const h = 3.4 + ((seed * 53) % 30) / 10;
    const hS = house(w, h, 4, seed, [1, (seed + 1) % 4]);
    hS.position.set(x + w / 2, 0, 4.7);
    hS.rotation.y = Math.PI;
    town.add(hS);
    seed++;
    x += w + 0.04;
  }
  // casa de Quim (fila sur, frente a la plaza): ventana con persiana naranja
  const qh = house(3.4, 4.6, 4, 2, [0, 1, 2, 3], { roof: 'tile', shutter: '#ff6a1f' });
  qh.position.set(0.0, 0, 4.72);
  qh.rotation.y = Math.PI;
  qh.scale.set(1.0, 1.0, 1.02);
  town.add(qh);
  anchors.t_casa = new THREE.Vector3(TX, 2.6, 2.6);
  // plaza con fuente, bancos y palmeras (en el hueco norte)
  const plaza = rb(6.4, 0.05, 6, toy('#c9b79b', 0.9, 0.12), false);
  plaza.position.set(0, 0.03, -5.2);
  town.add(plaza);
  const fb = rb(1.8, 0.5, 1.8, toy('#d9cfbf', 0.8, 0.12));
  fb.position.set(0, 0.25, -5.2);
  const water = rb(1.5, 0.05, 1.5, emissive('#4aa8e0', 0.7), false);
  water.position.set(0, 0.48, -5.2);
  const col = rb(0.3, 1.1, 0.3, toy('#d9cfbf', 0.8, 0.12));
  col.position.set(0, 1.0, -5.2);
  const top = rb(0.8, 0.15, 0.8, toy('#d9cfbf', 0.8, 0.12));
  top.position.set(0, 1.6, -5.2);
  town.add(fb, water, col, top);
  const benchM = toy('#7a5235', 0.8, 0.12);
  const bench = new THREE.Group();
  const bs = rb(1.6, 0.1, 0.45, benchM);
  bs.position.y = 0.45;
  const bb = rb(1.6, 0.45, 0.08, benchM);
  bb.position.set(0, 0.72, -0.2);
  bench.add(bs, bb);
  for (const sx of [-0.7, 0.7]) {
    const lg = rb(0.1, 0.45, 0.4, toy('#2a2a2e', 0.5, 0.05));
    lg.position.set(sx, 0.22, 0);
    bench.add(lg);
  }
  bench.position.set(2.2, 0, -6.6);
  bench.rotation.y = -0.5;
  town.add(bench);
  anchors.t_banco = new THREE.Vector3(TX + 2.2, 0, -6.6);
  for (const [px, pz] of [[-2.6, -3.2], [2.6, -3.2], [-2.6, -7.4]]) {
    const p = palm(3.4);
    p.position.set(px, 0, pz);
    town.add(p);
  }
  for (const lx of [-9, -3.5, 4, 10, 16, -15]) {
    const l = lampPost();
    l.position.set(lx, 0, 2.0);
    l.rotation.y = Math.PI / 2;
    town.add(l);
  }
  // iglesia con campanario detrás de la plaza
  const ch = house(5, 6.5, 5, 6, [], { roof: 'tile' });
  ch.position.set(0, 0, -11);
  town.add(ch);
  const tower = rb(1.8, 9.5, 1.8, toy('#efe3cc', 0.8, 0.12));
  tower.position.set(3.2, 4.75, -10);
  const bellW = rb(0.7, 1.0, 0.05, toy('#273455', 0.3, 0.05), false);
  bellW.position.set(3.2, 8.4, -9.08);
  const cupola = rb(2.0, 0.9, 2.0, toy('#3d7fae', 0.4, 0.15));
  cupola.position.set(3.2, 9.9, -10);
  const cross = rb(0.12, 0.8, 0.12, toy('#2a2a2e', 0.4, 0.05));
  cross.position.set(3.2, 10.7, -10);
  town.add(tower, bellW, cupola, cross);
  // mar con luna
  const sea = rb(160, 0.1, 80, toy('#1b3a6b', 0.25, 0.2), false);
  sea.position.set(0, -0.5, -60);
  town.add(sea);
  const moonM = new THREE.MeshBasicMaterial({ color: '#fff6d8', toneMapped: false });
  const moon = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 1), moonM);
  moon.position.set(-14, 22, -75);
  town.add(moon);
  const refl = rb(1.6, 0.02, 30, new THREE.MeshBasicMaterial({ color: '#c9d7ff', transparent: true, opacity: 0.35, toneMapped: false }), false);
  refl.position.set(-12, -0.43, -50);
  town.add(refl);
  // estrellas
  const starM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  let ss = 5;
  const r2 = () => ((ss = (ss * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), starM);
    st.position.set((r2() - 0.5) * 140, 8 + r2() * 40, -70 - r2() * 8);
    town.add(st);
  }
  // moto y camión (recorren la calle por el carril cercano)
  const mt = moto();
  mt.group.position.set(0, 0, 0.8);
  town.add(mt.group);
  props.moto = mt;
  const cm = camion();
  cm.group.position.set(0, 0, -0.9);
  town.add(cm.group);
  props.camion = cm;
  anchors.t_calle = new THREE.Vector3(TX, 1.0, 0);
  anchors.t_plaza = new THREE.Vector3(TX, 1.0, -5.2);

  // luz de luna sólo para el pueblo (se enciende con controls.town)
  const moonL = new THREE.DirectionalLight('#b8c8ff', 0);
  moonL.position.set(TX - 8, 14, 10);
  moonL.target.position.set(TX, 0, -2);
  g.add(moonL, moonL.target);
  const warm = new THREE.PointLight('#ffb35a', 0, 14, 1.6);
  warm.position.set(TX + 0.5, 3.0, 1.2);
  g.add(warm);
  const sky = nightSky();
  const roomBg = new THREE.Color('#1a1410');
  controls.town = (v) => {
    moonL.intensity = 2.4 * v;
    warm.intensity = 14 * v;
    stage.scene.background = v > 0.5 ? sky : roomBg;
    stage.scene.fog = v > 0.5 ? new THREE.Fog('#26336b', 30, 95) : null;
  };
  controls.town(opts.town ? 1 : 0);
  // el piso reinicia la luz clave: la devolvemos al cuarto
  stage.key.position.set(-1.5, 5.5, 4.5);
  stage.key.target.position.set(0, 0.8, -0.5);
  return { group: g, props, anchors, controls };
}
