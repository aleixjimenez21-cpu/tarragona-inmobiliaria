import {interpolate, random, spring} from 'remotion';
import {FPS} from './timeline';

/** Entrada rápida (spring seco) que empieza en `at`. */
export const pop = (frame: number, at = 0, config: {damping?: number; stiffness?: number; mass?: number} = {}) =>
	spring({
		frame: frame - at,
		fps: FPS,
		config: {damping: 14, stiffness: 220, mass: 0.6, ...config},
	});

/** 0 antes de `at`, 1 después (sin animación). */
export const after = (frame: number, at: number) => (frame >= at ? 1 : 0);

/** Micro-zoom 1,06 → 1 que se relanza en cada inicio de frase. */
export const microZoom = (frame: number, starts: number[]) => {
	const last = [...starts].reverse().find((s) => frame >= s);
	if (last === undefined) return 1.06;
	const p = spring({frame: frame - last, fps: FPS, config: {damping: 200, stiffness: 120}});
	return interpolate(p, [0, 1], [1.06, 1]);
};

/** Shake corto para los golpes. Devuelve un transform CSS. */
export const shake = (frame: number, at: number, duration = 9, intensity = 22) => {
	const t = frame - at;
	if (t < 0 || t > duration) return 'translate(0px, 0px)';
	const decay = 1 - t / duration;
	const x = (random(`sx-${at}-${t}`) - 0.5) * 2 * intensity * decay;
	const y = (random(`sy-${at}-${t}`) - 0.5) * 2 * intensity * decay;
	const r = (random(`sr-${at}-${t}`) - 0.5) * 2 * decay;
	return `translate(${x}px, ${y}px) rotate(${r}deg)`;
};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
