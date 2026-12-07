import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {clamp} from '../lib/anim';
import {C, FONT_HEAD} from '../lib/theme';
import {Clock, Nave} from './Shapes';

/* ================================================================== */
/* Ojos saltones                                                       */
/* ================================================================== */

export const GooglyEye: React.FC<{
	r: number;
	seed?: number;
	/** mirada forzada (-1..1); si no, se mueve sola */
	look?: {x: number; y: number};
	blinkEvery?: number;
}> = ({r, seed = 0, look, blinkEvery = 70}) => {
	const frame = useCurrentFrame();
	const lx = look ? look.x : Math.sin(frame * 0.31 + seed) * 0.6 + Math.sin(frame * 0.07 + seed * 2) * 0.3;
	const ly = look ? look.y : Math.cos(frame * 0.23 + seed) * 0.5;
	const pr = r * 0.48;
	const max = r - pr - r * 0.06;
	const blinkT = (frame + seed * 13) % blinkEvery;
	const lid = blinkT < 5 ? interpolate(blinkT, [0, 2, 5], [0, 1, 0], clamp) : 0;
	return (
		<div style={{position: 'relative', width: r * 2, height: r * 2}}>
			<div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: '#FFF', border: `${Math.max(3, r * 0.09)}px solid #000`, boxSizing: 'border-box'}} />
			<div
				style={{
					position: 'absolute',
					left: r - pr + lx * max,
					top: r - pr + ly * max,
					width: pr * 2,
					height: pr * 2,
					borderRadius: '50%',
					background: '#000',
				}}
			>
				<div style={{position: 'absolute', left: pr * 0.25, top: pr * 0.25, width: pr * 0.5, height: pr * 0.5, borderRadius: '50%', background: '#FFF'}} />
			</div>
			<div style={{position: 'absolute', left: -2, right: -2, top: -2, height: `${lid * 104}%`, background: '#3A3A3A', borderRadius: `${r}px ${r}px ${r * 0.3}px ${r * 0.3}px`}} />
		</div>
	);
};

/* ================================================================== */
/* NAVECITA: la nave industrial con ojos, la "protagonista" absurda    */
/* ================================================================== */

export const Navecita: React.FC<{
	width?: number;
	lit?: number;
	rightLit?: number;
	split?: boolean;
	/** 0 cerrada · 1 abierta del todo */
	mouth?: number;
	look?: {x: number; y: number};
	dance?: boolean;
	crown?: boolean;
	sweat?: boolean;
	legs?: boolean;
	/** escala horizontal extra (engordar) */
	fat?: number;
}> = ({width = 600, lit = 0, rightLit = 0, split = false, mouth = 0, look, dance = false, crown = false, sweat = false, legs = true, fat = 1}) => {
	const frame = useCurrentFrame();
	const k = width / 600;
	const h = (width * 350) / 600;
	const bounce = dance ? Math.abs(Math.sin(frame / 4)) : 0;
	const squash = dance ? 1 - 0.06 * Math.cos(frame / 2) : 1;
	const tilt = dance ? Math.sin(frame / 8) * 6 : 0;
	const eyeR = 46 * k;
	const legSwing = dance ? Math.sin(frame / 4) * 18 : 0;
	return (
		<div
			style={{
				position: 'relative',
				width,
				height: h + (legs ? 60 * k : 0),
				transform: `translateY(${-bounce * 40 * k}px) rotate(${tilt}deg) scale(${fat / squash}, ${squash})`,
				transformOrigin: '50% 100%',
			}}
		>
			{legs ? (
				<svg width={width} height={h + 60 * k} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
					{[0.3, 0.7].map((fx, i) => {
						const x = width * fx;
						const sw = i === 0 ? legSwing : -legSwing;
						return (
							<g key={i} stroke="#000" strokeWidth={12 * k} strokeLinecap="round" fill="none">
								<line x1={x} y1={h - 10 * k} x2={x + sw * k} y2={h + 50 * k} />
								<line x1={x + sw * k} y1={h + 50 * k} x2={x + sw * k + (i === 0 ? -28 : 28) * k} y2={h + 50 * k} />
							</g>
						);
					})}
				</svg>
			) : null}
			<div style={{position: 'absolute', left: 0, top: 0}}>
				<Nave width={width} lit={lit} rightLit={rightLit} split={split} />
			</div>
			{/* ojos */}
			<div style={{position: 'absolute', left: 300 * k - eyeR * 2.6, top: 150 * k, display: 'flex', gap: eyeR * 1.2}}>
				<GooglyEye r={eyeR} seed={1} look={look} />
				<GooglyEye r={eyeR * 1.15} seed={4} look={look} />
			</div>
			{/* boca */}
			<div
				style={{
					position: 'absolute',
					left: 300 * k - 55 * k,
					top: 262 * k - 30 * k * mouth,
					width: 110 * k,
					height: Math.max(10 * k, 90 * k * mouth),
					borderRadius: mouth > 0.1 ? '45% 45% 50% 50%' : 10 * k,
					background: mouth > 0.1 ? '#3A0000' : '#000',
					border: `${6 * k}px solid #000`,
					overflow: 'hidden',
				}}
			>
				{mouth > 0.3 ? <div style={{position: 'absolute', left: '20%', right: '20%', bottom: -10 * k, height: 40 * k, borderRadius: '50%', background: '#FF5A6E'}} /> : null}
			</div>
			{sweat ? (
				<div style={{position: 'absolute', left: width * 0.82, top: 110 * k + ((frame * 3) % 60) * k, fontSize: 60 * k, opacity: 1 - ((frame * 3) % 60) / 60}}>💧</div>
			) : null}
			{crown ? (
				<div style={{position: 'absolute', left: width / 2 - 70 * k, top: -95 * k, fontSize: 140 * k, transform: `rotate(${Math.sin(frame / 5) * 10}deg)`}}>👑</div>
			) : null}
		</div>
	);
};

/* ================================================================== */
/* Reloj que se derrite                                                */
/* ================================================================== */

export const MeltingClock: React.FC<{size: number; at: number}> = ({size, at}) => {
	const frame = useCurrentFrame();
	const t = Math.max(0, frame - at);
	const melt = interpolate(t, [4, 40], [0, 1], clamp);
	return (
		<div style={{position: 'relative', width: size, height: size}}>
			<svg width={0} height={0} style={{position: 'absolute'}}>
				<filter id="melt">
					<feTurbulence type="fractalNoise" baseFrequency={`0.008 ${0.03 + melt * 0.02}`} numOctaves={2} seed={3} />
					<feDisplacementMap in="SourceGraphic" scale={melt * 70} xChannelSelector="R" yChannelSelector="G" />
				</filter>
			</svg>
			<div style={{filter: 'url(#melt)', transform: `scaleY(${1 + melt * 0.35}) skewX(${melt * -8}deg)`, transformOrigin: '50% 0%'}}>
				<Clock size={size} spin={t * 45} />
			</div>
			{/* gotas */}
			{[0.3, 0.55, 0.72].map((fx, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: size * fx,
						top: size * (0.9 + melt * 0.3),
						width: 22,
						height: 20 + melt * (60 + i * 40),
						background: C.yellow,
						borderRadius: '0 0 12px 12px',
						opacity: melt > 0 ? 1 : 0,
					}}
				/>
			))}
		</div>
	);
};

/** Bocadillo de cómic. */
export const Bubble: React.FC<{text: string; size?: number; color?: string; bg?: string; tail?: 'left' | 'right'}> = ({
	text,
	size = 64,
	color = '#000',
	bg = '#FFF',
	tail = 'left',
}) => (
	<div style={{position: 'relative', display: 'inline-block'}}>
		<div style={{background: bg, color, fontFamily: FONT_HEAD, fontSize: size, padding: '10px 28px 4px', borderRadius: 40, border: '6px solid #000', whiteSpace: 'nowrap'}}>{text}</div>
		<div
			style={{
				position: 'absolute',
				bottom: -34,
				[tail]: 50,
				width: 0,
				height: 0,
				borderLeft: '22px solid transparent',
				borderRight: '22px solid transparent',
				borderTop: '40px solid #000',
			}}
		/>
	</div>
);
