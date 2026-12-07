import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {clamp} from '../lib/anim';
import {C, FONT_HEAD} from '../lib/theme';

/* ================================================================== */
/* FONDOS (pantalla completa, 1080 × 1920)                             */
/* ================================================================== */

/** Rayos de sol giratorios. */
export const Sunburst: React.FC<{a: string; b: string; speed?: number; rays?: number; cy?: string; glow?: string}> = ({
	a,
	b,
	speed = 0.6,
	rays = 18,
	cy = '38%',
	glow,
}) => {
	const frame = useCurrentFrame();
	const step = 360 / rays / 2;
	return (
		<AbsoluteFill>
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${frame * speed}deg at 50% ${cy}, ${a} 0deg ${step}deg, ${b} ${step}deg ${step * 2}deg)`,
				}}
			/>
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at 50% ${cy}, ${glow ?? 'transparent'} 0%, transparent 35%, rgba(0,0,0,0.55) 85%)`,
				}}
			/>
		</AbsoluteFill>
	);
};

const SUN_MASK =
	'linear-gradient(180deg, #000 0%, #000 48%, transparent 48%), repeating-linear-gradient(180deg, #000 0 30px, transparent 30px 44px)';

/** Atardecer vaporwave con retícula en perspectiva que avanza. */
export const VaporGrid: React.FC<{hueShift?: number}> = ({hueShift = 0}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #12002E 0%, #3B0A6B 38%, #FF4FD8 62%, #12002E 62.2%)', filter: `hue-rotate(${hueShift}deg)`}}>
			{/* sol a rayas */}
			<div
				style={{
					position: 'absolute',
					left: 540 - 330,
					top: 560,
					width: 660,
					height: 660,
					borderRadius: '50%',
					background: `linear-gradient(180deg, ${C.yellow} 0%, ${C.orange} 45%, ${C.pink} 100%)`,
					WebkitMaskImage: SUN_MASK,
					maskImage: SUN_MASK,
					clipPath: 'inset(0 0 4.5% 0)',
					boxShadow: '0 0 160px rgba(255,79,216,0.8)',
				}}
			/>
			{/* suelo */}
			<div style={{position: 'absolute', left: -1200, right: -1200, top: 1190, height: 1400, perspective: 500, overflow: 'hidden'}}>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						transform: 'rotateX(72deg)',
						transformOrigin: '50% 0%',
						backgroundImage: `linear-gradient(${C.cyan} 3px, transparent 3px), linear-gradient(90deg, ${C.cyan} 3px, transparent 3px)`,
						backgroundSize: '120px 120px',
						backgroundPosition: `0px ${(frame * 9) % 120}px`,
						boxShadow: 'inset 0 200px 200px #12002E',
					}}
				/>
			</div>
		</AbsoluteFill>
	);
};

/** Puntos de trama (halftone) que se desplazan. */
export const Halftone: React.FC<{bg: string; dot: string; size?: number; speed?: number}> = ({bg, dot, size = 34, speed = 1.2}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill
			style={{
				background: bg,
				backgroundImage: `radial-gradient(${dot} 28%, transparent 30%)`,
				backgroundSize: `${size}px ${size}px`,
				backgroundPosition: `${frame * speed}px ${frame * speed * 0.6}px`,
			}}
		/>
	);
};

/** Pared de corcho (tablero de conspiración). */
export const Cork: React.FC = () => (
	<AbsoluteFill
		style={{
			background: '#9C6B3C',
			backgroundImage: [
				'radial-gradient(rgba(60,30,10,0.45) 1.5px, transparent 2px)',
				'radial-gradient(rgba(255,220,170,0.25) 1px, transparent 1.6px)',
				'radial-gradient(circle at 50% 45%, transparent 40%, rgba(0,0,0,0.6) 100%)',
			].join(', '),
			backgroundSize: '9px 11px, 13px 7px, 100% 100%',
		}}
	/>
);

/** Papel blanco "serio". */
export const Paper: React.FC = () => (
	<AbsoluteFill
		style={{
			background: '#F1EFE8',
			backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 58px, rgba(0,80,160,0.12) 58px 60px)',
		}}
	/>
);

/** Cielo de atardecer de Miami con palmeras. */
export const Sunset: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #2B0B4F 0%, #B0246E 40%, #FF7A3D 70%, #FFC24D 100%)'}}>
			<div
				style={{
					position: 'absolute',
					left: 540 - 380,
					top: 900 + Math.sin(frame / 20) * 10,
					width: 760,
					height: 760,
					borderRadius: '50%',
					background: 'radial-gradient(circle, #FFE76B 0%, #FF8A3D 70%, transparent 71%)',
					opacity: 0.55,
				}}
			/>
			{[90, 960].map((x, i) => (
				<div key={x} style={{position: 'absolute', left: x - 120, top: 1100, fontSize: 340, opacity: 0.35, filter: 'brightness(0)', transform: `rotate(${Math.sin(frame / 15 + i) * 4}deg)`, transformOrigin: '50% 100%'}}>
					🌴
				</div>
			))}
		</AbsoluteFill>
	);
};

/** Estadio: fondo oscuro con focos que barren. */
export const Stadium: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 30%, #1B2A1B 0%, #050805 70%)'}}>
			{[0, 1, 2, 3].map((i) => {
				const ang = Math.sin(frame / 9 + i * 1.7) * 28 + (i - 1.5) * 18;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 140 + i * 270,
							top: -100,
							width: 220,
							height: 2400,
							transformOrigin: '50% 0%',
							transform: `rotate(${ang}deg)`,
							background: 'linear-gradient(180deg, rgba(255,255,220,0.55), rgba(255,255,220,0) 70%)',
							clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)',
							mixBlendMode: 'screen',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/** Fondo partido en diagonal (modo versus). */
export const Versus: React.FC<{left: string; right: string; flip: boolean}> = ({left, right, flip}) => (
	<AbsoluteFill style={{background: flip ? right : left}}>
		<AbsoluteFill style={{background: flip ? left : right, clipPath: 'polygon(0 54%, 100% 40%, 100% 100%, 0 100%)'}} />
		<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, transparent 30%, rgba(0,0,0,0.6) 100%)'}} />
	</AbsoluteFill>
);

/** Palabras gigantes huecas que cruzan el fondo en diagonal. */
export const Marquee: React.FC<{text: string; color?: string; opacity?: number; speed?: number}> = ({
	text,
	color = C.white,
	opacity = 0.12,
	speed = 7,
}) => {
	const frame = useCurrentFrame();
	// Filas cortas (3 repeticiones) dentro de una caja de 2600 px: capas de más de ~16000 px
	// superan la textura máxima de la GPU y Chrome pinta el frame en mosaico.
	const row = `${text} · `.repeat(3);
	return (
		<AbsoluteFill style={{overflow: 'hidden', opacity}}>
			<div style={{position: 'absolute', left: -760, top: 200, width: 2600, overflow: 'hidden', transform: 'rotate(-12deg)'}}>
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<div
						key={i}
						style={{
							fontFamily: FONT_HEAD,
							fontSize: 230,
							lineHeight: 1.05,
							whiteSpace: 'nowrap',
							color: 'transparent',
							WebkitTextStroke: `4px ${color}`,
							transform: `translateX(${((i % 2 ? 1 : -1) * frame * speed) % 1400 - (i % 2 ? 1400 : 0)}px)`,
						}}
					>
						{row}
					</div>
				))}
			</div>
		</AbsoluteFill>
	);
};

/* ================================================================== */
/* CAPAS DE ACABADO                                                    */
/* ================================================================== */

/** Grano de película + scanlines + viñeta (encima de todo). */
export const FilmLook: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<svg width={360} height={640} style={{position: 'absolute', left: 0, top: 0, transform: 'scale(3)', transformOrigin: '0 0', opacity: 0.16, mixBlendMode: 'overlay'}}>
				<filter id="grain">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} stitchTiles="stitch" />
					<feColorMatrix type="saturate" values="0" />
				</filter>
				<rect width="100%" height="100%" filter="url(#grain)" />
			</svg>
			<AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(180deg, rgba(0,0,0,0.12) 0 2px, transparent 2px 5px)'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
		</AbsoluteFill>
	);
};

/** Flash blanco de 3 frames (cortes y golpes). */
export const Flash: React.FC<{at: number[]; color?: string; strength?: number}> = ({at, color = '#FFF', strength = 0.85}) => {
	const frame = useCurrentFrame();
	const o = Math.max(0, ...at.map((a) => (frame < a ? 0 : interpolate(frame - a, [0, 1, 4], [strength, strength * 0.7, 0], clamp))));
	if (o <= 0) return null;
	return <AbsoluteFill style={{background: color, opacity: o, pointerEvents: 'none'}} />;
};

/* ================================================================== */
/* PARTÍCULAS                                                          */
/* ================================================================== */

/** Lluvia de emojis desde arriba (coordenadas de pantalla completa). */
export const EmojiRain: React.FC<{
	at: number;
	emojis: string[];
	count?: number;
	seed?: string;
	duration?: number;
	minSize?: number;
	maxSize?: number;
	fall?: number;
}> = ({at, emojis, count = 18, seed = 'rain', duration = 60, minSize = 70, maxSize = 140, fall = 1}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0) return null;
	return (
		<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
			{Array.from({length: count}).map((_, i) => {
				const r = (k: string) => random(`${seed}-${k}-${i}`);
				const delay = r('d') * duration * 0.6;
				const lt = t - delay;
				if (lt < 0) return null;
				const speed = (22 + r('v') * 22) * fall;
				const y = -200 + lt * speed;
				if (y > 2100) return null;
				const x = r('x') * 1080 - 60 + Math.sin(lt / 8 + i) * 25;
				const size = minSize + r('s') * (maxSize - minSize);
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, fontSize: size, transform: `rotate(${(r('r') - 0.5) * 60 + lt * (r('w') - 0.5) * 12}deg)`}}>
						{emojis[i % emojis.length]}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** Explosión radial con gravedad, centrada en (x, y) del contenedor. */
export const Burst: React.FC<{
	at: number;
	x: number;
	y: number;
	items: string[];
	count?: number;
	seed?: string;
	power?: number;
	size?: number;
	gravity?: number;
}> = ({at, x, y, items, count = 14, seed = 'burst', power = 34, size = 80, gravity = 1.6}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0 || t > 45) return null;
	return (
		<div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none'}}>
			{Array.from({length: count}).map((_, i) => {
				const r = (k: string) => random(`${seed}-${k}-${i}`);
				const ang = (i / count) * Math.PI * 2 + r('a') * 0.5;
				const v = power * (0.55 + r('v') * 0.6);
				const px = x + Math.cos(ang) * v * t;
				const py = y + Math.sin(ang) * v * t + 0.5 * gravity * t * t;
				const s = size * (0.7 + r('s') * 0.6);
				const o = interpolate(t, [0, 30, 45], [1, 1, 0], clamp);
				const it = items[i % items.length];
				const isText = it.length > 2 && !/\p{Extended_Pictographic}/u.test(it);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: px - s / 2,
							top: py - s / 2,
							fontSize: s,
							lineHeight: 1,
							opacity: o,
							transform: `rotate(${t * (r('w') - 0.5) * 30}deg)`,
							fontFamily: isText ? FONT_HEAD : undefined,
							color: isText ? C.yellow : undefined,
						}}
					>
						{it}
					</div>
				);
			})}
		</div>
	);
};

/** Confeti de papelitos de colores. */
export const Confetti: React.FC<{at: number; seed?: string; count?: number}> = ({at, seed = 'conf', count = 70}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0) return null;
	const colors = [C.yellow, C.red, C.green, C.cyan, C.pink, C.white];
	return (
		<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
			{Array.from({length: count}).map((_, i) => {
				const r = (k: string) => random(`${seed}-${k}-${i}`);
				const x0 = r('x') * 1080;
				const vx = (r('vx') - 0.5) * 30;
				const vy = -30 - r('vy') * 25;
				const px = x0 + vx * t + Math.sin(t / 4 + i) * 20;
				const py = 1500 + vy * t + 0.9 * t * t;
				if (py > 2000 && t > 10) return null;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: px,
							top: py,
							width: 22,
							height: 36,
							background: colors[i % colors.length],
							transform: `rotate(${t * 20 * (r('w') - 0.5)}deg) scaleX(${Math.cos(t / 3 + i)})`,
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/** Lluvia triste (líneas azules). */
export const SadRain: React.FC<{width: number; height: number; seed?: string}> = ({width, height, seed = 'sad'}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none'}}>
			{Array.from({length: 26}).map((_, i) => {
				const r = (k: string) => random(`${seed}-${k}-${i}`);
				const y = ((frame * (40 + r('v') * 20) + r('o') * height) % (height + 100)) - 100;
				return <div key={i} style={{position: 'absolute', left: r('x') * width, top: y, width: 4, height: 60, background: 'rgba(120,170,255,0.55)', transform: 'rotate(12deg)'}} />;
			})}
		</div>
	);
};
