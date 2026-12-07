import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {clamp, microZoom, shake} from '../lib/anim';
import {phraseStarts, SCENES, SceneTiming} from '../lib/timeline';
import {C, STAGE} from '../lib/theme';

/** Intensidad (0..1) del golpe más reciente. Sin filtros CSS: en capas grandes Chrome los pinta mal. */
const hitAmount = (frame: number, hits: number[]) =>
	Math.max(0, ...hits.map((h) => (frame < h ? 0 : interpolate(frame - h, [0, 2, 8], [1, 0.7, 0], clamp))));

const WHIPS = [
	{x: -1, y: 0},
	{x: 0, y: 1},
	{x: 1, y: 0},
	{x: 0, y: -1},
];

/**
 * Contenedor común de cada escena:
 * - fondo a pantalla completa (`backdrop`), con un poco de parallax;
 * - cámara: entrada en barrido (whip-pan), deriva "a mano", micro-zoom 1,06 → 1 en cada frase;
 * - golpes: shake + sacudida en skew + 2 frames con colores invertidos.
 */
export const SceneShell: React.FC<{
	scene: SceneTiming;
	shakeAt?: number[];
	hits?: number[];
	backdrop?: React.ReactNode;
	children: React.ReactNode;
	overlay?: React.ReactNode;
}> = ({scene, shakeAt = [], hits, backdrop, children, overlay}) => {
	const frame = useCurrentFrame();
	const idx = SCENES.findIndex((s) => s.id === scene.id);
	const whip = WHIPS[Math.max(0, idx) % WHIPS.length];
	const w = idx > 0 ? interpolate(frame, [0, 6], [1, 0], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)}) : 0;
	const zoom = microZoom(frame, phraseStarts(scene));
	const shakes = shakeAt.map((s) => shake(frame, s, 10, 30)).join(' ');
	const driftR = Math.sin(frame / 22) * 0.9;
	const driftX = Math.sin(frame / 31) * 8;
	const driftY = Math.cos(frame / 27) * 6;
	const allHits = hits ?? shakeAt;
	const hit = hitAmount(frame, allHits);
	const invert = allHits.some((h) => frame >= h && frame < h + 2);

	return (
		<AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
			<AbsoluteFill
				style={{
					transform: `translate(${whip.x * w * 500}px, ${whip.y * w * 700}px) scale(${1.04 + (zoom - 1) * 0.5}) rotate(${driftR * 0.4}deg)`,
				}}
			>
				{backdrop}
			</AbsoluteFill>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: STAGE.top,
					height: STAGE.height,
					transform: `translate(${whip.x * w * 900 + driftX}px, ${whip.y * w * 1200 + driftY}px) ${shakes} rotate(${driftR}deg) scale(${zoom * (1 + hit * 0.05)}) skewX(${hit * 6}deg)`,
					transformOrigin: '50% 50%',
				}}
			>
				{children}
			</div>
			{overlay}
			{/* golpe: 2 frames con colores invertidos */}
			{invert ? <AbsoluteFill style={{background: '#FFF', mixBlendMode: 'difference', pointerEvents: 'none'}} /> : null}
		</AbsoluteFill>
	);
};
