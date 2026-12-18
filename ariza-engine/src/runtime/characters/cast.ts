import type { CharacterSpec } from './rig';
import { PALETTE } from '../materials';

// El universo Ariza: cinco personajes originales. Nombres y diseños propios.

const T = (pairs: number[]) => {
  const out: [number, number][] = [];
  for (let i = 0; i < pairs.length; i += 2) out.push([pairs[i], pairs[i + 1]]);
  return out;
};

export const CAST: Record<string, CharacterSpec> = {
  /** RAMÓN — el padre. 40 años de oficio, bigote canoso, polo de trabajo con franja naranja. */
  ramon: {
    id: 'ramon',
    name: 'Ramón',
    skin: PALETTE.skinB,
    build: {
      height: 1.0,
      torso: T([0, 0, 0.2, 0, 0.27, 0.09, 0.3, 0.22, 0.285, 0.36, 0.25, 0.48, 0.2, 0.56, 0.11, 0.62, 0, 0.64]),
      legLen: 0.6,
      headR: 0.302,
      headScale: [1.02, 0.98, 0.95],
      shoulderW: 0.25,
      armThick: 0.052,
    },
    outfit: { top: '#1F3A5F', topAccent: PALETTE.signal, sleeves: 'short', pants: '#3b3f45', shoes: '#2a2522', style: 'polo' },
    hair: { style: 'bald-sides', color: '#d9d6d0' },
    face: { iris: '#4f6f82',  nose: 'bulb', moustache: '#e4e1dc', browColor: '#cfcac2', browThick: 1.5, eyeScale: 1.1 },
    accessories: ['pencil'],
  },
  /** MARC — el hijo. Tupé, sudadera, auriculares, quiere domotizar hasta el buzón. */
  marc: {
    id: 'marc',
    name: 'Marc',
    skin: PALETTE.skinA,
    build: {
      height: 1.02,
      torso: T([0, 0, 0.17, 0, 0.2, 0.1, 0.21, 0.26, 0.225, 0.42, 0.21, 0.52, 0.12, 0.6, 0, 0.62]),
      legLen: 0.66,
      headR: 0.291,
      headScale: [0.98, 1.03, 0.95],
      shoulderW: 0.23,
      armThick: 0.045,
    },
    outfit: { top: '#2B2D33', sleeves: 'long', pants: '#5a6c86', shoes: '#f4f4f4', style: 'hoodie' },
    hair: { style: 'quiff', color: '#3a2418' },
    face: { iris: '#5b3a22',  nose: 'small', browColor: '#2e1c12', browThick: 1.15, eyeScale: 1.2 },
    accessories: ['airpods'],
  },
  /** TONI — el cuñado. Tirantes, cadena dorada, gafas de sol en la cabeza y cinta americana. */
  toni: {
    id: 'toni',
    name: 'Toni',
    skin: PALETTE.skinC,
    build: {
      height: 0.98,
      torso: T([0, 0, 0.21, 0, 0.27, 0.1, 0.285, 0.24, 0.27, 0.4, 0.25, 0.5, 0.15, 0.58, 0, 0.6]),
      legLen: 0.58,
      headR: 0.297,
      headScale: [1.05, 0.97, 0.96],
      shoulderW: 0.26,
      armThick: 0.056,
    },
    outfit: { top: '#E23B3B', sleeves: 'none', pants: '#2f6fb0', shoes: '#f2f2f2', style: 'tank' },
    hair: { style: 'slick', color: '#1c1410' },
    face: { iris: '#3f6a45',  nose: 'long', stubble: true, glasses: 'sun-head', browColor: '#1c1410', browThick: 1.35, eyeScale: 1.1 },
    accessories: ['chain'],
  },
  /** FERMÍN — el vecino del 3º. Bata, peinado cortinilla y gafas que le agrandan los ojos. */
  fermin: {
    id: 'fermin',
    name: 'Fermín',
    skin: PALETTE.skinD,
    build: {
      height: 0.95,
      torso: T([0, 0, 0.2, 0, 0.24, 0.1, 0.25, 0.25, 0.235, 0.4, 0.2, 0.5, 0.11, 0.58, 0, 0.6]),
      legLen: 0.55,
      headR: 0.302,
      headScale: [1.0, 1.04, 0.95],
      shoulderW: 0.22,
      armThick: 0.045,
    },
    outfit: { top: '#7B5EA7', topAccent: '#5a3f86', sleeves: 'long', pants: '#7B5EA7', shoes: '#7a4b2f', style: 'robe' },
    hair: { style: 'combover', color: '#8a8580' },
    face: { iris: '#7a5a32',  nose: 'button', glasses: 'round-big', browColor: '#8a8580', browThick: 1.0, eyeScale: 1.45 },
    accessories: [],
  },
  /** BEGOÑA — la clienta imposible. Melena bob, gafas de sol, americana roja y prisa. */
  begona: {
    id: 'begona',
    name: 'Begoña',
    skin: PALETTE.skinD,
    build: {
      height: 0.98,
      torso: T([0, 0, 0.19, 0, 0.215, 0.1, 0.2, 0.22, 0.225, 0.38, 0.215, 0.5, 0.12, 0.58, 0, 0.6]),
      legLen: 0.64,
      headR: 0.286,
      headScale: [0.98, 1.04, 0.95],
      shoulderW: 0.22,
      armThick: 0.042,
    },
    outfit: { top: '#C0263A', topAccent: '#f2efe9', sleeves: 'long', pants: '#22252b', shoes: '#111111', style: 'blazer' },
    hair: { style: 'bob', color: '#E9C46A' },
    face: { iris: '#3f6890',  nose: 'small', glasses: 'sun-head', browColor: '#8b6a2e', browThick: 0.9, eyeScale: 1.18, lips: '#b4233a' },
    accessories: [],
  },
  /** QUIM — el protagonista del formato "En este pueblo…". Chaval del barrio, gorra naranja y peto de trabajo. */
  quim: {
    id: 'quim',
    name: 'Quim',
    skin: PALETTE.skinA,
    build: {
      height: 0.84,
      torso: T([0, 0, 0.17, 0, 0.2, 0.1, 0.21, 0.26, 0.225, 0.42, 0.21, 0.52, 0.12, 0.6, 0, 0.62]),
      legLen: 0.6,
      headR: 0.3,
      headScale: [1, 1, 0.95],
      shoulderW: 0.22,
      armThick: 0.045,
    },
    outfit: { top: '#F4F1EA', sleeves: 'short', pants: '#2F6DB5', shoes: '#FF6A1F', style: 'overall' },
    hair: { style: 'quiff', color: '#4a2c1a' },
    face: { iris: '#5b3a22', nose: 'small', browColor: '#2e1c12', browThick: 1.2, eyeScale: 1.3 },
    accessories: [],
  },
};
