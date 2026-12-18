import { Pose, Face, NEUTRAL_POSE, NEUTRAL_FACE } from '../characters/rig';
import { lerp, smooth, clamp } from './ease';

// ─────────────────────────────────────────────────────────────────────────────
// Biblioteca reutilizable de poses, emociones y gestos.
// Cada nombre puede usarse directamente desde el archivo del episodio.
// ─────────────────────────────────────────────────────────────────────────────

const P = (o: Partial<Pose>): Pose => ({ ...NEUTRAL_POSE, ...o });

export const POSES: Record<string, Pose> = {
  idle: P({}),
  relaxed: P({ lAbd: 0.08, rAbd: 0.08, lEl: 0.1, rEl: 0.1, spineX: 0.02 }),
  handsHips: P({ lAbd: 0.75, rAbd: 0.75, lFwd: -0.25, rFwd: -0.25, lTw: 1.3, rTw: 1.3, lEl: 1.9, rEl: 1.9, spineX: -0.05 }),
  crossArms: P({ lAbd: 0.25, rAbd: 0.25, lFwd: 0.55, rFwd: 0.55, lTw: 0.9, rTw: 0.9, lEl: 1.95, rEl: 2.05, spineX: -0.06, headX: -0.05 }),
  point: P({ rFwd: 1.45, rAbd: 0.15, rEl: 0.05, rTw: 0, spineY: 0.1 }),
  pointUp: P({ rFwd: 2.7, rAbd: 0.2, rEl: 0.1, headX: -0.25 }),
  pointSelf: P({ rFwd: 0.6, rAbd: -0.35, rTw: 0.6, rEl: 2.1, spineX: -0.06 }),
  shrug: P({ lAbd: 0.55, rAbd: 0.55, lFwd: 0.35, rFwd: 0.35, lTw: -0.9, rTw: -0.9, lEl: 1.4, rEl: 1.4, shrug: 1, headZ: 0.15 }),
  armsUp: P({ lAbd: 2.6, rAbd: 2.6, lEl: 0.25, rEl: 0.25, headX: -0.2, spineX: -0.08 }),
  celebrate: P({ lAbd: 2.3, rAbd: 2.3, lFwd: 0.3, rFwd: 0.3, lEl: 1.1, rEl: 1.1, headX: -0.25, spineX: -0.1 }),
  facepalm: P({ rFwd: 1.55, rAbd: 0.25, rTw: 0.55, rEl: 2.35, headX: 0.32, spineX: 0.12, lAbd: 0.1 }),
  think: P({ rFwd: 1.0, rAbd: -0.05, rTw: 0.5, rEl: 2.35, lFwd: 0.5, lAbd: 0.1, lTw: 0.8, lEl: 1.6, headZ: 0.12, headX: -0.08 }),
  phone: P({ rFwd: 0.95, rAbd: 0.05, rTw: 0.3, rEl: 1.6, headX: 0.32, spineX: 0.05 }),
  phoneUp: P({ rFwd: 1.5, rAbd: 0.1, rTw: 0.25, rEl: 1.2, headX: -0.05 }),
  tablet: P({ rFwd: 0.9, rAbd: 0.0, rTw: 0.4, rEl: 1.5, lFwd: 0.9, lAbd: 0.0, lTw: 0.4, lEl: 1.5, headX: 0.3 }),
  present: P({ rFwd: 0.9, rAbd: 0.7, rTw: -0.8, rEl: 0.5, spineY: 0.12, headY: 0.1 }),
  presentBoth: P({ rFwd: 0.8, rAbd: 0.8, rTw: -0.9, rEl: 0.5, lFwd: 0.8, lAbd: 0.8, lTw: -0.9, lEl: 0.5 }),
  shock: P({ lAbd: 0.9, rAbd: 0.9, lFwd: 0.6, rFwd: 0.6, lTw: -0.5, rTw: -0.5, lEl: 0.7, rEl: 0.7, spineX: -0.12, headX: -0.1, shrug: 0.6 }),
  handsHead: P({ lAbd: 1.5, rAbd: 1.5, lFwd: 1.2, rFwd: 1.2, lTw: 0.3, rTw: 0.3, lEl: 2.4, rEl: 2.4, headX: -0.1, shrug: 0.5 }),
  reachUp: P({ lFwd: 2.45, rFwd: 2.3, lAbd: 0.2, rAbd: 0.05, lEl: 0.35, rEl: 0.5, headX: 0.02, spineX: -0.04 }),
  pull: P({ lFwd: 1.2, rFwd: 1.2, lAbd: 0.05, rAbd: 0.05, lEl: 0.9, rEl: 0.9, spineX: -0.15, crouch: 0.15 }),
  holdOut: P({ rFwd: 1.3, rAbd: 0.0, rTw: 0.2, rEl: 0.6 }),
  sneak: P({ lFwd: 0.9, rFwd: 0.9, lEl: 1.6, rEl: 1.6, lAbd: 0.3, rAbd: 0.3, crouch: 0.35, spineX: 0.25 }),
  sit: P({ lHip: 1.5, rHip: 1.5, lKnee: 1.5, rKnee: 1.5, lFwd: 0.4, rFwd: 0.4, lEl: 0.6, rEl: 0.6 }),
  slouch: P({ lHip: 1.4, rHip: 1.4, lKnee: 1.3, rKnee: 1.3, spineX: -0.35, headX: 0.25, lAbd: 0.4, rAbd: 0.4, lEl: 0.3, rEl: 0.3 }),
  fist: P({ rFwd: 0.5, rAbd: 0.3, rTw: 0.4, rEl: 2.0, lAbd: 0.3, lFwd: 0.5, lTw: 0.4, lEl: 2.0, crouch: 0.1 }),
  dive: P({ lFwd: 2.9, rFwd: 2.9, lEl: 0.1, rEl: 0.1, spineX: 0.4, lHip: -0.6, rHip: -0.4 }),
  run: P({ lFwd: 0.6, rFwd: -0.6, lEl: 1.6, rEl: 1.6, spineX: 0.25 }),
  freeze: P({ lAbd: 0.35, rAbd: 0.35, lEl: 0.3, rEl: 0.3, spineX: 0.05, headX: 0.02, shrug: 0.4 }),
  hero: P({ lAbd: 0.75, rAbd: 0.75, lFwd: -0.25, rFwd: -0.25, lTw: 1.3, rTw: 1.3, lEl: 1.9, rEl: 1.9, spineX: -0.12, headX: -0.12 }),
  wave: P({ rAbd: 2.4, rEl: 1.0, rTw: -0.3 }),
  sitFloor: P({ lHip: 1.45, rHip: 1.35, lKnee: 0.15, rKnee: 0.3, lAbd: 0.5, rAbd: 0.5, lFwd: -0.3, rFwd: -0.3, lEl: 0.2, rEl: 0.2, spineX: -0.1 }),
  hang: P({ lFwd: 3.0, rFwd: 3.0, lAbd: 0.1, rAbd: 0.1, lEl: 0.05, rEl: 0.05, lHip: 0.15, rHip: -0.1, lKnee: 0.3, rKnee: 0.4, headX: 0.05 }),
};

const F = (o: Partial<Face>): Face => ({ ...NEUTRAL_FACE, ...o });

export const FACES: Record<string, Face> = {
  neutral: F({}),
  sleep: F({ lid: 1, smile: 0.15, open: 0.12, browH: -0.1 }),
  happy: F({ smile: 0.85, browH: 0.4, lid: 0.15, low: 0.25 }),
  laugh: F({ smile: 1, open: 0.55, browH: 0.6, lid: 0.55, low: 0.6 }),
  angry: F({ browA: 0.75, browH: -0.4, smile: -0.6, lid: 0.25, pupil: 0.85, width: 0.9 }),
  furious: F({ browA: 1.0, browH: -0.6, smile: -0.8, open: 0.4, lid: 0.2, pupil: 0.7, width: 1.15 }),
  shocked: F({ browH: 1.3, smile: -0.1, open: 0.75, lid: 0, pupil: 0.6, width: 0.7 }),
  smug: F({ smile: 0.7, browAsym: 0.8, lid: 0.42, low: 0.2, browA: 0.1 }),
  sad: F({ browA: -0.7, browH: 0.2, smile: -0.7, lid: 0.3, pupil: 1.2 }),
  suspicious: F({ browA: 0.35, browAsym: -0.6, lid: 0.5, low: 0.55, smile: -0.2, width: 0.75 }),
  panic: F({ browA: -0.8, browH: 1.0, open: 0.7, smile: -0.6, lid: 0, pupil: 0.5, width: 1.1 }),
  proud: F({ smile: 0.8, lid: 0.45, browH: 0.3, low: 0.3 }),
  annoyed: F({ lid: 0.55, browA: 0.25, smile: -0.35, browH: -0.15 }),
  scheming: F({ smile: 0.9, browA: 0.55, lid: 0.35, low: 0.3, width: 1.1 }),
  worried: F({ browA: -0.6, browH: 0.5, smile: -0.3, pupil: 1.1 }),
  dreamy: F({ smile: 0.6, lid: 0.55, browH: 0.5, pupil: 1.3 }),
  determined: F({ browA: 0.5, browH: -0.2, smile: 0.1, lid: 0.3, low: 0.3 }),
  blank: F({ smile: 0, lid: 0.3, pupil: 0.8, browH: 0 }),
  pain: F({ browA: -0.5, browH: 0.3, lid: 0.95, low: 0.8, open: 0.3, smile: -0.8, width: 1.2 }),
};

export function blendPose(a: Pose, b: Pose, k: number): Pose {
  const o: any = {};
  for (const key in a) o[key] = lerp((a as any)[key], (b as any)[key], k);
  return o;
}
export function blendFace(a: Face, b: Face, k: number): Face {
  const o: any = {};
  for (const key in a) o[key] = lerp((a as any)[key], (b as any)[key], k);
  return o;
}

export interface GestureOut {
  pose?: Partial<Pose>;   // aditivo
  face?: Partial<Face>;   // aditivo
  squash?: number;        // multiplicativo
  offset?: [number, number, number];
  rot?: number;           // giro Y extra
  tilt?: number;          // giro X del cuerpo entero (caer)
  roll?: number;
}

const bump = (u: number, a: number, b: number) => (u < a || u > b ? 0 : Math.sin(((u - a) / (b - a)) * Math.PI));

/** Gestos temporales. u = 0..1 dentro de la duración del gesto; t = segundos desde inicio. */
export const GESTURES: Record<string, (u: number, t: number) => GestureOut> = {
  // reacción de sorpresa con squash & stretch
  take: (u) => ({
    squash: 1 - 0.14 * bump(u, 0, 0.18) + 0.16 * bump(u, 0.15, 0.45),
    offset: [0, 0.12 * bump(u, 0.15, 0.5), 0],
    face: { browH: 1.2 * bump(u, 0.1, 1), pupil: -0.4 * bump(u, 0.1, 1) },
  }),
  jump: (u) => ({ squash: 1 - 0.15 * bump(u, 0, 0.15) + 0.12 * bump(u, 0.15, 0.6) - 0.1 * bump(u, 0.85, 1), offset: [0, 0.45 * bump(u, 0.12, 0.88), 0] }),
  hop: (u) => ({ squash: 1 - 0.08 * bump(u, 0, 0.2) + 0.06 * bump(u, 0.2, 0.7), offset: [0, 0.12 * bump(u, 0.2, 0.9), 0] }),
  nod: (u) => ({ pose: { headX: 0.22 * Math.sin(u * Math.PI * 4) * (1 - u) } }),
  shake: (u) => ({ pose: { headY: 0.35 * Math.sin(u * Math.PI * 6) * (1 - u * 0.6) } }),
  laugh: (u, t) => ({ pose: { headX: -0.18 + 0.06 * Math.sin(t * 30), shrug: 0.35 + 0.35 * Math.sin(t * 30), spineX: -0.08 }, face: { open: 0.15 * (1 + Math.sin(t * 30)) } }),
  shiver: (u, t) => ({ offset: [0.012 * Math.sin(t * 90), 0, 0], pose: { shrug: 0.6 } }),
  tremble: (u, t) => ({ offset: [0.006 * Math.sin(t * 70), 0, 0] }),
  stomp: (u) => ({ squash: 1 - 0.1 * bump(u, 0.4, 0.6), pose: { rHip: 0.8 * bump(u, 0, 0.45), rKnee: 1.0 * bump(u, 0, 0.45) } }),
  pullStrap: (u, t) => {
    const c = 0.5 + 0.5 * Math.sin(t * 9);
    return { pose: { lFwd: 1.0 * c - 0.4, rFwd: 1.0 * (1 - c) - 0.4, lEl: 0.5 * c, rEl: 0.5 * (1 - c), spineX: 0.08 * Math.sin(t * 9) }, squash: 1 - 0.02 * c };
  },
  tug: (u, t) => ({ pose: { spineX: -0.12 * (0.5 + 0.5 * Math.sin(t * 14)), crouch: 0.05 * Math.sin(t * 14) } }),
  spin: (u) => ({ rot: Math.PI * 2 * (u < 1 ? 1 - Math.pow(1 - u, 3) : 1) }),
  vibrate: (u, t) => ({ offset: [0.02 * Math.sin(t * 120), 0.01 * Math.sin(t * 97), 0] }),
  bow: (u) => ({ pose: { spineX: 0.6 * bump(u, 0, 1) } }),
  sigh: (u) => ({ pose: { shrug: 0.7 * bump(u, 0, 0.4) - 0.3 * bump(u, 0.4, 1), headX: 0.15 * bump(u, 0.3, 1) }, squash: 1 + 0.03 * bump(u, 0, 0.4) - 0.04 * bump(u, 0.4, 1) }),
  lean: (u) => ({ pose: { spineX: 0.28 * smooth(clamp(u * 4)) * (1 - smooth(clamp((u - 0.8) * 5))), headX: 0.1 } }),
  fallBack: (u) => ({ tilt: -1.5 * Math.min(1, u * 1.6) ** 2, squash: 1 }),
  wobble: (u, t) => ({ roll: 0.15 * Math.sin(t * 18) * (1 - u) }),
  beat: (u) => ({ pose: { rFwd: 0.6 * bump(u, 0, 1), rEl: 0.8 * bump(u, 0, 1), headX: 0.1 * bump(u, 0, 0.5) } }),
  wag: (u, t) => ({ pose: { rFwd: 1.2, rEl: 1.6 + 0.4 * Math.sin(t * 22), rAbd: 0.2 + 0.1 * Math.sin(t * 22), rTw: 0.4 } }),
  run: (u, t) => {
    const ph = t * 16;
    return { pose: { lHip: 0.9 * Math.sin(ph), rHip: -0.9 * Math.sin(ph), lKnee: 0.8 * Math.max(0, Math.sin(ph + 1.2)) + 0.3, rKnee: 0.8 * Math.max(0, -Math.sin(ph + 1.2)) + 0.3, lFwd: -0.9 * Math.sin(ph), rFwd: 0.9 * Math.sin(ph), lEl: 1.5, rEl: 1.5, spineX: 0.25 }, offset: [0, 0.06 * Math.abs(Math.sin(ph)), 0] };
  },
};

/** Tabla de colores por personaje para subtítulos y gráficos. */
export const CHAR_COLORS: Record<string, string> = {
  ramon: '#FF5A1F',
  marc: '#29C5F6',
  toni: '#FF3B3B',
  fermin: '#B48CFF',
  begona: '#FF6FB5',
  narrador: '#FFD23F',
  narradora: '#FFD23F',
  quimvo: '#FF6A1F',
  quim: '#FF6A1F',
  asistente: '#7FD3FF',
};
