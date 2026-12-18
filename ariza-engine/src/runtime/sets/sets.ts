import * as THREE from 'three';
import { matte, tileTexture, texturedMatte, woodTexture, vinyl, PALETTE, aluminium, flat, emissive } from '../materials';
import { slidingWindow, acSplit, sofa, tv, plant, frame, ceilingLamp, fridge, counter, thermostat, Prop } from '../props/products';
import type { Stage } from '../stage';
import { buildHotel } from './hotel';
import { buildPueblo } from './pueblo';

// ─────────────────────────────────────────────────────────────────────────────
// Biblioteca de escenarios. Cada set expone: props controlables, anclas con
// nombre (posiciones de cámara/personajes) y su propia iluminación.
// ─────────────────────────────────────────────────────────────────────────────

export interface SetInstance {
  group: THREE.Group;
  props: Record<string, Prop>;
  anchors: Record<string, THREE.Vector3>;
  controls: Record<string, (v: number) => void>;
}

function box(w: number, h: number, d: number, m: THREE.Material, cast = false) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.receiveShadow = true;
  b.castShadow = cast;
  return b;
}

/** Fachada mediterránea pintada (vista desde la ventana). */
function facadeTexture(seed = 3, night = false) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d')!;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sky = g.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, night ? '#14213d' : '#7cc3ff');
  sky.addColorStop(1, night ? '#3b3f6b' : '#d8f0ff');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 1024);
  const cols = ['#f1d9b5', '#e8c39e', '#f4e4c8', '#e9b98f', '#dfe3e6'];
  let x = -40;
  while (x < 1024) {
    const bw = 260 + rnd() * 220;
    const top = 60 + rnd() * 160;
    g.fillStyle = cols[Math.floor(rnd() * cols.length)];
    g.fillRect(x, top, bw, 1024 - top);
    // ventanas con persianas a distintas alturas (muy España)
    for (let wy = top + 50; wy < 1000; wy += 150) {
      for (let wx = x + 30; wx < x + bw - 70; wx += 110) {
        g.fillStyle = '#2c3440';
        g.fillRect(wx, wy, 60, 85);
        const lvl = rnd();
        g.fillStyle = '#d8cfbd';
        g.fillRect(wx, wy, 60, 85 * lvl);
        g.strokeStyle = 'rgba(0,0,0,0.15)';
        for (let ly = wy; ly < wy + 85 * lvl; ly += 6) {
          g.beginPath();
          g.moveTo(wx, ly);
          g.lineTo(wx + 60, ly);
          g.stroke();
        }
        if (rnd() > 0.55) {
          // balcón
          g.fillStyle = '#3d3d3d';
          g.fillRect(wx - 8, wy + 85, 76, 6);
          for (let bx = wx - 6; bx < wx + 68; bx += 8) g.fillRect(bx, wy + 62, 2, 25);
        }
        if (rnd() > 0.8) {
          // toldo
          g.fillStyle = rnd() > 0.5 ? '#2f7d4f' : '#c8553d';
          g.beginPath();
          g.moveTo(wx - 8, wy - 6);
          g.lineTo(wx + 68, wy - 6);
          g.lineTo(wx + 74, wy + 26);
          g.lineTo(wx - 14, wy + 26);
          g.fill();
        }
        if (rnd() > 0.85) {
          // aire acondicionado
          g.fillStyle = '#f0f0f0';
          g.fillRect(wx + 64, wy + 40, 34, 26);
        }
      }
    }
    x += bw + 4;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── PISO: salón + cocina abiertos. El escenario base del universo. ─────────
export function buildPiso(stage: Stage, opts: any = {}): SetInstance {
  const g = new THREE.Group();
  const props: Record<string, Prop> = {};
  const anchors: Record<string, THREE.Vector3> = {};
  const controls: Record<string, (v: number) => void> = {};
  const wallMat = matte(opts.wall || '#E9C9A0', 0.92);
  const RW = 6.4, RD = 6, RH = 2.7;

  // Suelo de terrazo / hidráulico
  const floorTex = tileTexture('#e6dccb', '#b9a78f', '#d9cdb9', 10, 'hydraulic');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), texturedMatte(floorTex, [3.2, 3], 0.55));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  // Paredes
  const back = box(RW, RH, 0.1, wallMat);
  back.position.set(0, RH / 2, -RD / 2);
  const left = box(0.1, RH, RD, matte('#E4BF93', 0.92));
  left.position.set(-RW / 2, RH / 2, 0);
  const right = box(0.1, RH, RD, matte('#E4BF93', 0.92));
  right.position.set(RW / 2, RH / 2, 0);
  const ceil = box(RW, 0.1, RD, matte('#f7f1e6'));
  ceil.position.set(0, RH, 0);
  g.add(back, left, right, ceil);
  // Zócalo bicolor (firma visual del piso Ariza) + rodapié
  const zMat = matte('#3F6E6B', 0.85);
  for (const [w, x, z, ry] of [[RW, 0, -RD / 2 + 0.055, 0], [RD, -RW / 2 + 0.055, 0, Math.PI / 2], [RD, RW / 2 - 0.055, 0, Math.PI / 2]] as [number, number, number, number][]) {
    const zc = box(w, 0.95, 0.012, zMat);
    zc.position.set(x, 0.475, z);
    zc.rotation.y = ry;
    g.add(zc);
    const rail = box(w, 0.035, 0.03, matte('#2c4f4c', 0.6));
    rail.position.set(x, 0.96, z);
    rail.rotation.y = ry;
    g.add(rail);
  }
  // Calendario del taller (guiño de marca) y reloj
  const cal = new THREE.Group();
  const calC = document.createElement('canvas');
  calC.width = 256; calC.height = 360;
  const cg = calC.getContext('2d')!;
  cg.fillStyle = '#fffdf8'; cg.fillRect(0, 0, 256, 360);
  cg.fillStyle = '#FF5A1F'; cg.fillRect(0, 0, 256, 110);
  cg.fillStyle = '#fff'; cg.font = 'bold 44px sans-serif'; cg.textAlign = 'center'; cg.fillText('ARIZA', 128, 62);
  cg.font = 'bold 18px sans-serif'; cg.fillText('DESDE 1977', 128, 92);
  cg.fillStyle = '#333';
  for (let i = 0; i < 35; i++) cg.fillRect(20 + (i % 7) * 32, 140 + Math.floor(i / 7) * 40, 22, 22);
  const calTex = new THREE.CanvasTexture(calC); calTex.colorSpace = THREE.SRGBColorSpace;
  const calM = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.45), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.9 }));
  cal.add(calM);
  cal.position.set(-RW / 2 + 0.07, 1.55, 1.0);
  cal.rotation.y = Math.PI / 2;
  g.add(cal);
  const clock = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 32), vinyl('#fafafa', 0.4));
  face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 32), vinyl('#FF5A1F', 0.4));
  const h1 = box(0.012, 0.1, 0.005, flat('#111')); h1.position.set(0, 0.045, 0.02); h1.rotation.z = -0.5;
  const h2 = box(0.01, 0.14, 0.005, flat('#111')); h2.position.set(0.03, 0.0, 0.021); h2.rotation.z = -2.2;
  clock.add(face, rim, h1, h2);
  clock.position.set(1.0, 2.2, -RD / 2 + 0.08);
  g.add(clock);

  // Hueco + ventana (el producto protagonista)
  const win = slidingWindow({ w: 1.7, h: 1.4, frame: opts.frame || PALETTE.alu, old: !!opts.oldWindow });
  win.group.position.set(-0.6, 1.62, -RD / 2 + 0.06);
  g.add(win.group);
  props.ventana = win;
  // reveal del hueco
  const rvMat = matte('#e9dcc6');
  for (const [w, h, x, y] of [[1.9, 0.06, -0.6, 1.62 + 0.79], [1.9, 0.06, -0.6, 1.62 - 0.79], [0.06, 1.6, -0.6 - 0.93, 1.62], [0.06, 1.6, -0.6 + 0.93, 1.62]]) {
    const rv = box(w, h, 0.3, rvMat);
    rv.position.set(x, y, -RD / 2 - 0.1);
    g.add(rv);
  }
  // vista exterior
  const view = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: facadeTexture(5, !!opts.night), toneMapped: false }));
  view.position.set(-0.6, 2.4, -RD / 2 - 4);
  g.add(view);
  // luz que entra por la ventana
  const sun = new THREE.SpotLight('#ffe2b0', opts.night ? 0 : 9, 12, 0.6, 0.7, 1.2);
  sun.position.set(-0.6, 3.2, -RD / 2 - 2.5);
  sun.target.position.set(-0.2, 0, 0.5);
  g.add(sun, sun.target);
  // hueco (recorte visual de la pared para ver la vista) — pared en 4 piezas
  back.visible = false;
  const wx0 = -0.6 - 0.9, wx1 = -0.6 + 0.9, wy0 = 1.62 - 0.76, wy1 = 1.62 + 0.76;
  const pieces: [number, number, number, number][] = [
    [-RW / 2, wx0, 0, RH],
    [wx1, RW / 2, 0, RH],
    [wx0, wx1, 0, wy0],
    [wx0, wx1, wy1, RH],
  ];
  for (const [x0, x1, y0, y1] of pieces) {
    const p = box(x1 - x0, y1 - y0, 0.1, wallMat);
    p.position.set((x0 + x1) / 2, (y0 + y1) / 2, -RD / 2);
    g.add(p);
  }

  // Aire acondicionado sobre la ventana, a la derecha
  const ac = acSplit();
  ac.group.position.set(1.55, 2.25, -RD / 2 + 0.17);
  g.add(ac.group);
  props.aire = ac;
  const th = thermostat();
  th.group.position.set(1.05, 1.35, -RD / 2 + 0.07);
  g.add(th.group);

  // Sofá, TV, planta, cuadro
  const sf = sofa('#5B7F95');
  sf.group.position.set(-1.9, 0, -0.2);
  sf.group.rotation.y = Math.PI / 2;
  g.add(sf.group);
  props.sofa = sf;
  const t = tv();
  t.group.position.set(2.85, 0, 0.3);
  t.group.rotation.y = -Math.PI / 2;
  g.add(t.group);
  props.tv = t;
  const pl = plant();
  pl.group.position.set(2.55, 0, -RD / 2 + 0.45);
  g.add(pl.group);
  const fr = frame(PALETTE.sea);
  fr.group.position.set(-RW / 2 + 0.06, 1.6, -0.2);
  fr.group.rotation.y = Math.PI / 2;
  g.add(fr.group);
  const fr2 = frame(PALETTE.terracotta);
  fr2.group.position.set(2.1, 1.65, -RD / 2 + 0.07);
  fr2.group.scale.setScalar(0.8);
  g.add(fr2.group);
  const lamp = ceilingLamp();
  lamp.group.position.set(0.2, RH, 0.4);
  g.add(lamp.group);
  props.lampara = lamp;
  // alfombra
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), matte('#d8b27a', 1));
  rug.rotation.x = -Math.PI / 2;
  rug.scale.set(1.3, 1, 1);
  rug.position.set(-0.3, 0.006, 0.3);
  rug.receiveShadow = true;
  g.add(rug);
  // mesa baja
  const tableTop = box(0.9, 0.05, 0.55, texturedMatte(woodTexture(), [1, 0.4], 0.5), true);
  tableTop.position.set(-0.85, 0.42, 0.1);
  g.add(tableTop);
  for (const [x, z] of [[-1.25, -0.12], [-0.45, -0.12], [-1.25, 0.32], [-0.45, 0.32]]) {
    const leg = box(0.04, 0.4, 0.04, matte('#3a2a1f'), true);
    leg.position.set(x, 0.2, z);
    g.add(leg);
  }
  // puerta del pasillo (derecha, fondo)
  const door = box(0.85, 2.05, 0.05, matte('#f6f1e8', 0.6), true);
  door.position.set(RW / 2 - 0.06, 1.025, -1.7);
  door.rotation.y = -Math.PI / 2;
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), aluminium('#c9a94e', 0.3));
  knob.position.set(RW / 2 - 0.1, 1.0, -1.38);
  g.add(knob);

  // ── COCINA (zona separada en x+12, para cortes de "otra habitación") ──
  const k = new THREE.Group();
  k.position.set(12, 0, 0);
  g.add(k);
  const kfloor = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), texturedMatte(tileTexture('#f2efe9', '#2d3a4a', '#cfcac2', 8, 'check'), [3, 3], 0.4));
  kfloor.rotation.x = -Math.PI / 2;
  kfloor.receiveShadow = true;
  k.add(kfloor);
  const kwall = new THREE.Mesh(new THREE.PlaneGeometry(5, RH), texturedMatte(tileTexture('#f7f4ee', '#f7f4ee', '#d6d0c6', 12, 'plain'), [3, 1.6], 0.3));
  kwall.position.set(0, RH / 2, -1.6);
  kwall.receiveShadow = true;
  k.add(kwall);
  const kside = box(0.1, RH, 5, matte('#f3e7d4'));
  kside.position.set(-2.5, RH / 2, 0);
  k.add(kside);
  const ct = counter(2.6);
  ct.group.position.set(0.1, 0, -1.28);
  k.add(ct.group);
  const fz = fridge();
  fz.group.position.set(-1.9, 0, -1.22);
  k.add(fz.group);
  const kceil = box(5, 0.1, 5, matte('#f7f1e6'));
  kceil.position.set(0, RH, 0);
  k.add(kceil);
  const kl = new THREE.PointLight('#fff1d6', 6, 6, 1.5);
  kl.position.set(0, 2.4, 0.5);
  k.add(kl);
  const kwin = slidingWindow({ w: 1.0, h: 0.9 });
  kwin.group.position.set(1.4, 1.6, -1.55);
  kwin.controls.persiana(0.35);
  k.add(kwin.group);
  const kview = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: facadeTexture(11, !!opts.night), toneMapped: false }));
  kview.position.set(1.4, 2, -3);
  k.add(kview);
  const kwallPieces = [[-2.5, 0.85, 0, RH], [1.95, 2.5, 0, RH], [0.85, 1.95, 0, 1.12], [0.85, 1.95, 2.08, RH]];
  kwall.visible = false;
  const ktile = tileTexture('#f7f4ee', '#f7f4ee', '#d6d0c6', 12, 'plain');
  for (const [x0, x1, y0, y1] of kwallPieces) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), texturedMatte(ktile, [(x1 - x0) * 0.6, (y1 - y0) * 0.6], 0.3));
    p.position.set((x0 + x1) / 2, (y0 + y1) / 2, -1.6);
    p.receiveShadow = true;
    k.add(p);
  }

  anchors.window = new THREE.Vector3(-0.6, 1.5, -RD / 2 + 0.1);
  anchors.strap = new THREE.Vector3(-0.6 + 0.85 + 0.22, 1.2, -RD / 2 + 0.1);
  anchors.ac = new THREE.Vector3(1.55, 2.25, -RD / 2 + 0.2);
  anchors.sofa = new THREE.Vector3(-1.9, 0, -0.2);
  anchors.kitchen = new THREE.Vector3(12, 0, 0);
  anchors.door = new THREE.Vector3(RW / 2 - 0.3, 0, -1.7);

  // Controles globales del set
  const baseSun = sun.intensity;
  let lightsV = 1, sunV = 1;
  const winGlow = new THREE.PointLight('#cfe6ff', 3, 5, 1.5);
  winGlow.position.set(-0.6, 1.7, -RD / 2 + 0.8);
  g.add(winGlow);
  const applySun = () => {
    sun.intensity = baseSun * sunV;
    winGlow.intensity = 3 * sunV;
  };
  controls.sun = (v) => {
    sunV = v;
    applySun();
  };
  controls.lights = (v) => {
    lightsV = v;
    stage.key.intensity = 3.3 * (0.04 + 0.96 * v);
    stage.fill.intensity = 0.55 * (0.12 + 0.88 * v);
    stage.rim.intensity = 2.2 * (0.25 + 0.75 * v);
    stage.scene.environmentIntensity = 0.42 * (0.15 + 0.85 * v);
    lamp.controls.on(v);
  };

  stage.key.position.set(2.5, 5.5, 4.5);
  stage.key.target.position.set(0, 0.8, -0.5);
  stage.scene.background = new THREE.Color('#1a1410');
  return { group: g, props, anchors, controls };
}

// ── PATIO DE LUCES: el reino de Fermín. Dos fachadas enfrentadas. ───────────
export function buildPatio(stage: Stage, opts: any = {}): SetInstance {
  const g = new THREE.Group();
  const props: Record<string, Prop> = {};
  const anchors: Record<string, THREE.Vector3> = {};
  const wallA = matte('#E9D3B0', 0.95), wallB = matte('#DDBF99', 0.95);
  const GAP = 3.2, FLOORS = 5, FH = 2.9;
  for (const side of [-1, 1]) {
    const wall = box(7, FLOORS * FH, 0.3, side === -1 ? wallA : wallB);
    wall.position.set(0, (FLOORS * FH) / 2 - FH * 2, side * (GAP / 2 + 0.15));
    wall.visible = false;
    for (let f = 0; f < FLOORS; f++) {
      for (let i = 0; i < 2; i++) {
        const w = slidingWindow({ w: 1.1, h: 1.2, old: (f + i) % 2 === 0, frame: (f + i) % 3 === 0 ? PALETTE.aluDark : PALETTE.alu });
        const x = i === 0 ? -1.4 : 1.4;
        const y = f * FH - FH * 2 + 1.5;
        w.group.position.set(x, y, side * (GAP / 2 - 0.02));
        if (side === 1) w.group.rotation.y = Math.PI;
        w.controls.persiana(((f * 7 + i * 3 + (side > 0 ? 2 : 0)) % 5) / 5);
        g.add(w.group);
        props[`v_${side > 0 ? 'b' : 'a'}${f}${i}`] = w;
        // interior oscuro
        const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), flat('#3a3128'));
        inside.position.set(x, y, side * (GAP / 2 + 1.3));
        inside.scale.set(1.6, 1.5, 1);
        if (side === 1) inside.rotation.y = Math.PI;
        g.add(inside);
      }
    }
    // pared con huecos: tiras horizontales y verticales
    const zs = side * (GAP / 2 + 0.15);
    const mat = side === -1 ? wallA : wallB;
    for (let f = 0; f < FLOORS; f++) {
      const y0 = f * FH - FH * 2;
      const strip1 = box(7, 0.85, 0.3, mat);
      strip1.position.set(0, y0 + 0.425, zs);
      const strip2 = box(7, FH - 0.85 - 1.35, 0.3, mat);
      strip2.position.set(0, y0 + 0.85 + 1.35 + (FH - 0.85 - 1.35) / 2, zs);
      g.add(strip1, strip2);
      for (const [x0, x1] of [[-3.5, -2.0], [-0.8, 0.8], [2.0, 3.5]]) {
        const v = box(x1 - x0, 1.35, 0.3, mat);
        v.position.set((x0 + x1) / 2, y0 + 0.85 + 0.675, zs);
        g.add(v);
      }
      // tendedero con ropa
      if ((f + (side > 0 ? 1 : 0)) % 2 === 0) {
        const lineY = y0 + 0.95;
        for (const x of [-1.4, 1.4]) {
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.3, 4), flat('#eeeeee'));
          rope.rotation.z = Math.PI / 2;
          rope.position.set(x, lineY, zs - side * 0.55);
          g.add(rope);
          const clothes = ['#ffffff', PALETTE.sea, '#f2c14e', '#e07a5f', '#9bc1bc'];
          for (let c = 0; c < 4; c++) {
            const cl = box(0.22, 0.3 + (c % 2) * 0.12, 0.01, matte(clothes[(c + f) % clothes.length], 0.95), true);
            cl.position.set(x - 0.45 + c * 0.3, lineY - 0.17, zs - side * 0.55);
            g.add(cl);
          }
        }
      }
      // bajante / tuberías
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, FH, 10), matte('#9a9a92', 0.6));
      pipe.position.set(-0.35, y0 + FH / 2, zs - side * 0.2);
      g.add(pipe);
    }
  }
  // paredes laterales y suelo del patio
  const endWall = box(0.3, FLOORS * FH, GAP + 0.6, wallB);
  endWall.position.set(-3.5, (FLOORS * FH) / 2 - FH * 2, 0);
  g.add(endWall);
  const endWall2 = endWall.clone();
  endWall2.position.x = 3.5;
  g.add(endWall2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, GAP + 0.6), texturedMatte(tileTexture('#b8a58a', '#a89478', '#8f7e66', 6, 'check'), [3, 1.5], 0.8));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -FH * 2;
  floor.receiveShadow = true;
  g.add(floor);
  // cielo
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: '#9fd4ff' }));
  sky.rotation.x = Math.PI / 2;
  sky.position.y = FLOORS * FH - FH * 2 + 0.5;
  g.add(sky);
  const bounce = new THREE.PointLight('#ffe6c4', 4, 8, 1.2);
  bounce.position.set(0, 1.5, 0);
  g.add(bounce);
  anchors.ferminWindow = new THREE.Vector3(1.4, 0.2, GAP / 2 + 0.25);
  anchors.ourWindow = new THREE.Vector3(-1.4, 0.2, -GAP / 2 - 0.25);
  stage.key.position.set(1.5, 14, 2);
  stage.key.target.position.set(0, 0, 0);
  stage.scene.background = new THREE.Color('#9fd4ff');
  return { group: g, props, anchors, controls: {} };
}

// ── ESTUDIO: ciclorama infinito con color de marca, para comparativas y experimentos.
export function buildEstudio(stage: Stage, opts: any = {}): SetInstance {
  const g = new THREE.Group();
  const col = opts.color || '#F4EBDD';
  const shape = new THREE.Shape();
  shape.moveTo(-20, 0);
  shape.lineTo(20, 0);
  const geo = new THREE.PlaneGeometry(40, 30, 1, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 15; // 0..30
    const r = 2.5;
    let z: number, yy: number;
    if (y < 10) {
      z = 10 - y;
      yy = 0;
    } else if (y < 10 + (Math.PI / 2) * r) {
      const a = (y - 10) / r;
      z = -Math.sin(a) * r;
      yy = r - Math.cos(a) * r;
    } else {
      z = -r;
      yy = r + (y - 10 - (Math.PI / 2) * r);
    }
    pos.setXYZ(i, pos.getX(i), yy, z - 2);
  }
  geo.computeVertexNormals();
  const cyc = new THREE.Mesh(geo, matte(col, 0.95));
  cyc.receiveShadow = true;
  g.add(cyc);
  stage.scene.background = new THREE.Color(col);
  stage.key.position.set(3, 7, 5);
  stage.key.target.position.set(0, 0.8, 0);
  return { group: g, props: {}, anchors: {}, controls: {} };
}

export const SETS: Record<string, (s: Stage, o?: any) => SetInstance> = {
  piso: buildPiso,
  patio: buildPatio,
  estudio: buildEstudio,
  hotel: buildHotel,
  pueblo: buildPueblo,
};
