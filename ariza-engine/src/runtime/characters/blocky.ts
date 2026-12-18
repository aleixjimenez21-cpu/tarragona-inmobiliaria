import * as THREE from 'three';
import type { CharacterSpec, CharState } from './rig';

// ─────────────────────────────────────────────────────────────────────────────
// Personaje "de bloques": avatar de videojuego con cabeza de caja redondeada y
// cara pintada (textura que se redibuja cada fotograma según emoción y voz).
// Diseño propio de Ariza; misma interfaz que Character para el director.
// ─────────────────────────────────────────────────────────────────────────────

function plastic(color: string, rough = 0.42) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.8 });
}

function rbox(w: number, h: number, d: number, mat: THREE.Material, r = 0.03) {
  // caja con biselado suave (aspecto plástico de juguete)
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, -(d - r * 2) / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

let shadowTex: THREE.Texture | null = null;
function blob(r: number) {
  if (!shadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.5)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  return m;
}

const BLOCK: Record<string, { hair: string; hairStyle: string; extra?: string }> = {
  ramon: { hair: '#d9d6d0', hairStyle: 'sides' },
  marc: { hair: '#3a2418', hairStyle: 'quiff' },
  toni: { hair: '#1c1410', hairStyle: 'slick', extra: 'sunglasses' },
  fermin: { hair: '#bdb8b0', hairStyle: 'sides', extra: 'glasses' },
  begona: { hair: '#e8c26a', hairStyle: 'bob' },
  quim: { hair: '#4a2c1a', hairStyle: 'cap' },
};

export class BlockCharacter {
  spec: CharacterSpec;
  root = new THREE.Group();
  body = new THREE.Group();
  hips = new THREE.Group();
  torso = new THREE.Group();
  head = new THREE.Group();
  lSh = new THREE.Group(); rSh = new THREE.Group();
  lEl = new THREE.Group(); rEl = new THREE.Group();
  lHip = new THREE.Group(); rHip = new THREE.Group();
  lKnee = new THREE.Group(); rKnee = new THREE.Group();
  rHand = new THREE.Group();
  props: Record<string, THREE.Object3D> = {};
  faceCanvas: HTMLCanvasElement;
  faceCtx: CanvasRenderingContext2D;
  faceTex: THREE.CanvasTexture;
  private LEG = 0.62;
  private TORSO = 0.62;
  private HEAD = 0.46;
  private lastFaceKey = '';

  constructor(spec: CharacterSpec) {
    this.spec = spec;
    const b = BLOCK[spec.id] || { hair: '#333', hairStyle: 'sides' };
    const skin = plastic(spec.skin, 0.5);
    const top = plastic(spec.outfit.top, 0.6);
    const pants = plastic(spec.outfit.pants, 0.65);
    const shoes = plastic(spec.outfit.shoes, 0.5);
    const accent = spec.outfit.topAccent ? plastic(spec.outfit.topAccent, 0.5) : null;

    this.root.add(this.body);
    if (spec.build.height < 0.95) this.root.scale.setScalar(spec.build.height);
    this.body.add(this.hips);
    this.hips.position.y = this.LEG;
    this.hips.add(this.torso);

    // torso (más ancho en el padre y el cuñado)
    const wide = ['ramon', 'toni'].includes(spec.id) ? 1.12 : 1.0;
    const T = rbox(0.56 * wide, this.TORSO, 0.3, top, 0.04);
    T.position.y = this.TORSO / 2;
    this.torso.add(T);
    if (accent) {
      const band = rbox(0.565 * wide, 0.06, 0.305, accent, 0.02);
      band.position.y = this.TORSO * 0.38;
      this.torso.add(band);
    }
    if (spec.outfit.style === 'overall') {
      const den = plastic(spec.outfit.pants, 0.65);
      const bib = rbox(0.4, this.TORSO * 0.5, 0.31, den, 0.03);
      bib.position.y = this.TORSO * 0.25;
      this.torso.add(bib);
      const pk = rbox(0.18, 0.12, 0.02, plastic('#24589a', 0.7), 0.01);
      pk.position.set(0, this.TORSO * 0.34, 0.16);
      this.torso.add(pk);
      for (const sx of [-1, 1]) {
        const st = rbox(0.07, this.TORSO * 0.55, 0.315, den, 0.015);
        st.position.set(sx * 0.15, this.TORSO * 0.68, 0);
        this.torso.add(st);
        const bt = rbox(0.05, 0.05, 0.02, plastic('#FF6A1F', 0.3), 0.01);
        bt.position.set(sx * 0.15, this.TORSO * 0.5, 0.165);
        this.torso.add(bt);
      }
    }
    if (spec.outfit.style === 'hoodie') {
      const pocket = rbox(0.3, 0.12, 0.02, plastic('#202227', 0.7), 0.01);
      pocket.position.set(0, 0.16, 0.155);
      this.torso.add(pocket);
      for (const s of [-1, 1]) {
        const cord = rbox(0.018, 0.14, 0.018, plastic('#eeeeee'), 0.008);
        cord.position.set(s * 0.06, this.TORSO - 0.1, 0.16);
        this.torso.add(cord);
      }
    }
    if (spec.outfit.style === 'polo') {
      const collar = rbox(0.26, 0.05, 0.05, top, 0.02);
      collar.position.set(0, this.TORSO - 0.01, 0.13);
      this.torso.add(collar);
    }

    // cabeza: caja redondeada + cara pintada en la frontal
    this.torso.add(this.head);
    this.head.position.y = this.TORSO + 0.02;
    const H = this.HEAD;
    const skull = rbox(H, H, H * 0.92, skin, 0.09);
    skull.position.y = H / 2;
    this.head.add(skull);
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = this.faceCanvas.height = 256;
    this.faceCtx = this.faceCanvas.getContext('2d')!;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(H * 0.9, H * 0.9), new THREE.MeshStandardMaterial({ map: this.faceTex, transparent: true, roughness: 0.5 }));
    face.position.set(0, H / 2, (H * 0.92) / 2 + 0.002);
    this.head.add(face);

    // pelo de bloques
    const hairM = plastic(b.hair, 0.7);
    if (b.hairStyle === 'sides') {
      for (const s of [-1, 1]) {
        const side = rbox(0.05, H * 0.42, H * 0.8, hairM, 0.02);
        side.position.set(s * (H / 2 + 0.012), H * 0.52, -0.02);
        this.head.add(side);
      }
      const back = rbox(H * 0.95, H * 0.42, 0.05, hairM, 0.02);
      back.position.set(0, H * 0.52, -H * 0.46 - 0.01);
      this.head.add(back);
    } else {
      const capH = b.hairStyle === 'bob' ? H * 0.75 : H * 0.28;
      const cap = rbox(H * 1.06, capH, H * 1.0, hairM, 0.05);
      cap.position.set(0, H - capH / 2 + 0.04, -0.015);
      this.head.add(cap);
      if (b.hairStyle === 'quiff') {
        const q = rbox(H * 0.7, 0.13, H * 0.4, hairM, 0.05);
        q.position.set(0, H + 0.1, H * 0.22);
        q.rotation.x = -0.35;
        this.head.add(q);
      }
      if (b.hairStyle === 'slick') {
        const s2 = rbox(H * 1.02, 0.06, H * 0.9, hairM, 0.03);
        s2.position.set(0, H + 0.07, -0.04);
        this.head.add(s2);
      }
      if (b.hairStyle === 'cap') {
        const capM = plastic('#FF6A1F', 0.45);
        const crown = rbox(H * 1.1, 0.2, H * 1.04, capM, 0.06);
        crown.position.set(0, H + 0.07, -0.01);
        this.head.add(crown);
        const visor = rbox(H * 0.9, 0.05, H * 0.45, capM, 0.02);
        visor.position.set(0, H - 0.0, H * 0.62);
        visor.rotation.x = 0.12;
        this.head.add(visor);
        const logo = rbox(0.16, 0.1, 0.02, plastic('#ffffff', 0.4), 0.02);
        logo.position.set(0, H + 0.08, H * 0.53 + 0.01);
        this.head.add(logo);
      }
      if (b.hairStyle === 'bob') {
        // deja libre la cara
        cap.scale.z = 0.62;
        cap.position.z = -H * 0.2;
        const fringe = rbox(H * 1.04, 0.1, H * 0.4, hairM, 0.04);
        fringe.position.set(0, H + 0.0, H * 0.32);
        this.head.add(fringe);
      }
    }
    if (b.extra === 'sunglasses') {
      const g = rbox(H * 0.9, 0.07, 0.05, plastic('#111', 0.2), 0.02);
      g.position.set(0, H + 0.08, H * 0.25);
      g.rotation.x = -0.3;
      this.head.add(g);
    }

    // brazos (dos tramos para poder doblar el codo)
    for (const side of [1, -1]) {
      const sh = side === 1 ? this.lSh : this.rSh;
      const el = side === 1 ? this.lEl : this.rEl;
      sh.position.set(side * (0.28 * wide + 0.11), this.TORSO - 0.08, 0);
      this.torso.add(sh);
      const upper = rbox(0.2, 0.3, 0.22, spec.outfit.sleeves === 'none' ? skin : top, 0.04);
      upper.position.y = -0.11;
      sh.add(upper);
      el.position.y = -0.27;
      sh.add(el);
      const fore = rbox(0.19, 0.26, 0.21, spec.outfit.sleeves === 'long' ? top : skin, 0.04);
      fore.position.y = -0.1;
      el.add(fore);
      const hand = rbox(0.17, 0.11, 0.19, skin, 0.045);
      hand.position.y = -0.27;
      el.add(hand);
      if (side === -1) {
        this.rHand.position.y = -0.3;
        el.add(this.rHand);
      }
    }
    // piernas
    for (const side of [1, -1]) {
      const hip = side === 1 ? this.lHip : this.rHip;
      const knee = side === 1 ? this.lKnee : this.rKnee;
      hip.position.set(side * 0.13, 0.0, 0);
      this.hips.add(hip);
      const thigh = rbox(0.25, 0.34, 0.28, pants, 0.04);
      thigh.position.y = -0.15;
      hip.add(thigh);
      knee.position.y = -0.31;
      hip.add(knee);
      const shin = rbox(0.24, 0.24, 0.27, pants, 0.04);
      shin.position.y = -0.1;
      knee.add(shin);
      const shoe = rbox(0.26, 0.09, 0.34, shoes, 0.04);
      shoe.position.set(0, -0.26, 0.03);
      knee.add(shoe);
    }

    this.buildProps();
    const sh = blob(0.45);
    this.root.add(sh);
    this.root.scale.setScalar(spec.build.height);
  }

  private buildProps() {
    const P = (name: string, o: THREE.Object3D) => {
      o.visible = false;
      this.rHand.add(o);
      this.props[name] = o;
    };
    const phone = rbox(0.11, 0.2, 0.025, plastic('#15171b', 0.3), 0.012);
    phone.position.set(0, 0.02, 0.1);
    P('phone', phone);
    const remote = rbox(0.06, 0.2, 0.035, plastic('#eeeeee', 0.4), 0.012);
    remote.position.set(0, 0.0, 0.1);
    P('remote', remote);
    const tape = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 10, 20), plastic('#b8b8b8', 0.5));
    tape.position.set(0, 0, 0.11);
    P('tape', tape);
    const drill = new THREE.Group();
    const db = rbox(0.24, 0.1, 0.08, plastic('#f2b705', 0.4), 0.02);
    db.position.set(0.05, 0.02, 0.1);
    drill.add(db);
    P('drill', drill);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 16), plastic('#ffffff', 0.4));
    cup.position.set(0, 0.04, 0.1);
    P('cup', cup);
    const tablet = rbox(0.28, 0.2, 0.02, plastic('#222', 0.3), 0.012);
    tablet.position.set(0, 0.05, 0.12);
    P('tablet', tablet);
  }

  // ── cara pintada ─────────────────────────────────────────────────────────
  private drawFace(st: CharState) {
    const f = st.face;
    const talk = Math.round(st.talk * 6) / 6;
    const key = [f.browA, f.browH, f.lid, f.low, f.pupil, f.smile, f.open, talk, st.look[0], st.look[1], st.blink, st.blush].map((v) => (v ?? 0).toFixed(2)).join(',');
    if (key === this.lastFaceKey) return;
    this.lastFaceKey = key;
    const g = this.faceCtx;
    g.clearRect(0, 0, 256, 256);
    const id = this.spec.id;
    const ink = '#15171b';
    // ojos
    const lid = Math.max(st.blink, Math.min(1, (f.lid ?? 0.12)));
    const ex = 58, ey = 108;
    const lx = st.look[0] * 9, ly = -st.look[1] * 7;
    const eyeH = 46 * (1 - lid * 0.92) * (1 + (f.pupil - 1) * 0.25);
    for (const s of [-1, 1]) {
      const cx = 128 + s * ex;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(cx, ey, 22, Math.max(2, eyeH / 2 + 6), 0, 0, Math.PI * 2);
      g.fill();
      if (eyeH > 6) {
        g.fillStyle = ink;
        g.beginPath();
        g.ellipse(cx + lx, ey + ly, 12 * f.pupil, Math.min(eyeH / 2, 16 * f.pupil), 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(cx + lx + 4, ey + ly - 5, 4, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = ink;
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(cx, ey, 22, Math.max(2, eyeH / 2 + 6), 0, 0, Math.PI * 2);
      g.stroke();
      // ceja
      const ang = (f.browA ?? 0) * 0.6 * s;
      const by = ey - 42 - (f.browH ?? 0) * 18;
      g.save();
      g.translate(cx, by);
      g.rotate(ang);
      g.fillStyle = id === 'ramon' || id === 'fermin' ? '#9a958d' : ink;
      g.fillRect(-24, -6, 48, id === 'ramon' ? 14 : 10);
      g.restore();
    }
    if (id === 'fermin') {
      g.strokeStyle = ink;
      g.lineWidth = 6;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(128 + s * ex, ey, 34, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(128 - ex + 34, ey);
      g.lineTo(128 + ex - 34, ey);
      g.stroke();
    }
    // mejillas
    if ((st.blush ?? 0) > 0.05) {
      g.fillStyle = `rgba(255,90,90,${0.4 * st.blush})`;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(128 + s * 70, 160, 20, 11, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // boca
    const open = Math.max(f.open ?? 0, talk * 0.9);
    const smile = f.smile ?? 0;
    const my = 186;
    const mw = 44 * (f.width ?? 1);
    g.fillStyle = '#3b1218';
    g.strokeStyle = ink;
    g.lineWidth = 5;
    g.beginPath();
    if (open > 0.08) {
      const h = 8 + open * 38;
      g.moveTo(128 - mw, my - smile * 10);
      g.quadraticCurveTo(128, my - 6 - smile * 4, 128 + mw, my - smile * 10);
      g.quadraticCurveTo(128, my + h + smile * 10, 128 - mw, my - smile * 10);
      g.fill();
      g.stroke();
      g.fillStyle = '#e46b78';
      g.beginPath();
      g.ellipse(128, my + h * 0.55, mw * 0.45, h * 0.25, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.moveTo(128 - mw, my - smile * 12);
      g.quadraticCurveTo(128, my + smile * 26, 128 + mw, my - smile * 12);
      g.stroke();
    }
    // bigote (Ramón)
    if (id === 'ramon') {
      g.fillStyle = '#eceae6';
      g.strokeStyle = '#b9b4ab';
      g.lineWidth = 3;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(128 + s * 26, my - 18, 30, 13, s * 0.15, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }
    if (id === 'toni') {
      // barba de tres días
      g.fillStyle = 'rgba(40,30,25,0.25)';
      g.beginPath();
      g.ellipse(128, 200, 80, 42, 0, 0, Math.PI);
      g.fill();
    }
    if (id === 'begona') {
      g.strokeStyle = '#b4233a';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(128 - mw * 0.8, my);
      g.quadraticCurveTo(128, my + 8 + smile * 12, 128 + mw * 0.8, my);
      g.stroke();
    }
    this.faceTex.needsUpdate = true;
  }

  apply(st: CharState) {
    const p = st.pose;
    this.root.visible = st.visible;
    this.root.position.set(st.pos[0], st.pos[1], st.pos[2]);
    this.root.rotation.y = st.rotY;
    const sq = st.squash;
    this.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    const walking = st.walkAmt > 0.001;
    const swing = walking ? Math.sin(st.walk) * 0.6 * st.walkAmt : 0;
    const bob = walking ? Math.abs(Math.cos(st.walk)) * 0.04 * st.walkAmt : 0;
    this.hips.position.y = this.LEG - p.crouch * 0.25 + bob;
    this.torso.rotation.set(p.spineX, p.spineY, p.spineZ);
    this.head.rotation.set(p.headX * 0.8, p.headY, p.headZ);
    const armSw = walking ? swing * 0.9 : 0;
    const shY = this.TORSO - 0.08 + p.shrug * 0.06;
    this.lSh.position.y = shY;
    this.rSh.position.y = shY;
    this.lSh.rotation.set(-(p.lFwd - armSw), p.lTw, p.lAbd * 0.85, 'YZX');
    this.rSh.rotation.set(-(p.rFwd + armSw), -p.rTw, -p.rAbd * 0.85, 'YZX');
    this.lEl.rotation.x = -p.lEl;
    this.rEl.rotation.x = -p.rEl;
    this.lHip.rotation.x = -p.lHip - swing;
    this.rHip.rotation.x = -p.rHip + swing;
    this.lKnee.rotation.x = p.lKnee + (walking ? Math.max(0, -Math.sin(st.walk)) * 0.6 * st.walkAmt : 0);
    this.rKnee.rotation.x = p.rKnee + (walking ? Math.max(0, Math.sin(st.walk)) * 0.6 * st.walkAmt : 0);
    for (const k of Object.keys(this.props)) this.props[k].visible = !!st.props[k];
    this.drawFace(st);
  }

  headWorld(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    return this.head.localToWorld(out.set(0, this.HEAD * 0.55, 0));
  }
}
