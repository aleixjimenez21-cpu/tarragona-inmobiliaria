import * as THREE from 'three';
import { vinyl, cloth, flat, aluminium, matte, PALETTE } from '../materials';
import { lerp } from '../anim/ease';

// ─────────────────────────────────────────────────────────────────────────────
// Rig procedural de personajes "vinilo". Todo se construye con geometría propia:
// ningún modelo de terceros, ningún asset con licencia.
// ─────────────────────────────────────────────────────────────────────────────

export interface CharacterSpec {
  id: string;
  name: string;
  skin: string;
  build: {
    height: number;      // escala global
    torso: [number, number][]; // perfil del torso [radio, y]
    legLen: number;
    headR: number;
    headScale: [number, number, number];
    shoulderW: number;
    armThick: number;
  };
  outfit: { top: string; topAccent?: string; sleeves: 'short' | 'long' | 'none'; pants: string; shoes: string; style: 'polo' | 'hoodie' | 'tank' | 'robe' | 'blazer' | 'overall' };
  hair: { style: 'bald-sides' | 'quiff' | 'slick' | 'combover' | 'bob' | 'buzz'; color: string };
  face: {
    nose: 'bulb' | 'small' | 'long' | 'button';
    moustache?: string;
    stubble?: boolean;
    glasses?: 'round-big' | 'sun-head' | 'sun' | 'reading-head';
    browColor: string;
    browThick: number;
    eyeScale: number;
    lips?: string;
    iris?: string;
  };
  accessories: string[];
}

export interface Pose {
  spineX: number; spineY: number; spineZ: number;
  headX: number; headY: number; headZ: number;
  lAbd: number; lFwd: number; lTw: number; lEl: number;
  rAbd: number; rFwd: number; rTw: number; rEl: number;
  lHip: number; rHip: number; lKnee: number; rKnee: number;
  crouch: number; shrug: number;
}

export interface Face {
  browA: number;  // + = enfadado (interior hacia abajo)
  browH: number;  // altura extra de cejas
  browAsym: number; // ceja "escéptica"
  lid: number;    // 0 = abierto, 1 = cerrado
  low: number;    // párpado inferior (entrecerrar)
  pupil: number;  // escala de pupila
  smile: number;  // -1 .. 1
  open: number;   // apertura base de boca
  width: number;  // anchura de boca
}

export interface CharState {
  pos: [number, number, number];
  rotY: number;
  pose: Pose;
  face: Face;
  talk: number;          // 0..1 apertura por lip-sync
  look: [number, number]; // mirada -1..1
  blink: number;         // 0..1
  squash: number;        // 1 = normal; <1 aplastado; >1 estirado
  walk: number;          // fase de paseo (radianes); NaN = parado
  walkAmt: number;
  visible: boolean;
  props: Record<string, boolean>;
  blush: number;
  sweat: number;
}

export const NEUTRAL_POSE: Pose = {
  spineX: 0, spineY: 0, spineZ: 0, headX: 0, headY: 0, headZ: 0,
  lAbd: 0.12, lFwd: 0.05, lTw: 0, lEl: 0.18,
  rAbd: 0.12, rFwd: 0.05, rTw: 0, rEl: 0.18,
  lHip: 0, rHip: 0, lKnee: 0, rKnee: 0, crouch: 0, shrug: 0,
};

export const NEUTRAL_FACE: Face = { browA: 0, browH: 0, browAsym: 0, lid: 0.12, low: 0, pupil: 1, smile: 0.15, open: 0, width: 1 };

function capsule(r: number, len: number, mat: THREE.Material, seg = 16) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function sphere(r: number, mat: THREE.Material, seg = 32) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function box(w: number, h: number, d: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  return m;
}

/** Sombra de contacto suave bajo cada personaje (ancla visual al suelo). */
let blobTex: THREE.Texture | null = null;
function blobShadow(r: number) {
  if (!blobTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.55)');
    grd.addColorStop(0.5, 'rgba(0,0,0,0.25)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.renderOrder = 1;
  return m;
}

export class Character {
  spec: CharacterSpec;
  root = new THREE.Group();
  body = new THREE.Group(); // escala squash & stretch
  hips = new THREE.Group();
  spine = new THREE.Group();
  chest = new THREE.Group();
  neck = new THREE.Group();
  head = new THREE.Group();
  lSh = new THREE.Group(); rSh = new THREE.Group();
  lEl = new THREE.Group(); rEl = new THREE.Group();
  lHand = new THREE.Group(); rHand = new THREE.Group();
  lHip = new THREE.Group(); rHip = new THREE.Group();
  lKnee = new THREE.Group(); rKnee = new THREE.Group();
  eyes: { group: THREE.Group; lid: THREE.Mesh; low: THREE.Mesh; pupil: THREE.Group; dot: THREE.Mesh }[] = [];
  brows: THREE.Mesh[] = [];
  mouth!: THREE.Mesh;
  tongue!: THREE.Mesh;
  props: Record<string, THREE.Object3D> = {};
  blush: THREE.Mesh[] = [];
  sweat!: THREE.Mesh;
  shadow: THREE.Mesh;
  private R: number;
  private hs: [number, number, number];
  private mouthY = -0.115;
  private browBase = 0.13;
  private torsoTop: number;

  constructor(spec: CharacterSpec) {
    this.spec = spec;
    const b = spec.build;
    const skin = vinyl(spec.skin, 0.55);
    const top = cloth(spec.outfit.top);
    const pants = cloth(spec.outfit.pants);
    const shoes = vinyl(spec.outfit.shoes, 0.4);
    this.R = b.headR;
    this.hs = b.headScale;

    this.root.add(this.body);
    this.body.add(this.hips);
    this.hips.position.y = b.legLen;
    this.hips.add(this.spine);
    this.spine.add(this.chest);

    // Torso con perfil torneado (barriga, hombros...) aplanado en profundidad
    const prof = b.torso.map(([r, y]) => new THREE.Vector2(r, y));
    const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), top);
    torso.scale.z = 0.78;
    torso.position.y = -0.06;
    torso.castShadow = torso.receiveShadow = true;
    this.chest.add(torso);
    this.torsoTop = b.torso[b.torso.length - 1][1] - 0.08;

    // Detalles de prenda
    const style = spec.outfit.style;
    if (style === 'polo' || style === 'blazer') {
      const collarMat = cloth(spec.outfit.topAccent || spec.outfit.top);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 28), collarMat);
      collar.rotation.x = Math.PI / 2 - 0.25;
      collar.position.set(0, this.torsoTop - 0.005, 0.01);
      collar.castShadow = true;
      this.chest.add(collar);
    }
    if (style === 'polo' && spec.outfit.topAccent) {
      // franja naranja de uniforme Ariza
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 8, 48), cloth(spec.outfit.topAccent));
      const ry = this.torsoTop * 0.62;
      const r = radiusAt(b.torso, ry + 0.06);
      stripe.scale.set(r + 0.004, r * 0.78 + 0.004, 1);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = ry;
      this.chest.add(stripe);
    }
    if (style === 'hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.055, 12, 30), top);
      hood.rotation.x = Math.PI / 2 + 0.35;
      hood.position.set(0, this.torsoTop - 0.02, -0.03);
      hood.castShadow = true;
      this.chest.add(hood);

      for (const s of [-1, 1]) {
        const cord = capsule(0.007, 0.08, flat('#f2f2f2'));
        cord.position.set(s * 0.04, this.torsoTop - 0.1, radiusAt(b.torso, this.torsoTop - 0.04) * 0.78 + 0.01);
        this.chest.add(cord);
      }
    }
    if (style === 'robe') {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 8, 40), cloth(spec.outfit.topAccent || '#8a6d4f'));
      const ry = this.torsoTop * 0.35;
      const r = radiusAt(b.torso, ry + 0.06);
      belt.scale.set(r + 0.006, r * 0.78 + 0.006, 1);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = ry;
      this.chest.add(belt);
      const lapel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 28, Math.PI * 1.3), cloth(spec.outfit.topAccent || '#8a6d4f'));
      lapel.rotation.set(Math.PI / 2 - 0.4, 0, Math.PI * 1.15 + Math.PI);
      lapel.position.set(0, this.torsoTop - 0.03, 0.02);
      this.chest.add(lapel);
    }
    if (style === 'tank') {
      for (const s of [-1, 1]) {
        const strap = capsule(0.028, 0.06, top);
        strap.position.set(s * (b.shoulderW - 0.07), this.torsoTop - 0.01, 0);
        this.chest.add(strap);
      }
      const neckSkin = sphere(0.1, skin);
      neckSkin.scale.set(1.1, 0.45, 0.7);
      neckSkin.position.set(0, this.torsoTop - 0.02, 0.07);
      this.chest.add(neckSkin);
    }

    // Cuello y cabeza
    this.chest.add(this.neck);
    this.neck.position.y = this.torsoTop;
    const neckM = capsule(0.055, 0.05, skin);
    neckM.position.y = 0.03;
    this.neck.add(neckM);
    this.neck.add(this.head);
    this.head.position.y = b.headR * b.headScale[1] * 0.78;
    this.buildHead(skin);

    // Brazos
    const armR = b.armThick;
    for (const side of [1, -1]) {
      const sh = side === 1 ? this.lSh : this.rSh;
      const el = side === 1 ? this.lEl : this.rEl;
      const hand = side === 1 ? this.lHand : this.rHand;
      sh.position.set(side * (b.shoulderW - 0.02), this.torsoTop - 0.07, 0);
      this.chest.add(sh);
      const sleeveMat = spec.outfit.sleeves === 'none' ? skin : top;
      const shoulderBall = sphere(armR * 1.12, spec.outfit.sleeves === 'none' ? skin : top, 20);
      sh.add(shoulderBall);
      const upper = capsule(spec.outfit.sleeves === 'none' ? armR : armR * 1.15, 0.2, sleeveMat);
      upper.position.y = -0.13;
      sh.add(upper);
      el.position.y = -0.27;
      sh.add(el);
      const foreMat = spec.outfit.sleeves === 'long' ? top : skin;
      const fore = capsule(armR * 0.95, 0.18, foreMat);
      fore.position.y = -0.11;
      el.add(fore);
      if (spec.outfit.sleeves === 'short') {
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(armR * 1.25, armR * 1.2, 0.06, 18), top);
        cuff.position.y = -0.21;
        sh.add(cuff);
      }
      hand.position.y = -0.25;
      el.add(hand);
      // mano cartoon de cuatro dedos (tres + pulgar)
      const palm = sphere(0.05, skin, 20);
      palm.scale.set(1.0, 1.05, 0.62);
      hand.add(palm);
      for (const fx of [-0.026, 0, 0.026]) {
        const fing = capsule(0.0155, 0.034, skin, 10);
        fing.position.set(fx, -0.058, 0.006);
        fing.rotation.x = 0.28;
        fing.rotation.z = fx * 3;
        hand.add(fing);
      }
      const thumb = capsule(0.017, 0.03, skin, 10);
      thumb.position.set(side * -0.044, -0.012, 0.024);
      thumb.rotation.z = side * 0.75;
      thumb.rotation.x = 0.45;
      hand.add(thumb);
    }

    // Piernas
    for (const side of [1, -1]) {
      const hip = side === 1 ? this.lHip : this.rHip;
      const knee = side === 1 ? this.lKnee : this.rKnee;
      hip.position.set(side * 0.1, 0.02, 0);
      this.hips.add(hip);
      const thigh = capsule(0.082, b.legLen * 0.38, style === 'robe' ? skin : pants);
      thigh.position.y = -b.legLen * 0.25;
      hip.add(thigh);
      knee.position.y = -b.legLen * 0.5;
      hip.add(knee);
      const shin = capsule(0.065, b.legLen * 0.36, style === 'robe' || style === 'tank' ? (style === 'tank' ? pants : skin) : pants);
      shin.position.y = -b.legLen * 0.22;
      knee.add(shin);
      if (style !== 'robe' && style !== 'tank') {
        const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.05, 20), pants);
        hem.position.y = -b.legLen * 0.4;
        hem.castShadow = true;
        knee.add(hem);
      }
      // zapatilla: empeine + suela clara
      const shoe = sphere(0.085, shoes, 24);
      shoe.scale.set(0.92, 0.55, 1.5);
      shoe.position.set(0, -b.legLen * 0.465, 0.045);
      shoe.castShadow = true;
      knee.add(shoe);
      const soleCol = spec.outfit.shoes === '#f4f4f4' ? '#d9d9d9' : '#efe9df';
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.028, 24), vinyl(soleCol, 0.6));
      sole.scale.set(0.95, 1, 1.62);
      sole.position.set(0, -b.legLen * 0.465 - 0.036, 0.048);
      sole.castShadow = true;
      knee.add(sole);
    }
    if (style === 'tank') {
      // bermudas
      for (const side of [1, -1]) {
        const short = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, b.legLen * 0.45, 18), pants);
        short.position.set(0, -b.legLen * 0.25, 0);
        (side === 1 ? this.lHip : this.rHip).add(short);
      }
    }
    if (style === 'robe') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(radiusAt(b.torso, 0.06) * 0.98, 0.26, b.legLen * 0.55, 32, 1, true), top);
      skirt.scale.z = 0.8;
      skirt.position.y = -b.legLen * 0.27;
      skirt.castShadow = true;
      (skirt.material as THREE.Material).side = THREE.DoubleSide;
      this.hips.add(skirt);
    }

    this.buildAccessories();

    this.shadow = blobShadow(0.42);
    this.root.add(this.shadow);
    this.root.scale.setScalar(b.height);
  }

  // ── Cabeza: rasgos expresivos ────────────────────────────────────────────
  private surfZ(x: number, y: number, off = 0) {
    const [sx, sy, sz] = this.hs;
    const R = this.R;
    const v = 1 - (x / (sx * R)) ** 2 - (y / (sy * R)) ** 2;
    return sz * R * Math.sqrt(Math.max(0, v)) + off;
  }

  private buildHead(skin: THREE.Material) {
    const s = this.spec;
    const R = this.R;
    const skull = sphere(R, skin, 48);
    skull.scale.set(...this.hs);
    this.head.add(skull);

    // Orejas
    for (const side of [1, -1]) {
      const ear = sphere(0.055, skin, 16);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(side * R * this.hs[0] * 0.98, -0.01, -0.01);
      this.head.add(ear);
    }

    // Ojos
    const es = s.face.eyeScale;
    const er = 0.062 * es;
    const ex = 0.1 + Math.max(0, es - 1) * 0.07, ey = 0.035;
    const white = vinyl('#fbfbf8', 0.25);
    const pupilMat = vinyl('#15171b', 0.2);
    for (const side of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(side * ex, ey, this.surfZ(ex, ey, -er * 0.55));
      this.head.add(g);
      const ball = sphere(er, white, 24);
      g.add(ball);
      const pupil = new THREE.Group();
      g.add(pupil);
      // iris de color + pupila + doble brillo: da "vida" a la mirada
      const iris = sphere(er * 0.6, vinyl(s.face.iris || '#6b4a2b', 0.3), 24);
      iris.scale.z = 0.42;
      iris.position.z = er * 0.8;
      pupil.add(iris);
      const p = sphere(er * 0.56, pupilMat, 20);
      p.scale.set(0.72, 0.72, 0.5);
      p.position.z = er * 0.86;
      pupil.add(p);
      const hl = sphere(er * 0.17, flat('#ffffff'), 12);
      hl.position.set(er * 0.2, er * 0.22, er * 1.02);
      pupil.add(hl);
      const hl2 = sphere(er * 0.07, flat('#ffffff'), 8);
      hl2.position.set(-er * 0.16, -er * 0.18, er * 1.0);
      pupil.add(hl2);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(er * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin);
      g.add(lid);
      const low = new THREE.Mesh(new THREE.SphereGeometry(er * 1.08, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin);
      g.add(low);
      this.eyes.push({ group: g, lid, low, pupil, dot: p });
    }
    this.browBase = ey + er + 0.035;

    // Cejas
    const browMat = vinyl(s.face.browColor, 0.7);
    for (const side of [1, -1]) {
      const br = capsule(0.017 * s.face.browThick, 0.07, browMat, 10);
      br.rotation.z = Math.PI / 2;
      br.castShadow = false;
      this.head.add(br);
      this.brows.push(br);
    }

    // Nariz
    const nose = s.face.nose;
    const nm = vinyl(shade(s.skin, -0.04), 0.5);
    const ny = -0.03;
    if (nose === 'bulb') {
      const n = sphere(0.058, nm, 24);
      n.position.set(0, ny, this.surfZ(0, ny, 0.025));
      this.head.add(n);
    } else if (nose === 'long') {
      const n = capsule(0.032, 0.06, nm, 12);
      n.rotation.x = 1.2;
      n.position.set(0, ny + 0.01, this.surfZ(0, ny, 0.03));
      this.head.add(n);
    } else if (nose === 'button') {
      const n = sphere(0.032, nm, 16);
      n.position.set(0, ny, this.surfZ(0, ny, 0.012));
      this.head.add(n);
    } else {
      const n = sphere(0.042, nm, 20);
      n.scale.set(0.9, 1, 1);
      n.position.set(0, ny, this.surfZ(0, ny, 0.016));
      this.head.add(n);
    }

    // Boca (geometría regenerada cada fotograma)
    this.mouthY = -0.115;
    this.mouth = new THREE.Mesh(new THREE.BufferGeometry(), flat('#3b1218'));
    this.head.add(this.mouth);
    this.tongue = new THREE.Mesh(new THREE.CircleGeometry(1, 24), flat('#d9606a'));
    this.head.add(this.tongue);

    // Mejillas sonrojadas
    for (const side of [1, -1]) {
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), new THREE.MeshBasicMaterial({ color: '#ff6b6b', transparent: true, opacity: 0 }));
      const x = side * 0.15, y = -0.06;
      bl.position.set(x, y, this.surfZ(x, y, 0.004));
      bl.lookAt(new THREE.Vector3(x * 3, y * 1.5, this.surfZ(x, y) * 3));
      this.head.add(bl);
      this.blush.push(bl);
    }
    // Gota de sudor
    this.sweat = sphere(0.025, new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.9, clearcoat: 1 }), 16);
    this.sweat.scale.set(0.8, 1.3, 0.8);
    this.sweat.position.set(R * 0.75, R * 0.45, R * 0.45);
    this.head.add(this.sweat);

    // Bigote / barba
    if (s.face.moustache) {
      const mm = vinyl(s.face.moustache, 0.8);
      for (const side of [1, -1]) {
        const m = capsule(0.032, 0.07, mm, 12);
        m.rotation.z = Math.PI / 2 + side * 0.32;
        const x = side * 0.045, y = -0.075;
        m.position.set(x, y, this.surfZ(x, y, 0.012));
        this.head.add(m);
      }
    }
    if (s.face.stubble) {
      const st = new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.006, 40, 20, Math.PI * 0.5 - Math.PI * 0.3, Math.PI * 0.6, Math.PI * 0.64, Math.PI * 0.2),
        new THREE.MeshStandardMaterial({ color: '#3a2c24', transparent: true, opacity: 0.16, roughness: 1, depthWrite: false }),
      );
      st.scale.set(...this.hs);
      st.rotation.y = 0;
      this.head.add(st);
    }

    // Pelo
    this.buildHair();

    // Gafas
    const gl = s.face.glasses;
    if (gl === 'round-big') {
      const frame = vinyl('#2a2a2a', 0.3);
      for (const side of [1, -1]) {
        const e = this.eyes[side === 1 ? 0 : 1].group;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(er * 1.22, 0.01, 10, 32), frame);
        ring.position.set(e.position.x, e.position.y, e.position.z + er * 1.25);
        this.head.add(ring);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(er * 1.22, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1 }));
        lens.position.copy(ring.position);
        this.head.add(lens);
      }
      const bridge = capsule(0.007, 0.03, frame);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, ey + 0.01, this.eyes[0].group.position.z + er * 1.3);
      this.head.add(bridge);
    } else if (gl === 'sun-head' || gl === 'reading-head' || gl === 'sun') {
      const frame = vinyl(gl === 'reading-head' ? '#6b4a2b' : '#111111', 0.25);
      const lensMat = gl === 'reading-head' ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.15, roughness: 0 }) : vinyl('#0d0d10', 0.08);
      const g = new THREE.Group();
      for (const side of [1, -1]) {
        const lens = sphere(0.052, lensMat, 20);
        lens.scale.set(1.15, 0.85, 0.25);
        lens.position.set(side * 0.08, 0, 0);
        g.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 24), frame);
        rim.scale.set(1.15, 0.85, 1);
        rim.position.set(side * 0.08, 0, 0.004);
        g.add(rim);
      }
      const br = capsule(0.008, 0.035, frame);
      br.rotation.z = Math.PI / 2;
      g.add(br);
      if (gl === 'sun') g.position.set(0, ey, this.surfZ(0, ey, 0.03));
      else {
        g.position.set(0, R * this.hs[1] * 0.8, this.surfZ(0, R * this.hs[1] * 0.8, 0.02));
        g.rotation.x = -0.75;
      }
      this.head.add(g);
      this.props.glasses = g;
    }
  }

  private buildHair() {
    const s = this.spec.hair;
    const R = this.R;
    const [sx, sy, sz] = this.hs;
    const mat = vinyl(s.color, 0.75);
    // phi: 0 = -X, PI/2 = frente (+Z), PI = +X, 3PI/2 = nuca. Centramos por dirección.
    const BACK = Math.PI * 1.5;
    const shell = (phiCenter: number, phiLen: number, thStart: number, thLen: number, scale = 1.04) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(R * scale, 48, 24, phiCenter - phiLen / 2, phiLen, thStart, thLen), mat);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      return m;
    };
    if (s.style === 'bald-sides') {
      // corona calva con laterales canosos
      const back = shell(BACK, Math.PI * 1.25, Math.PI * 0.4, Math.PI * 0.26, 1.035);
      this.head.add(back);
      for (const side of [1, -1]) {
        const tuft = sphere(0.06, mat, 16);
        tuft.scale.set(0.7, 1, 1.2);
        tuft.position.set(side * R * sx * 0.95, 0.05, -0.04);
        this.head.add(tuft);
      }
    } else if (s.style === 'quiff') {
      const cap = shell(BACK, Math.PI * 2, 0, Math.PI * 0.3, 1.05);
      this.head.add(cap);
      const q = sphere(0.13, mat, 24);
      q.scale.set(1.5, 0.8, 1.1);
      q.position.set(0, R * sy * 0.92, R * 0.35);
      q.rotation.x = -0.4;
      this.head.add(q);
      const q2 = sphere(0.1, mat, 24);
      q2.scale.set(1.3, 0.75, 1);
      q2.position.set(0.03, R * sy * 1.02, R * 0.5);
      this.head.add(q2);
      this.head.add(shell(BACK, Math.PI * 1.35, Math.PI * 0.22, Math.PI * 0.45, 1.025));
    } else if (s.style === 'slick') {
      const cap = shell(BACK, Math.PI * 2, 0, Math.PI * 0.3, 1.045);
      this.head.add(cap);
      const back = shell(BACK, Math.PI * 1.35, Math.PI * 0.25, Math.PI * 0.42, 1.03);
      this.head.add(back);
    } else if (s.style === 'combover') {
      const side = shell(BACK, Math.PI * 1.25, Math.PI * 0.4, Math.PI * 0.26, 1.03);
      this.head.add(side);
      // tres mechones que cruzan la calva
      for (let i = 0; i < 3; i++) {
        const strand = new THREE.Mesh(new THREE.TorusGeometry(R * sy * 1.01, 0.012, 6, 40, Math.PI * 0.75), mat);
        strand.rotation.set(0, Math.PI / 2, -Math.PI * 0.12 - i * 0.12);
        strand.position.set(0, 0, 0.02 - i * 0.04);
        strand.scale.set(1, 1, sz);
        this.head.add(strand);
      }
    } else if (s.style === 'bob') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 48, 24, BACK - Math.PI * 0.78, Math.PI * 1.56, 0, Math.PI * 0.64), mat);
      helmet.scale.set(sx * 1.02, sy * 1.02, sz * 1.02);
      helmet.castShadow = true;
      (helmet.material as THREE.Material).side = THREE.DoubleSide;
      this.head.add(helmet);
      const fringe = sphere(0.13, mat, 24);
      fringe.scale.set(1.9, 0.5, 0.8);
      fringe.position.set(-0.03, R * sy * 0.78, R * 0.6);
      fringe.rotation.z = 0.18;
      this.head.add(fringe);
    } else if (s.style === 'buzz') {
      const cap = shell(BACK, Math.PI * 2, 0, Math.PI * 0.42, 1.015);
      this.head.add(cap);
    }
  }

  private buildAccessories() {
    const acc = this.spec.accessories;
    if (acc.includes('pencil')) {
      const p = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.13, 6), vinyl('#ffcc33', 0.5));
      p.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.025, 6), vinyl('#e8c9a0', 0.6));
      tip.position.y = -0.077;
      tip.rotation.x = Math.PI;
      p.add(tip);
      p.rotation.set(0.2, 0, 1.2);
      p.position.set(this.R * this.hs[0] * 0.95, 0.06, 0.02);
      this.head.add(p);
    }
    if (acc.includes('airpods')) {
      for (const side of [1, -1]) {
        const a = capsule(0.012, 0.025, vinyl('#ffffff', 0.2), 8);
        a.position.set(side * this.R * this.hs[0] * 1.0, -0.04, 0.02);
        this.head.add(a);
      }
    }
    if (acc.includes('chain')) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 40), new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 1, roughness: 0.25 }));
      c.rotation.x = Math.PI / 2 - 0.5;
      c.position.set(0, this.torsoTop - 0.05, 0.05);
      c.scale.set(1, 1.3, 1);
      this.chest.add(c);
    }
    // Props de mano (visibles bajo demanda)
    const phone = new THREE.Group();
    const ph = box(0.07, 0.14, 0.012, vinyl('#1d1f24', 0.25));
    phone.add(ph);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.125), new THREE.MeshStandardMaterial({ color: '#7fc4ff', emissive: '#5aa9ff', emissiveIntensity: 0.6 }));
    scr.position.z = 0.0065;
    phone.add(scr);
    phone.position.set(0, -0.06, 0.04);
    phone.rotation.x = -0.6;
    this.rHand.add(phone);
    this.props.phone = phone;

    const tape = new THREE.Group();
    const roll = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.025, 12, 28), vinyl('#9aa3ab', 0.45));
    roll.scale.z = 1.4;
    tape.add(roll);
    tape.position.set(0, -0.07, 0.03);
    tape.rotation.y = Math.PI / 2;
    this.rHand.add(tape);
    this.props.tape = tape;

    const cup = new THREE.Group();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.08, 20), vinyl('#ffffff', 0.3));
    cup.add(c);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), flat('#5a3520'));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.035;
    cup.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), vinyl('#ffffff', 0.3));
    handle.position.x = 0.045;
    cup.add(handle);
    cup.position.set(0, -0.06, 0.05);
    this.rHand.add(cup);
    this.props.cup = cup;

    const remote = box(0.04, 0.14, 0.02, vinyl('#222', 0.4));
    remote.position.set(0, -0.06, 0.03);
    remote.rotation.x = -0.4;
    this.rHand.add(remote);
    this.props.remote = remote;

    const binoculars = new THREE.Group();
    for (const s of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.1, 16), vinyl('#2b2b2b', 0.4));
      t.rotation.x = Math.PI / 2;
      t.position.x = s * 0.04;
      binoculars.add(t);
    }
    binoculars.position.set(0.05, 0.05, 0.08);
    this.rHand.add(binoculars);
    this.props.binoculars = binoculars;

    const drill = new THREE.Group();
    const dbody = box(0.06, 0.07, 0.18, vinyl(PALETTE.signal, 0.4));
    dbody.position.z = 0.06;
    drill.add(dbody);
    const grip = box(0.05, 0.12, 0.05, vinyl('#222', 0.5));
    grip.position.set(0, -0.06, 0);
    drill.add(grip);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), aluminium());
    bit.rotation.x = Math.PI / 2;
    bit.position.z = 0.19;
    drill.add(bit);
    drill.position.set(0, 0.02, 0.02);
    this.rHand.add(drill);
    this.props.drill = drill;

    const tablet = box(0.2, 0.28, 0.012, vinyl('#1d1f24', 0.25));
    const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.26), emissiveMat('#9ad0ff'));
    tscr.position.z = 0.007;
    tablet.add(tscr);
    tablet.position.set(-0.05, -0.08, 0.08);
    tablet.rotation.set(-0.9, 0, 0.2);
    this.rHand.add(tablet);
    this.props.tablet = tablet;

    for (const k of Object.keys(this.props)) if (k !== 'glasses') this.props[k].visible = false;
  }

  /** Regenera la boca proyectada sobre la superficie de la cabeza. */
  private updateMouth(open: number, smile: number, width: number) {
    const w = 0.15 * width * lerp(1, 0.62, Math.max(0, open - 0.55) * 1.6);
    const H = 0.13;
    const cy = smile * 0.028;
    const thick = 0.009 + Math.max(0, -smile) * 0.002;
    const upperMid = open * 0.25 * H + Math.max(0, smile) * 0.004;
    const lowerMid = -thick - open * H - Math.max(0, smile) * 0.022;
    const p1u = 2 * upperMid - cy;
    const p1l = 2 * lowerMid - cy;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, cy);
    shape.quadraticCurveTo(0, p1u, w / 2, cy);
    shape.quadraticCurveTo(w / 2 + 0.006, cy - thick * 0.5, w / 2 - 0.002, cy - thick * 0.6);
    shape.quadraticCurveTo(0, p1l, -w / 2 + 0.002, cy - thick * 0.6);
    shape.quadraticCurveTo(-w / 2 - 0.006, cy - thick * 0.5, -w / 2, cy);
    const geo = new THREE.ShapeGeometry(shape, 16);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const y0 = this.mouthY;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i) + y0;
      pos.setXYZ(i, x, y, this.surfZ(x, y, 0.0035));
    }
    pos.needsUpdate = true;
    this.mouth.geometry.dispose();
    this.mouth.geometry = geo;
    // lengua
    const tOpen = Math.max(0, open - 0.2);
    this.tongue.visible = tOpen > 0.02;
    const ty = y0 + lowerMid * 0.6 + 0.006;
    this.tongue.scale.set(w * 0.3, Math.max(0.001, tOpen * H * 0.32), 1);
    this.tongue.position.set(0, ty, this.surfZ(0, ty, 0.0045));
  }

  apply(st: CharState) {
    const p = st.pose, f = st.face;
    this.root.visible = st.visible;
    this.root.position.set(st.pos[0], st.pos[1], st.pos[2]);
    this.root.rotation.y = st.rotY;
    const sq = st.squash;
    this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));

    // Paseo
    const walking = st.walkAmt > 0.001;
    const ph = st.walk;
    const wa = st.walkAmt;
    const swing = walking ? Math.sin(ph) * 0.55 * wa : 0;
    const bob = walking ? Math.abs(Math.cos(ph)) * 0.035 * wa : 0;

    this.hips.position.y = this.spec.build.legLen - p.crouch * 0.25 + bob;
    this.spine.rotation.set(p.spineX + (walking ? 0.06 * wa : 0), p.spineY + swing * 0.15, p.spineZ);
    this.head.rotation.set(p.headX, p.headY, p.headZ);
    this.neck.position.y = this.torsoTop;

    // Brazos
    const armSw = walking ? swing * 0.9 : 0;
    this.lSh.position.y = this.torsoTop - 0.07 + p.shrug * 0.06;
    this.rSh.position.y = this.torsoTop - 0.07 + p.shrug * 0.06;
    this.lSh.rotation.set(-(p.lFwd - armSw), p.lTw, p.lAbd, 'YZX');
    this.rSh.rotation.set(-(p.rFwd + armSw), -p.rTw, -p.rAbd, 'YZX');
    this.lEl.rotation.set(-p.lEl, 0, 0);
    this.rEl.rotation.set(-p.rEl, 0, 0);

    // Piernas (crouch dobla rodillas)
    const kneeC = p.crouch * 1.2;
    this.lHip.rotation.x = -(p.lHip + kneeC * 0.5) + swing;
    this.rHip.rotation.x = -(p.rHip + kneeC * 0.5) - swing;
    this.lKnee.rotation.x = p.lKnee + kneeC + (walking ? Math.max(0, -Math.sin(ph)) * 0.7 * wa : 0);
    this.rKnee.rotation.x = p.rKnee + kneeC + (walking ? Math.max(0, Math.sin(ph)) * 0.7 * wa : 0);

    // Cara
    const lid = Math.max(f.lid, st.blink);
    for (let i = 0; i < 2; i++) {
      const e = this.eyes[i];
      e.lid.rotation.x = lerp(-1.25, 1.62, Math.min(1, lid));
      e.low.rotation.x = lerp(1.2, 0.15, f.low);
      e.group.rotation.set(-st.look[1] * 0.3, st.look[0] * 0.38, 0);
      e.dot.scale.set(0.72 * f.pupil, 0.72 * f.pupil, 0.5);
    }
    const bA = f.browA, bH = f.browH;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const br = this.brows[i];
      const asym = i === 0 ? f.browAsym : -f.browAsym * 0.3;
      const ex = this.eyes[i].group.position.x;
      const y = this.browBase + bH * 0.05 + asym * 0.04;
      br.position.set(ex + side * 0.005, y, this.surfZ(ex, y, 0.006));
      br.rotation.set(0, side * 0.35, Math.PI / 2 + side * (bA * 0.45));
    }
    this.updateMouth(Math.min(1, f.open + st.talk), f.smile, f.width);
    for (const bl of this.blush) (bl.material as THREE.MeshBasicMaterial).opacity = st.blush * 0.45;
    this.sweat.visible = st.sweat > 0.01;
    this.sweat.scale.set(0.8 * st.sweat, 1.3 * st.sweat, 0.8 * st.sweat);
    this.sweat.position.y = this.R * 0.45 - (1 - st.sweat) * 0.05;

    for (const k of Object.keys(this.props)) if (k !== 'glasses') this.props[k].visible = !!st.props[k];
  }

  /** Posición mundial aproximada de la cabeza (para encuadres). */
  headWorld(out = new THREE.Vector3()) {
    this.head.updateWorldMatrix(true, false);
    return this.head.getWorldPosition(out);
  }
}

function emissiveMat(c: string) {
  return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 });
}

export function radiusAt(prof: [number, number][], y: number) {
  for (let i = 1; i < prof.length; i++) {
    if (y <= prof[i][1]) {
      const [r0, y0] = prof[i - 1], [r1, y1] = prof[i];
      return lerp(r0, r1, (y - y0) / Math.max(1e-6, y1 - y0));
    }
  }
  return prof[prof.length - 1][0];
}

export function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}

export { matte };
