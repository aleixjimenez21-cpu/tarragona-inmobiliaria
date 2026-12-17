import * as THREE from 'three';
import { aluminium, glass, matte, vinyl, flat, PALETTE, emissive } from '../materials';

// ─────────────────────────────────────────────────────────────────────────────
// Biblioteca de objetos y productos. Cada prop devuelve un Group y un
// diccionario de "controles" animables desde el episodio (0..1).
// ─────────────────────────────────────────────────────────────────────────────

export interface Prop {
  group: THREE.Group;
  controls: Record<string, (v: number) => void>;
  anchors: Record<string, THREE.Object3D>;
}

function rbox(w: number, h: number, d: number, mat: THREE.Material, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

/** Textura de lamas de persiana. */
let slatTex: THREE.CanvasTexture | null = null;
function slats(color: string) {
  if (!slatTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.5, '#e2e2e2');
    grd.addColorStop(0.8, '#a8a8a8');
    grd.addColorStop(0.86, '#3a3a3a');
    grd.addColorStop(0.92, '#6a6a6a');
    grd.addColorStop(1, '#f4f4f4');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    slatTex = new THREE.CanvasTexture(c);
    slatTex.wrapS = slatTex.wrapT = THREE.RepeatWrapping;
    slatTex.colorSpace = THREE.SRGBColorSpace;
  }
  const t = slatTex.clone();
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.55, metalness: 0.15 });
}

/**
 * Ventana corredera de aluminio de 2 hojas + persiana enrollable + cajón + cinta.
 * Controles: persiana (0 subida … 1 bajada), open (desliza hoja), strap (0 rota … 1 entera),
 * shake (vibración del conjunto), slatsFall (lamas cayéndose 0..1).
 */
export function slidingWindow(opts: { w?: number; h?: number; frame?: string; slat?: string; old?: boolean } = {}): Prop {
  const W = opts.w ?? 1.6, H = opts.h ?? 1.35;
  const g = new THREE.Group();
  const frameMat = aluminium(opts.frame ?? PALETTE.alu, opts.old ? 0.45 : 0.25);
  const prof = 0.055;
  // marco perimetral
  const top = rbox(W + prof * 2, prof, 0.1, frameMat);
  top.position.y = H / 2 + prof / 2;
  const bot = rbox(W + prof * 2, prof, 0.12, frameMat);
  bot.position.y = -H / 2 - prof / 2;
  const l = rbox(prof, H, 0.1, frameMat);
  l.position.x = -W / 2 - prof / 2;
  const r = rbox(prof, H, 0.1, frameMat);
  r.position.x = W / 2 + prof / 2;
  g.add(top, bot, l, r);
  // hojas
  const sashes: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const s = new THREE.Group();
    const sw = W / 2 + 0.03;
    const p = 0.045;
    const parts = [
      [sw, p, 0, H / 2 - p / 2],
      [sw, p, 0, -H / 2 + p / 2],
      [p, H, -sw / 2 + p / 2, 0],
      [p, H, sw / 2 - p / 2, 0],
    ];
    for (const [w, h, x, y] of parts) {
      const m = rbox(w, h, 0.035, frameMat);
      m.position.set(x, y, 0);
      s.add(m);
    }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(sw - p * 2, H - p * 2), glass());
    gl.renderOrder = 2;
    s.add(gl);
    // tirador
    const hdl = rbox(0.018, 0.12, 0.03, aluminium('#8d939b', 0.3));
    hdl.position.set(i === 0 ? sw / 2 - 0.05 : -sw / 2 + 0.05, 0, 0.03);
    s.add(hdl);
    s.position.set(i === 0 ? -W / 4 : W / 4, 0, i === 0 ? 0.022 : -0.022);
    g.add(s);
    sashes.push(s);
  }
  // persiana (exterior, detrás del cristal)
  const slatColor = opts.slat ?? (opts.old ? '#cbb68c' : '#dfe3e8');
  const blindMat = slats(slatColor);
  const blind = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 1, 0.025), blindMat);
  blind.castShadow = true;
  const blindG = new THREE.Group();
  blindG.position.set(0, H / 2, -0.09);
  blindG.add(blind);
  g.add(blindG);
  // cajón de persiana (interior, encima)
  const box = rbox(W + 0.3, 0.26, 0.24, matte(opts.old ? '#efe6d2' : '#f6f2ea', 0.7));
  box.position.set(0, H / 2 + prof + 0.13, 0.02);
  g.add(box);
  const lid = rbox(W + 0.32, 0.012, 0.25, matte('#e5dccb'));
  lid.position.set(0, H / 2 + prof + 0.005, 0.02);
  g.add(lid);
  // cinta + recogedor
  const strapX = W / 2 + 0.22;
  const recog = rbox(0.08, 0.2, 0.05, vinyl('#f1efe9', 0.4));
  recog.position.set(strapX, -0.05, 0.03);
  g.add(recog);
  const recogPlate = rbox(0.06, 0.03, 0.01, vinyl('#cfcac0', 0.4));
  recogPlate.position.set(strapX, -0.12, 0.057);
  g.add(recogPlate);
  const strapTopY = H / 2 + prof + 0.02;
  const strapLen = strapTopY - 0.05;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.006), matte('#8f8574', 0.9));
  strap.castShadow = true;
  const strapG = new THREE.Group();
  strapG.position.set(strapX, strapTopY, 0.04);
  strapG.add(strap);
  g.add(strapG);
  // trozo de cinta colgando (cuando se rompe)
  const stub = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1, 0.004), matte('#bfb7a6', 0.9));
  const stubG = new THREE.Group();
  stubG.position.set(strapX, 0.05, 0.045);
  stubG.add(stub);
  stubG.visible = false;
  g.add(stubG);
  // lamas que caen (gag)
  const fallers: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W * (0.25 + (i % 3) * 0.08), 0.045, 0.02), blindMat);
    m.visible = false;
    m.castShadow = true;
    g.add(m);
    fallers.push(m);
  }

  const setBlind = (v: number) => {
    const h = Math.max(0.001, v * H);
    blind.scale.y = h;
    blind.position.y = -h / 2;
    const t = blindMat.map!;
    t.repeat.set(1, h / 0.045);
  };
  setBlind(0);
  const setStrap = (v: number) => {
    const len = Math.max(0.001, strapLen * v);
    strap.scale.y = len;
    strap.position.y = -len / 2;
    stubG.visible = v < 0.98;
    stub.scale.y = 0.12;
    stub.position.y = 0.06;
  };
  setStrap(1);
  const anchors: Record<string, THREE.Object3D> = {};
  const aStrap = new THREE.Object3D();
  aStrap.position.set(strapX, 0.35, 0.06);
  g.add(aStrap);
  anchors.strap = aStrap;
  const aCenter = new THREE.Object3D();
  g.add(aCenter);
  anchors.center = aCenter;

  return {
    group: g,
    anchors,
    controls: {
      persiana: setBlind,
      open: (v) => {
        sashes[0].position.x = -W / 4 + v * (W / 2 - 0.04);
      },
      strap: setStrap,
      shake: (v) => {
        g.rotation.z = Math.sin(v * 60) * 0.004 * (v > 0 && v < 1 ? 1 : 0);
      },
      slatsFall: (v) => {
        fallers.forEach((m, i) => {
          const d = i * 0.06;
          const k = Math.max(0, Math.min(1, (v - d) / (1 - d * 0.9)));
          m.visible = v > d && v < 1.01 && k < 1;
          const x = ((i * 37) % 10) / 10 - 0.5;
          m.position.set(x * W * 0.7, H / 2 - 0.1 - k * k * 2.8, 0.06 + k * 0.6);
          m.rotation.set(k * (2 + i), k * i * 0.7, k * (i % 2 ? 3 : -3));
        });
      },
    },
  };
}

/** Aire acondicionado split (pared). Controles: on (0/1), flow (intensidad del aire visible). */
export function acSplit(): Prop {
  const g = new THREE.Group();
  const body = rbox(0.9, 0.3, 0.22, vinyl('#f7f7f5', 0.35));
  g.add(body);
  const front = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.72, 6, 16), vinyl('#ffffff', 0.3));
  front.rotation.z = Math.PI / 2;
  front.scale.set(1, 1, 0.9);
  front.position.set(0, -0.03, 0.07);
  g.add(front);
  const vent = rbox(0.78, 0.03, 0.05, vinyl('#d6d6d2', 0.4));
  vent.position.set(0, -0.14, 0.1);
  vent.rotation.x = 0.4;
  g.add(vent);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), emissive('#59ff9c', 2));
  led.position.set(0.32, -0.05, 0.172);
  g.add(led);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.035), emissive('#7fd3ff', 1.5));
  disp.position.set(0.2, -0.04, 0.171);
  g.add(disp);
  // corrientes de aire frío (cintas translúcidas)
  const flows: THREE.Mesh[] = [];
  const flowMat = new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.3 + i * 0.15, -0.16, 0.12),
      new THREE.Vector3(-0.32 + i * 0.16, -0.5, 0.5),
      new THREE.Vector3(-0.35 + i * 0.17, -0.95, 0.9),
      new THREE.Vector3(-0.38 + i * 0.18, -1.4, 1.2),
    ]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 6), flowMat);
    g.add(m);
    flows.push(m);
  }
  return {
    group: g,
    anchors: {},
    controls: {
      on: (v) => {
        led.visible = v > 0.5;
        disp.visible = v > 0.5;
        vent.rotation.x = 0.1 + v * 0.5;
      },
      flow: (v) => {
        flowMat.opacity = 0.35 * v;
      },
    },
  };
}

export function sofa(color = '#5B7F95'): Prop {
  const g = new THREE.Group();
  const m = vinyl(color, 0.85);
  const base = rbox(2.0, 0.38, 0.85, m);
  base.position.y = 0.25;
  g.add(base);
  for (const x of [-0.5, 0.5]) {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.7, 6, 16), m);
    c.rotation.z = Math.PI / 2;
    c.scale.set(1, 1, 3);
    c.position.set(x, 0.5, 0.05);
    c.castShadow = true;
    g.add(c);
  }
  const back = rbox(2.0, 0.55, 0.22, m);
  back.position.set(0, 0.62, -0.33);
  g.add(back);
  for (const x of [-1.02, 1.02]) {
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.6, 6, 16), m);
    a.rotation.x = Math.PI / 2;
    a.position.set(x, 0.55, 0);
    a.castShadow = true;
    g.add(a);
  }
  const cushion = rbox(0.38, 0.32, 0.12, vinyl(PALETTE.signal, 0.9));
  cushion.position.set(-0.7, 0.72, -0.18);
  cushion.rotation.set(-0.2, 0.3, 0.1);
  g.add(cushion);
  const sit = new THREE.Object3D();
  sit.position.set(0, 0.22, 0.1);
  g.add(sit);
  return { group: g, anchors: { sit }, controls: {} };
}

export function tv(): Prop {
  const g = new THREE.Group();
  const stand = rbox(1.4, 0.45, 0.4, matte('#6e4b33', 0.6));
  stand.position.y = 0.225;
  g.add(stand);
  const screen = rbox(1.15, 0.66, 0.04, vinyl('#111', 0.2));
  screen.position.set(0, 0.85, 0);
  g.add(screen);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.61), new THREE.MeshStandardMaterial({ color: '#0d0f12', emissive: '#4aa3ff', emissiveIntensity: 0 }));
  disp.position.set(0, 0.85, 0.021);
  g.add(disp);
  return {
    group: g,
    anchors: {},
    controls: { on: (v) => ((disp.material as THREE.MeshStandardMaterial).emissiveIntensity = v * 0.8) },
  };
}

export function plant(): Prop {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 20), vinyl(PALETTE.terracotta, 0.7));
  pot.position.y = 0.16;
  pot.castShadow = true;
  g.add(pot);
  const leafMat = vinyl('#4f8a3c', 0.6);
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), leafMat);
    leaf.scale.set(0.35, 1.3, 0.12);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.1, 0.55 + (i % 3) * 0.08, Math.sin(a) * 0.1);
    leaf.rotation.set(Math.sin(a) * 0.6, -a, Math.cos(a) * 0.6);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return { group: g, anchors: {}, controls: {} };
}

export function frame(color = PALETTE.sea): Prop {
  const g = new THREE.Group();
  const f = rbox(0.6, 0.45, 0.03, vinyl('#3a2a1f', 0.6));
  g.add(f);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.37), matte(color, 0.9));
  art.position.z = 0.016;
  g.add(art);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), flat(PALETTE.butter));
  sun.position.set(0.12, 0.06, 0.018);
  g.add(sun);
  return { group: g, anchors: {}, controls: {} };
}

export function ceilingLamp(): Prop {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 6), flat('#222'));
  cord.position.y = -0.3;
  g.add(cord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 24, 1, true), vinyl(PALETTE.butter, 0.5));
  (shade.material as THREE.Material).side = THREE.DoubleSide;
  shade.position.y = -0.65;
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), emissive('#fff2c4', 3));
  bulb.position.y = -0.72;
  g.add(bulb);
  return { group: g, anchors: {}, controls: { on: (v) => ((bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = v * 3) } };
}

export function fridge(): Prop {
  const g = new THREE.Group();
  const b = rbox(0.7, 1.85, 0.65, vinyl('#eef0f0', 0.35));
  b.position.y = 0.925;
  g.add(b);
  const line = rbox(0.7, 0.01, 0.01, flat('#bbb'));
  line.position.set(0, 1.25, 0.33);
  g.add(line);
  for (const y of [1.45, 0.9]) {
    const h = rbox(0.03, 0.3, 0.04, aluminium());
    h.position.set(0.28, y, 0.34);
    g.add(h);
  }
  // imanes
  const cols = [PALETTE.signal, PALETTE.sea, PALETTE.butter];
  cols.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), flat(c));
    m.position.set(-0.15 + i * 0.1, 1.55 - (i % 2) * 0.1, 0.326);
    g.add(m);
  });
  return { group: g, anchors: {}, controls: {} };
}

export function counter(len = 2.4): Prop {
  const g = new THREE.Group();
  const base = rbox(len, 0.86, 0.6, matte('#3a5a78', 0.6));
  base.position.y = 0.43;
  g.add(base);
  const top = rbox(len + 0.04, 0.04, 0.64, matte('#efe9e0', 0.35));
  top.position.y = 0.88;
  g.add(top);
  for (let i = 0; i < Math.floor(len / 0.6); i++) {
    const h = rbox(0.12, 0.015, 0.02, aluminium());
    h.position.set(-len / 2 + 0.3 + i * 0.6, 0.78, 0.31);
    g.add(h);
  }
  // cafetera italiana (icono doméstico)
  const pot = new THREE.Group();
  const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8), aluminium('#cfd3d8', 0.3));
  lo.position.y = 0.05;
  const hi = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.1, 8), aluminium('#cfd3d8', 0.3));
  hi.position.y = 0.15;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), vinyl('#111', 0.5));
  knob.position.y = 0.21;
  pot.add(lo, hi, knob);
  pot.position.set(len / 2 - 0.4, 0.9, 0);
  g.add(pot);
  return { group: g, anchors: {}, controls: {} };
}

/** Termostato / mando de aire con display. */
export function thermostat(): Prop {
  const g = new THREE.Group();
  const b = rbox(0.12, 0.12, 0.025, vinyl('#fafafa', 0.3));
  g.add(b);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.05), emissive('#7fd3ff', 1.2));
  d.position.z = 0.0135;
  g.add(d);
  return { group: g, anchors: {}, controls: {} };
}
