import * as THREE from 'three';
import { matte, tileTexture, texturedMatte, woodTexture, vinyl, cloth, PALETTE, aluminium, flat, emissive } from '../materials';
import { slidingWindow, plant, Prop } from '../props/products';
import type { Stage } from '../stage';
import type { SetInstance } from './sets';

// ─────────────────────────────────────────────────────────────────────────────
// HOTEL DE COSTA: habitación con balcón al mar. Escenario de la serie
// "Viajar con un padre carpintero de aluminio".
// Controles: night (0 día → 1 noche), lamp (lamparita), suitcase (abrir maleta).
// ─────────────────────────────────────────────────────────────────────────────

function box(w: number, h: number, d: number, m: THREE.Material, cast = false) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.receiveShadow = true;
  b.castShadow = cast;
  return b;
}

function rounded(w: number, h: number, d: number, r: number, m: THREE.Material) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelSegments: 3, curveSegments: 6 });
  geo.translate(0, 0, -(d - r) / 2);
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Vista al mar pintada (día o noche). */
function seaTexture(night: boolean) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 560);
  if (night) {
    sky.addColorStop(0, '#0b1430');
    sky.addColorStop(1, '#27346a');
  } else {
    sky.addColorStop(0, '#5fb4f5');
    sky.addColorStop(1, '#cdeeff');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 560);
  let s = 9;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (night) {
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,255,240,${0.3 + rnd() * 0.7})`;
      g.fillRect(rnd() * 1024, rnd() * 520, 2, 2);
    }
    g.fillStyle = '#fff6d8';
    g.beginPath();
    g.arc(760, 170, 46, 0, Math.PI * 2);
    g.fill();
  } else {
    // nubes de algodón
    for (let i = 0; i < 6; i++) {
      const cx = rnd() * 1024, cy = 90 + rnd() * 260;
      g.fillStyle = 'rgba(255,255,255,0.92)';
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(cx + k * 30 - 60, cy + Math.sin(k) * 10, 26 + rnd() * 22, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = '#fff3c4';
    g.beginPath();
    g.arc(820, 150, 52, 0, Math.PI * 2);
    g.fill();
  }
  // mar
  const sea = g.createLinearGradient(0, 560, 0, 1024);
  sea.addColorStop(0, night ? '#18265a' : '#1f78c8');
  sea.addColorStop(1, night ? '#0b1233' : '#46b3d8');
  g.fillStyle = sea;
  g.fillRect(0, 560, 1024, 464);
  for (let i = 0; i < 140; i++) {
    g.strokeStyle = night ? 'rgba(255,240,200,0.25)' : 'rgba(255,255,255,0.55)';
    g.lineWidth = 2;
    const y = 575 + rnd() * 440, x = rnd() * 1024, l = 12 + rnd() * 40;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + l / 2, y - 4, x + l, y);
    g.stroke();
  }
  if (night) {
    // reflejo de la luna
    for (let i = 0; i < 30; i++) {
      g.fillStyle = 'rgba(255,240,200,0.5)';
      g.fillRect(740 + (rnd() - 0.5) * 60, 580 + i * 14, 20 + rnd() * 30, 3);
    }
  } else {
    // velero y playa
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(300, 600);
    g.lineTo(300, 520);
    g.lineTo(345, 600);
    g.fill();
    g.fillStyle = '#c8553d';
    g.fillRect(280, 600, 80, 12);
  }
  g.fillStyle = night ? '#4a4030' : '#f1d9a6';
  g.fillRect(0, 930, 1024, 94);
  // palmera
  g.strokeStyle = night ? '#1d1a12' : '#6b4a2b';
  g.lineWidth = 16;
  g.beginPath();
  g.moveTo(120, 1024);
  g.quadraticCurveTo(150, 820, 110, 700);
  g.stroke();
  g.fillStyle = night ? '#16261a' : '#3f8a3a';
  for (let k = 0; k < 6; k++) {
    g.save();
    g.translate(110, 700);
    g.rotate(-Math.PI / 2 + (k - 2.5) * 0.55);
    g.beginPath();
    g.ellipse(70, 0, 80, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bed(): Prop {
  const g = new THREE.Group();
  const frameM = texturedMatte(woodTexture('#b88a5a', '#8d6440'), [1, 1], 0.6);
  const base = rounded(1.7, 2.1, 0.32, 0.06, frameM);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.2;
  const mattress = rounded(1.62, 2.0, 0.22, 0.1, cloth('#fbf8f2'));
  mattress.rotation.x = -Math.PI / 2;
  mattress.position.y = 0.46;
  // colcha con franja
  const throwM = rounded(1.7, 0.55, 0.06, 0.025, cloth('#2f7d8a'));
  throwM.rotation.x = -Math.PI / 2;
  throwM.position.set(0, 0.585, 0.6);
  const head = rounded(1.9, 1.0, 0.1, 0.05, texturedMatte(woodTexture('#a8794c', '#83603e'), [1, 1], 0.6));
  head.position.set(0, 0.8, -1.05);
  g.add(base, mattress, throwM, head);
  for (const x of [-0.42, 0.42]) {
    const pil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), cloth('#ffffff'));
    pil.scale.set(1.15, 0.32, 0.6);
    pil.position.set(x, 0.66, -0.78);
    pil.castShadow = true;
    g.add(pil);
  }
  return { group: g, controls: {}, anchors: {} };
}

/** Cisne de toalla: el clásico de hotel. */
function towelSwan(): Prop {
  const g = new THREE.Group();
  const m = cloth('#ffffff');
  for (const s of [1, -1]) {
    const body = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.06, 12, 24, Math.PI * 1.1), m);
    body.rotation.set(Math.PI / 2, 0, s * 0.3);
    body.position.set(s * 0.05, 0.06, 0);
    body.castShadow = true;
    g.add(body);
  }
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 20, Math.PI * 1.1), m);
  neck.rotation.z = Math.PI / 2;
  neck.position.set(0, 0.16, 0.1);
  neck.rotation.y = Math.PI / 2;
  neck.castShadow = true;
  g.add(neck);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 8), vinyl('#ff9f1c', 0.4));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.25, 0.22);
  g.add(beak);
  return { group: g, controls: {}, anchors: {} };
}

/** Maleta de Ramón: por fuera normal; por dentro, el taller entero. Control open 0..1. */
function suitcase(): Prop {
  const g = new THREE.Group();
  const shell = vinyl('#c8553d', 0.5);
  const lower = rounded(0.75, 0.5, 0.18, 0.05, shell);
  lower.rotation.x = -Math.PI / 2;
  lower.position.y = 0.09;
  g.add(lower);
  // interior con herramientas
  const inner = box(0.68, 0.02, 0.43, matte('#2b2b2b', 1));
  inner.position.y = 0.17;
  g.add(inner);
  const tools = new THREE.Group();
  tools.position.y = 0.18;
  g.add(tools);
  // taladro
  const drill = new THREE.Group();
  const db = box(0.2, 0.08, 0.07, vinyl('#f2b705', 0.45), true);
  const dg = box(0.06, 0.12, 0.06, vinyl('#222', 0.6), true);
  dg.position.set(-0.05, -0.0, 0.07);
  dg.rotation.x = Math.PI / 2;
  drill.add(db, dg);
  drill.position.set(-0.18, 0.04, -0.08);
  drill.rotation.y = 0.3;
  tools.add(drill);
  // cartuchos de silicona
  for (let i = 0; i < 3; i++) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 14), vinyl(['#ffffff', '#3a7bd5', '#ffffff'][i], 0.5));
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0.14, 0.035, -0.12 + i * 0.07);
    tube.castShadow = true;
    tools.add(tube);
  }
  // perfiles de aluminio
  for (let i = 0; i < 3; i++) {
    const pr = box(0.62, 0.03, 0.04, aluminium(), true);
    pr.position.set(0, 0.02 + i * 0.012, 0.13 + i * 0.002);
    pr.rotation.y = 0.04 * i;
    tools.add(pr);
  }
  // flexómetro
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 18), vinyl('#FF5A1F', 0.4));
  tape.position.set(-0.24, 0.03, 0.06);
  tools.add(tape);
  // tapa (bisagra trasera)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.18, -0.25);
  g.add(lidPivot);
  const lid = rounded(0.75, 0.5, 0.12, 0.05, shell);
  lid.rotation.x = -Math.PI / 2;
  lid.position.set(0, 0.06, 0.25);
  lidPivot.add(lid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), vinyl('#222', 0.6));
  handle.position.set(0, 0.06, 0.5);
  handle.rotation.x = -Math.PI / 2;
  lidPivot.add(handle);
  const controls = {
    open: (v: number) => {
      lidPivot.rotation.x = -v * 1.9;
      tools.visible = v > 0.05;
    },
  };
  controls.open(0);
  return { group: g, controls, anchors: {} };
}

function curtain(color: string, w: number, h: number, sheer = false) {
  const geo = new THREE.PlaneGeometry(w, h, 24, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / w) * Math.PI * 9) * 0.04);
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, transparent: sheer, opacity: sheer ? 0.55 : 1 });
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = !sheer;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildHotel(stage: Stage, opts: any = {}): SetInstance {
  const g = new THREE.Group();
  const props: Record<string, Prop> = {};
  const anchors: Record<string, THREE.Vector3> = {};
  const controls: Record<string, (v: number) => void> = {};
  const RW = 5.6, RD = 5.4, RH = 2.75;
  const wallMat = matte('#F2E6D3', 0.93);
  const accent = matte('#E7C9A2', 0.93);

  // suelo de gres imitación barro
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), texturedMatte(tileTexture('#d9a27a', '#cf9670', '#b98863', 7, 'check'), [2.6, 2.5], 0.7));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  const left = box(0.1, RH, RD, wallMat);
  left.position.set(-RW / 2, RH / 2, 0);
  const right = box(0.1, RH, RD, accent);
  right.position.set(RW / 2, RH / 2, 0);
  const ceil = box(RW, 0.1, RD, matte('#fbf6ee'));
  ceil.position.set(0, RH, 0);
  g.add(left, right, ceil);

  // balconera de aluminio (la protagonista) en la pared del fondo
  const WX = -0.35, WY = 1.2, WW = 2.3, WH = 2.05;
  const win = slidingWindow({ w: WW, h: WH, old: true, frame: '#d4d6d8' });
  win.group.position.set(WX, WY, -RD / 2 + 0.06);
  win.controls.persiana(0);
  g.add(win.group);
  props.ventana = win;
  const x0 = WX - WW / 2 - 0.07, x1 = WX + WW / 2 + 0.07, y0 = WY - WH / 2 - 0.07, y1 = WY + WH / 2 + 0.07;
  for (const [a, b, c, d] of [[-RW / 2, x0, 0, RH], [x1, RW / 2, 0, RH], [x0, x1, 0, Math.max(0.01, y0)], [x0, x1, y1, RH]] as [number, number, number, number][]) {
    if (d - c < 0.02) continue;
    const p = box(b - a, d - c, 0.1, wallMat);
    p.position.set((a + b) / 2, (c + d) / 2, -RD / 2);
    g.add(p);
  }
  const rv = matte('#e8dccb');
  for (const [w, h, x, y] of [[WW + 0.2, 0.05, WX, y1], [0.05, WH + 0.2, x0, WY], [0.05, WH + 0.2, x1, WY]] as [number, number, number, number][]) {
    const r = box(w, h, 0.3, rv);
    r.position.set(x, y, -RD / 2 - 0.1);
    g.add(r);
  }
  // balcón: suelo + barandilla
  const bfloor = box(WW + 1.2, 0.06, 1.4, matte('#d8cfc2', 0.9));
  bfloor.position.set(WX, -0.03, -RD / 2 - 0.75);
  g.add(bfloor);
  const railM = aluminium('#e9ecef', 0.3);
  const rail = box(WW + 1.2, 0.05, 0.05, railM, true);
  rail.position.set(WX, 1.0, -RD / 2 - 1.4);
  g.add(rail);
  for (let i = 0; i <= 14; i++) {
    const b = box(0.025, 1.0, 0.025, railM, true);
    b.position.set(WX - (WW + 1.2) / 2 + (i * (WW + 1.2)) / 14, 0.5, -RD / 2 - 1.4);
    g.add(b);
  }
  // vistas (día y noche superpuestas)
  const dayM = new THREE.MeshBasicMaterial({ map: seaTexture(false), toneMapped: false, transparent: true });
  const nightM = new THREE.MeshBasicMaterial({ map: seaTexture(true), toneMapped: false, transparent: true, opacity: 0 });
  const viewD = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), dayM);
  viewD.position.set(WX, 2.6, -RD / 2 - 5);
  const viewN = viewD.clone();
  viewN.material = nightM;
  viewN.position.z += 0.01;
  g.add(viewD, viewN);

  // cortinas
  for (const s of [-1, 1]) {
    const c = curtain('#2f7d8a', 0.55, 2.45);
    c.position.set(WX + s * (WW / 2 + 0.35), 1.3, -RD / 2 + 0.22);
    g.add(c);
    const sh = curtain('#ffffff', 0.5, 2.4, true);
    sh.position.set(WX + s * (WW / 2 + 0.05), 1.3, -RD / 2 + 0.16);
    g.add(sh);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, WW + 1.4, 8), aluminium('#b9a27a', 0.3));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(WX, 2.52, -RD / 2 + 0.2);
  g.add(rod);

  // cama de matrimonio con el cabecero en la pared derecha
  const bd = bed();
  bd.group.position.set(RW / 2 - 1.15, 0, 0.6);
  bd.group.rotation.y = -Math.PI / 2;
  g.add(bd.group);
  props.cama = bd;
  const swan = towelSwan();
  swan.group.position.set(RW / 2 - 1.35, 0.58, 0.6);
  swan.group.rotation.y = Math.PI / 2;
  g.add(swan.group);
  props.cisne = swan;

  // mesita + lamparita
  const ns = rounded(0.5, 0.5, 0.42, 0.04, texturedMatte(woodTexture('#a8794c', '#83603e'), [1, 1], 0.6));
  ns.position.set(RW / 2 - 0.3, 0.25, -0.75);
  g.add(ns);
  const lampG = new THREE.Group();
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.32, 16), vinyl('#e8d9c0', 0.4));
  lb.position.y = 0.16;
  const shadeM = new THREE.MeshStandardMaterial({ color: '#fff2d6', emissive: '#ffcf8a', emissiveIntensity: 0, roughness: 0.9, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.2, 20, 1, true), shadeM);
  shade.position.y = 0.4;
  lampG.add(lb, shade);
  lampG.position.set(RW / 2 - 0.3, 0.5, -0.75);
  g.add(lampG);
  const lampL = new THREE.PointLight('#ffc27a', 0, 5, 1.6);
  lampL.position.set(RW / 2 - 0.35, 0.95, -0.7);
  lampL.castShadow = false;
  g.add(lampL);

  // cuadro "postal de costa" sobre la cama (genérico)
  const artC = document.createElement('canvas');
  artC.width = 512;
  artC.height = 320;
  const ag = artC.getContext('2d')!;
  ag.fillStyle = '#f6e7c8';
  ag.fillRect(0, 0, 512, 320);
  ag.fillStyle = '#2f7dd1';
  ag.fillRect(0, 200, 512, 120);
  ag.fillStyle = '#ffb347';
  ag.beginPath();
  ag.arc(380, 120, 50, 0, Math.PI * 2);
  ag.fill();
  ag.fillStyle = '#c8553d';
  ag.fillRect(70, 140, 120, 60);
  ag.fillStyle = '#ffffff';
  ag.fillRect(90, 155, 20, 20);
  ag.fillRect(140, 155, 20, 20);
  const artT = new THREE.CanvasTexture(artC);
  artT.colorSpace = THREE.SRGBColorSpace;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: artT, roughness: 0.9 }));
  art.position.set(RW / 2 - 0.06, 1.75, 0.6);
  art.rotation.y = -Math.PI / 2;
  g.add(art);
  const artF = box(0.03, 0.78, 1.18, matte('#3a2a1f'));
  artF.position.set(RW / 2 - 0.04, 1.75, 0.6);
  g.add(artF);

  // maleta en el suelo, a la izquierda de la ventana
  const sc = suitcase();
  sc.group.position.set(-1.75, 0, 0.35);
  sc.group.rotation.y = 0.35;
  g.add(sc.group);
  props.maleta = sc;

  // puerta de entrada (pared izquierda) + tarjetero
  const door = box(0.9, 2.1, 0.06, matte('#8d6440', 0.6), true);
  door.position.set(-RW / 2 + 0.06, 1.05, 1.75);
  door.rotation.y = Math.PI / 2;
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), aluminium('#c9a94e', 0.3));
  knob.position.set(-RW / 2 + 0.12, 1.0, 1.4);
  g.add(knob);
  const pl = plant();
  pl.group.position.set(-RW / 2 + 0.45, 0, -RD / 2 + 0.5);
  g.add(pl.group);

  // luz de sol entrando por la balconera
  const sun = new THREE.SpotLight('#ffe2b0', 14, 14, 0.7, 0.6, 1.1);
  sun.position.set(WX - 0.5, 3.4, -RD / 2 - 3);
  sun.target.position.set(WX + 0.3, 0, 0.6);
  g.add(sun, sun.target);
  const moon = new THREE.DirectionalLight('#7aa2ff', 0);
  moon.position.set(WX - 1, 4, -RD / 2 - 4);
  moon.target.position.set(0, 0, 0.5);
  g.add(moon, moon.target);
  const winGlow = new THREE.PointLight('#d6ecff', 3.5, 5, 1.5);
  winGlow.position.set(WX, 1.6, -RD / 2 + 0.9);
  g.add(winGlow);

  controls.night = (v) => {
    sun.intensity = 14 * (1 - v);
    winGlow.intensity = 3.5 * (1 - v) + 0.8 * v;
    winGlow.color.set(v > 0.5 ? '#6f8cff' : '#d6ecff');
    moon.intensity = 1.6 * v;
    nightM.opacity = v;
    dayM.opacity = 1 - v * 0.999;
    stage.key.intensity = 3.0 * (1 - v) + 0.05 * v;
    stage.fill.intensity = 0.55 * (1 - v) + 0.12 * v;
    stage.fill.color.set(v > 0.5 ? '#6d7fd0' : '#ffeedd');
    stage.rim.intensity = 2.0 * (1 - v) + 1.4 * v;
    stage.scene.environmentIntensity = 0.42 * (1 - v) + 0.08 * v;
  };
  controls.lamp = (v) => {
    lampL.intensity = 7 * v;
    shadeM.emissiveIntensity = 1.6 * v;
  };
  controls.suitcase = (v) => sc.controls.open(v);
  controls.night(opts.night ? 1 : 0);

  anchors.window = new THREE.Vector3(WX, 1.4, -RD / 2 + 0.1);
  anchors.door = new THREE.Vector3(-RW / 2 + 0.5, 0, 1.75);
  anchors.bed = new THREE.Vector3(RW / 2 - 1.15, 0.5, 0.6);
  anchors.suitcase = new THREE.Vector3(-1.75, 0.2, 0.35);

  stage.key.position.set(-1.5, 5.5, 4.5);
  stage.key.target.position.set(0, 0.8, -0.5);
  stage.scene.background = new THREE.Color('#1a1410');
  return { group: g, props, anchors, controls };
}
