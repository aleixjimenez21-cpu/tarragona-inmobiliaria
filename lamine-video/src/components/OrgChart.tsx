import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {clamp, pop} from '../lib/anim';
import {C, FONT_HAND, FONT_HEAD} from '../lib/theme';
import {Navecita} from './Characters';

/**
 * Esquema de sociedades en formato "tablero de conspiración":
 *   LAMINE → ALLY GLOBAL SL → CAPITALLY PROPERTY SL → 50% NAVE
 *   SU ABOGADO → BASTIDA PANCARANA SL → 50% NAVE
 * Coordenadas locales: 1080 × 930 (zona de escenario).
 */

const BOX_W = 470;
const BOX_H = 112;
const LEFT_X = 270;
const RIGHT_X = 810;
const ROW_Y = [10, 190, 370];
const NAVE_TOP = 600;
const NAVE_W = 330;

const Note: React.FC<{x: number; y: number; label: string; at: number; color?: string; big?: boolean; seed: string}> = ({
	x,
	y,
	label,
	at,
	color = '#FFFDF5',
	big,
	seed,
}) => {
	const frame = useCurrentFrame();
	const p = pop(frame, at, {damping: 10, stiffness: 300});
	const rot = (random(seed) - 0.5) * 7;
	return (
		<div
			style={{
				position: 'absolute',
				left: x - BOX_W / 2,
				top: y,
				width: BOX_W,
				height: BOX_H,
				background: color,
				color: '#111',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				fontFamily: FONT_HEAD,
				fontSize: big ? 66 : 46,
				letterSpacing: 1.5,
				paddingTop: 6,
				opacity: p,
				transform: `rotate(${rot}deg) scale(${interpolate(p, [0, 1], [1.8, 1])})`,
				boxSizing: 'border-box',
				whiteSpace: 'nowrap',
				boxShadow: '6px 10px 0 rgba(0,0,0,0.35)',
			}}
		>
			{label}
			<div style={{position: 'absolute', top: -38, left: BOX_W / 2 - 22, fontSize: 52}}>📌</div>
		</div>
	);
};

/** Hilo rojo con caída, que se tensa al aparecer. */
const Yarn: React.FC<{x1: number; y1: number; x2: number; y2: number; at: number; label?: string}> = ({x1, y1, x2, y2, at, label}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [at, at + 8], [0, 1], clamp);
	if (p <= 0) return null;
	const sag = 30 + Math.sin(frame / 6 + x1) * 6;
	const ex = x1 + (x2 - x1) * p;
	const ey = y1 + (y2 - y1) * p;
	const mx = (x1 + ex) / 2;
	const my = (y1 + ey) / 2 + sag * p;
	return (
		<g>
			<path d={`M${x1} ${y1} Q${mx} ${my} ${ex} ${ey}`} stroke="#D0021B" strokeWidth={8} fill="none" strokeLinecap="round" />
			{label && p >= 1 ? (
				<g transform={`rotate(-6 ${mx} ${my})`}>
					<rect x={mx - 70} y={my - 40} width={140} height={74} fill={C.yellow} stroke="#000" strokeWidth={3} />
					<text x={mx} y={my + 18} textAnchor="middle" fontFamily={FONT_HEAD} fontSize={50} fill="#000">
						{label}
					</text>
				</g>
			) : null}
		</g>
	);
};

/** Círculo de rotulador que se dibuja. */
const MarkerCircle: React.FC<{cx: number; cy: number; rx: number; ry: number; at: number}> = ({cx, cy, rx, ry, at}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [at, at + 10], [0, 1], clamp);
	if (p <= 0) return null;
	const len = 2 * Math.PI * Math.max(rx, ry) * 1.15;
	return (
		<ellipse
			cx={cx}
			cy={cy}
			rx={rx}
			ry={ry}
			fill="none"
			stroke={C.red}
			strokeWidth={10}
			strokeDasharray={len}
			strokeDashoffset={len * (1 - p)}
			strokeLinecap="round"
			transform={`rotate(-8 ${cx} ${cy})`}
		/>
	);
};

export const OrgChart: React.FC<{leftAt: number; companyAt: number; lawyerAt: number}> = ({leftAt, companyAt, lawyerAt}) => {
	const frame = useCurrentFrame();
	const naveP = pop(frame, leftAt + 14, {damping: 10});
	const rightLit = interpolate(frame, [companyAt + 8, companyAt + 16], [0, 1], clamp);
	const step = 5;
	const mid = (row: number) => ROW_Y[row] + BOX_H / 2;
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<svg width={1080} height={930} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<Yarn x1={LEFT_X} y1={mid(0)} x2={LEFT_X} y2={mid(1)} at={leftAt + step} />
				<Yarn x1={LEFT_X} y1={mid(1)} x2={LEFT_X} y2={mid(2)} at={leftAt + step * 2} />
				<Yarn x1={LEFT_X} y1={mid(2)} x2={540} y2={NAVE_TOP + 20} at={leftAt + step * 3} label="50%" />
				<Yarn x1={RIGHT_X} y1={mid(2)} x2={540} y2={NAVE_TOP + 20} at={companyAt + 4} label="50%" />
				<Yarn x1={RIGHT_X} y1={mid(1)} x2={RIGHT_X} y2={mid(2)} at={lawyerAt + 4} />
			</svg>
			{/* polaroid de la nave */}
			<div
				style={{
					position: 'absolute',
					left: 540 - (NAVE_W + 40) / 2,
					top: NAVE_TOP,
					background: '#FFF',
					padding: '20px 20px 60px',
					transform: `rotate(${3 + Math.sin(frame / 10)}deg) scale(${naveP})`,
					boxShadow: '8px 12px 0 rgba(0,0,0,0.35)',
				}}
			>
				<div style={{background: '#222', padding: '20px 0 0', width: NAVE_W, display: 'flex', justifyContent: 'center'}}>
					<Navecita width={NAVE_W - 40} lit={1} rightLit={rightLit} split legs={false} look={frame >= lawyerAt ? {x: 0.8, y: -0.8} : {x: -0.8, y: -0.8}} />
				</div>
				<div style={{fontFamily: FONT_HAND, fontSize: 36, textAlign: 'center', marginTop: 8}}>la nave 🏭</div>
				<div style={{position: 'absolute', top: -34, left: (NAVE_W + 40) / 2 - 22, fontSize: 52}}>📌</div>
			</div>

			<Note x={LEFT_X} y={ROW_Y[0]} label="LAMINE" at={leftAt} color={C.yellow} big seed="n0" />
			<Note x={LEFT_X} y={ROW_Y[1]} label="ALLY GLOBAL SL" at={leftAt + step} seed="n1" />
			<Note x={LEFT_X} y={ROW_Y[2]} label="CAPITALLY PROPERTY SL" at={leftAt + step * 2} seed="n2" />
			<Note x={RIGHT_X} y={ROW_Y[1]} label="SU ABOGADO" at={lawyerAt} color="#FFB3B3" big seed="n3" />
			<Note x={RIGHT_X} y={ROW_Y[2]} label="BASTIDA PANCARANA SL" at={companyAt} seed="n4" />

			<svg width={1080} height={930} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<MarkerCircle cx={RIGHT_X} cy={mid(1)} rx={290} ry={95} at={lawyerAt + 6} />
			</svg>
			{frame >= lawyerAt + 12 ? (
				<div style={{position: 'absolute', left: 820, top: 40, fontFamily: FONT_HAND, fontSize: 70, color: C.red, transform: `rotate(12deg) scale(${pop(frame, lawyerAt + 12)})`}}>¡¿?!</div>
			) : null}
		</div>
	);
};
