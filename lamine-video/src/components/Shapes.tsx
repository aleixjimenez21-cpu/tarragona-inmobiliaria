import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {clamp, pop} from '../lib/anim';
import {C, FONT_BODY, FONT_HEAD} from '../lib/theme';

/* ------------------------------------------------------------------ */
/* Nave industrial (silueta genérica con tejado en diente de sierra)   */
/* ------------------------------------------------------------------ */

const TEETH = 6;
const naveOutline = (() => {
	const x0 = 20;
	const x1 = 580;
	const w = (x1 - x0) / TEETH;
	let d = `M${x0} 330 V130`;
	for (let i = 0; i < TEETH; i++) {
		d += ` L${x0 + i * w} 60 L${x0 + (i + 1) * w} 130`;
	}
	d += ` V330 Z`;
	return d;
})();

const NaveDetails: React.FC<{color: string}> = ({color}) => (
	<g fill="none" stroke={color} strokeWidth={5}>
		{/* persianas */}
		{[70, 430].map((x) => (
			<g key={x}>
				<rect x={x} y={215} width={100} height={115} />
				{[0, 1, 2, 3, 4].map((i) => (
					<line key={i} x1={x} x2={x + 100} y1={238 + i * 20} y2={238 + i * 20} strokeWidth={3} />
				))}
			</g>
		))}
		{/* ventanas corridas */}
		<rect x={210} y={160} width={60} height={30} />
		<rect x={330} y={160} width={60} height={30} />
		<rect x={70} y={160} width={100} height={30} />
		<rect x={430} y={160} width={100} height={30} />
	</g>
);

/**
 * @param lit       0 → 1: cuánto se ilumina la mitad izquierda
 * @param rightLit  0 → 1: cuánto se ilumina la mitad derecha
 * @param split     dibuja la línea que la parte por la mitad
 */
export const Nave: React.FC<{
	width?: number;
	lit?: number;
	rightLit?: number;
	split?: boolean;
	litColor?: string;
	rightColor?: string;
}> = ({width = 600, lit = 0, rightLit = 0, split = false, litColor = C.yellow, rightColor = C.white}) => {
	const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
	return (
		<svg width={width} height={(width * 350) / 600} viewBox="0 0 600 350" style={{overflow: 'visible'}}>
			<defs>
				<clipPath id={`l${id}`}>
					<rect x={0} y={0} width={300} height={350} />
				</clipPath>
				<clipPath id={`r${id}`}>
					<rect x={300} y={0} width={300} height={350} />
				</clipPath>
			</defs>
			<path d={naveOutline} fill="#262626" stroke="#5A5A5A" strokeWidth={6} strokeLinejoin="round" />
			<NaveDetails color="#4A4A4A" />
			<g clipPath={`url(#l${id})`} opacity={lit}>
				<path d={naveOutline} fill={litColor} stroke={litColor} strokeWidth={6} strokeLinejoin="round" />
				<NaveDetails color="#7A6400" />
			</g>
			<g clipPath={`url(#r${id})`} opacity={rightLit}>
				<path d={naveOutline} fill={rightColor} stroke={rightColor} strokeWidth={6} strokeLinejoin="round" />
				<NaveDetails color="#777" />
			</g>
			{split ? (
				<line x1={300} x2={300} y1={20} y2={345} stroke={split && lit > 0.5 && rightLit > 0.5 ? C.bg : C.white} strokeWidth={6} strokeDasharray="18 12" />
			) : null}
			<line x1={0} x2={600} y1={332} y2={332} stroke="#5A5A5A" strokeWidth={6} />
		</svg>
	);
};

/* ------------------------------------------------------------------ */
/* Mansión minimalista con piscina                                     */
/* ------------------------------------------------------------------ */

export const Mansion: React.FC<{width?: number}> = ({width = 600}) => (
	<svg width={width} height={(width * 380) / 600} viewBox="0 0 600 380">
		{/* palmera */}
		<path d="M520 300 Q515 220 530 150" stroke="#5A5A5A" strokeWidth={10} fill="none" />
		<g fill="#3A6B3A">
			<ellipse cx={500} cy={150} rx={45} ry={14} transform="rotate(-20 500 150)" />
			<ellipse cx={560} cy={150} rx={45} ry={14} transform="rotate(20 560 150)" />
			<ellipse cx={530} cy={132} rx={14} ry={40} />
		</g>
		{/* volúmenes */}
		<rect x={60} y={170} width={420} height={130} fill="#262626" stroke="#5A5A5A" strokeWidth={6} />
		<rect x={170} y={80} width={260} height={90} fill="#262626" stroke="#5A5A5A" strokeWidth={6} />
		<rect x={150} y={70} width={300} height={14} fill="#5A5A5A" />
		<rect x={40} y={160} width={460} height={14} fill="#5A5A5A" />
		{/* ventanales iluminados */}
		<g fill={C.yellow} opacity={0.9}>
			<rect x={195} y={100} width={90} height={55} />
			<rect x={305} y={100} width={100} height={55} />
			<rect x={85} y={195} width={110} height={85} />
			<rect x={215} y={195} width={110} height={85} />
			<rect x={345} y={195} width={110} height={85} />
		</g>
		{/* piscina */}
		<rect x={20} y={318} width={560} height={50} rx={8} fill="#1E7FD8" />
		<path d="M40 340 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#8FD0FF" strokeWidth={4} fill="none" />
		<line x1={0} x2={600} y1={305} y2={305} stroke="#5A5A5A" strokeWidth={6} />
	</svg>
);

/* ------------------------------------------------------------------ */
/* Habitación diminuta sin ventana                                     */
/* ------------------------------------------------------------------ */

export const TinyRoom: React.FC<{size?: number}> = ({size = 300}) => (
	<svg width={size} height={size} viewBox="0 0 300 300">
		{/* paredes, sin ventana */}
		<rect x={20} y={20} width={260} height={260} fill="#1A1A1A" stroke="#6A6A6A" strokeWidth={10} />
		{/* bombilla */}
		<line x1={150} x2={150} y1={25} y2={70} stroke="#6A6A6A" strokeWidth={3} />
		<circle cx={150} cy={80} r={11} fill="#BFB27A" />
		{/* cama que ocupa casi todo */}
		<rect x={40} y={175} width={220} height={60} rx={6} fill="#3A3A3A" />
		<rect x={40} y={160} width={60} height={30} rx={8} fill="#D9D9D9" />
		<rect x={100} y={165} width={160} height={30} rx={6} fill="#8A2C27" />
		<rect x={40} y={235} width={10} height={30} fill="#3A3A3A" />
		<rect x={250} y={235} width={10} height={30} fill="#3A3A3A" />
	</svg>
);

/* ------------------------------------------------------------------ */
/* Reloj "< 1 H"                                                       */
/* ------------------------------------------------------------------ */

export const Clock: React.FC<{size?: number; spin?: number}> = ({size = 300, spin = 0}) => (
	<svg width={size} height={size} viewBox="0 0 300 300">
		<circle cx={150} cy={150} r={135} fill="#141414" stroke={C.yellow} strokeWidth={14} />
		{Array.from({length: 12}).map((_, i) => {
			const a = (i / 12) * Math.PI * 2;
			return (
				<line
					key={i}
					x1={150 + Math.sin(a) * 105}
					y1={150 - Math.cos(a) * 105}
					x2={150 + Math.sin(a) * 120}
					y2={150 - Math.cos(a) * 120}
					stroke={C.white}
					strokeWidth={i % 3 === 0 ? 8 : 4}
					strokeLinecap="round"
				/>
			);
		})}
		<line x1={150} y1={150} x2={150} y2={70} stroke={C.white} strokeWidth={10} strokeLinecap="round" transform={`rotate(${spin / 12} 150 150)`} />
		<line x1={150} y1={150} x2={150} y2={45} stroke={C.red} strokeWidth={6} strokeLinecap="round" transform={`rotate(${spin} 150 150)`} />
		<circle cx={150} cy={150} r={12} fill={C.yellow} />
	</svg>
);

/* ------------------------------------------------------------------ */
/* Sello que cae                                                       */
/* ------------------------------------------------------------------ */

export const Stamp: React.FC<{
	at: number;
	text: string;
	color: string;
	fontSize?: number;
	rotate?: number;
	style?: React.CSSProperties;
}> = ({at, text, color, fontSize = 110, rotate = -12, style}) => {
	const frame = useCurrentFrame();
	if (frame < at) return null;
	const p = pop(frame, at, {damping: 12, stiffness: 380, mass: 0.5});
	const scale = interpolate(p, [0, 1], [2.6, 1]);
	const opacity = interpolate(frame - at, [0, 3], [0, 1], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				transform: `rotate(${rotate}deg) scale(${scale})`,
				opacity,
				border: `10px solid ${color}`,
				borderRadius: 18,
				padding: '6px 34px 0',
				fontFamily: FONT_HEAD,
				fontSize,
				color,
				background: 'rgba(11,11,11,0.82)',
				letterSpacing: 4,
				lineHeight: 1.15,
				whiteSpace: 'nowrap',
				boxShadow: `0 0 0 6px rgba(11,11,11,0.6), 0 0 50px ${color}55`,
				...style,
			}}
		>
			{text}
		</div>
	);
};

/* ------------------------------------------------------------------ */
/* Etiqueta tipo rótulo                                                */
/* ------------------------------------------------------------------ */

export const Tag: React.FC<{
	children: React.ReactNode;
	bg?: string;
	color?: string;
	fontSize?: number;
	font?: 'head' | 'body';
	style?: React.CSSProperties;
}> = ({children, bg = C.yellow, color = '#000', fontSize = 64, font = 'head', style}) => (
	<div
		style={{
			background: bg,
			color,
			fontFamily: font === 'head' ? FONT_HEAD : FONT_BODY,
			fontWeight: font === 'body' ? 800 : 400,
			fontSize,
			padding: '10px 30px 6px',
			borderRadius: 14,
			lineHeight: 1.15,
			textAlign: 'center',
			letterSpacing: font === 'head' ? 2 : 0,
			...style,
		}}
	>
		{children}
	</div>
);
