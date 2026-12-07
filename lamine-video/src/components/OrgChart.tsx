import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {clamp, pop} from '../lib/anim';
import {C, FONT_HEAD} from '../lib/theme';
import {Nave} from './Shapes';

/**
 * Esquema de sociedades:
 *   LAMINE → ALLY GLOBAL SL → CAPITALLY PROPERTY SL → 50% NAVE
 *   SU ABOGADO → BASTIDA PANCARANA SL → 50% NAVE
 * Coordenadas locales: 1080 × 930 (zona de escenario).
 */

const BOX_W = 470;
const BOX_H = 112;
const LEFT_X = 270; // centro columna izquierda
const RIGHT_X = 810; // centro columna derecha
const ROW_Y = [10, 190, 370]; // top de cada fila
const NAVE_TOP = 610;
const NAVE_W = 400;

const Box: React.FC<{
	x: number;
	y: number;
	label: string;
	at: number;
	accent: string;
	big?: boolean;
}> = ({x, y, label, at, accent, big}) => {
	const frame = useCurrentFrame();
	const p = pop(frame, at);
	return (
		<div
			style={{
				position: 'absolute',
				left: x - BOX_W / 2,
				top: y,
				width: BOX_W,
				height: BOX_H,
				border: `6px solid ${accent}`,
				background: big ? accent : '#161616',
				color: big ? '#000' : C.white,
				borderRadius: 18,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				fontFamily: FONT_HEAD,
				fontSize: big ? 62 : 46,
				letterSpacing: 1.5,
				paddingTop: 6,
				opacity: p,
				transform: `scale(${0.6 + 0.4 * p})`,
				boxSizing: 'border-box',
				whiteSpace: 'nowrap',
			}}
		>
			{label}
		</div>
	);
};

/** Flecha SVG que se dibuja desde (x1,y1) hasta (x2,y2) empezando en `at`. */
const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; at: number; color: string; label?: string}> = ({
	x1,
	y1,
	x2,
	y2,
	at,
	color,
	label,
}) => {
	const frame = useCurrentFrame();
	const p = interpolate(frame, [at, at + 8], [0, 1], clamp);
	if (p <= 0) return null;
	const len = Math.hypot(x2 - x1, y2 - y1);
	const ang = Math.atan2(y2 - y1, x2 - x1);
	const ex = x1 + (x2 - x1) * p;
	const ey = y1 + (y2 - y1) * p;
	const head = 26;
	const h1 = `${ex - head * Math.cos(ang - 0.5)},${ey - head * Math.sin(ang - 0.5)}`;
	const h2 = `${ex - head * Math.cos(ang + 0.5)},${ey - head * Math.sin(ang + 0.5)}`;
	const mx = (x1 + x2) / 2;
	const my = (y1 + y2) / 2;
	return (
		<g>
			<line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={9} strokeLinecap="round" />
			{p > 0.6 ? <polygon points={`${ex},${ey} ${h1} ${h2}`} fill={color} /> : null}
			{label && p >= 1 && len > 0 ? (
				<g>
					<rect x={mx - 62} y={my - 32} width={124} height={60} rx={12} fill={C.bg} stroke={color} strokeWidth={4} />
					<text x={mx} y={my + 14} textAnchor="middle" fontFamily={FONT_HEAD} fontSize={42} fill={color}>
						{label}
					</text>
				</g>
			) : null}
		</g>
	);
};

export const OrgChart: React.FC<{
	/** frame en el que aparece la rama de Lamine */
	leftAt: number;
	/** frame en el que aparece BASTIDA PANCARANA SL */
	companyAt: number;
	/** frame en el que aparece SU ABOGADO */
	lawyerAt: number;
}> = ({leftAt, companyAt, lawyerAt}) => {
	const frame = useCurrentFrame();
	const naveP = pop(frame, leftAt + 14);
	const rightLit = interpolate(frame, [companyAt + 8, companyAt + 16], [0, 1], clamp);
	const step = 5;
	const bottom = (row: number) => ROW_Y[row] + BOX_H;
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<svg width={1080} height={930} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				{/* rama Lamine */}
				<Arrow x1={LEFT_X} y1={bottom(0) + 8} x2={LEFT_X} y2={ROW_Y[1] - 10} at={leftAt + step} color={C.yellow} />
				<Arrow x1={LEFT_X} y1={bottom(1) + 8} x2={LEFT_X} y2={ROW_Y[2] - 10} at={leftAt + step * 2} color={C.yellow} />
				<Arrow x1={LEFT_X} y1={bottom(2) + 8} x2={540 - 70} y2={NAVE_TOP + 10} at={leftAt + step * 3} color={C.yellow} label="50%" />
				{/* rama abogado */}
				<Arrow x1={RIGHT_X} y1={bottom(2) + 8} x2={540 + 70} y2={NAVE_TOP + 10} at={companyAt + 4} color={C.white} label="50%" />
				<Arrow x1={RIGHT_X} y1={bottom(1) + 8} x2={RIGHT_X} y2={ROW_Y[2] - 10} at={lawyerAt + 4} color={C.white} />
			</svg>

			<Box x={LEFT_X} y={ROW_Y[0]} label="LAMINE" at={leftAt} accent={C.yellow} big />
			<Box x={LEFT_X} y={ROW_Y[1]} label="ALLY GLOBAL SL" at={leftAt + step} accent={C.yellow} />
			<Box x={LEFT_X} y={ROW_Y[2]} label="CAPITALLY PROPERTY SL" at={leftAt + step * 2} accent={C.yellow} />

			<Box x={RIGHT_X} y={ROW_Y[1]} label="SU ABOGADO" at={lawyerAt} accent={C.red} big />
			<Box x={RIGHT_X} y={ROW_Y[2]} label="BASTIDA PANCARANA SL" at={companyAt} accent={C.white} />

			<div
				style={{
					position: 'absolute',
					left: 540 - NAVE_W / 2,
					top: NAVE_TOP + 30,
					opacity: naveP,
					transform: `scale(${0.7 + 0.3 * naveP})`,
				}}
			>
				<Nave width={NAVE_W} lit={1} rightLit={rightLit} split />
			</div>
		</div>
	);
};
