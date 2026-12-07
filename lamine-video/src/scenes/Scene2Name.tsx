import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {SceneShell} from '../components/SceneShell';
import {Stamp} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_BODY, FONT_HEAD} from '../lib/theme';

const GLITCH = 8; // frames de glitch

/** Logo "cripto" cutre (versión broma). */
const CryptoLogo: React.FC = () => {
	const frame = useCurrentFrame();
	const p = pop(frame, 0);
	const hue = (frame * 6) % 360;
	const candles = [40, 70, 55, 110, 95, 160, 140, 220, 200, 300];
	const grow = interpolate(frame, [4, 40], [0, 1], clamp);
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<div
				style={{
					position: 'absolute',
					top: 0,
					width: '100%',
					display: 'flex',
					justifyContent: 'center',
				}}
			>
				<div
					style={{
						fontFamily: FONT_BODY,
						fontWeight: 800,
						fontSize: 34,
						color: '#000',
						background: '#FF5EDB',
						padding: '8px 22px',
						borderRadius: 40,
						transform: `rotate(-3deg)`,
					}}
				>
					🤡 VERSIÓN CRIPTO (ES BROMA)
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					top: 110,
					width: '100%',
					textAlign: 'center',
					transform: `scale(${0.5 + 0.5 * p})`,
				}}
			>
				<div
					style={{
						fontFamily: FONT_HEAD,
						fontSize: 190,
						lineHeight: 1,
						backgroundImage: `linear-gradient(90deg, hsl(${hue},100%,60%), #FFD400, hsl(${(hue + 160) % 360},100%,60%))`,
						WebkitBackgroundClip: 'text',
						backgroundClip: 'text',
						color: 'transparent',
						filter: 'drop-shadow(0 0 30px rgba(255,94,219,0.6))',
					}}
				>
					CAPITALLY
				</div>
				<div
					style={{
						fontFamily: FONT_HEAD,
						fontSize: 112,
						lineHeight: 1.05,
						color: C.white,
						letterSpacing: 10,
						textShadow: '0 0 30px #00E5FF',
					}}
				>
					PROPERTY SL
				</div>
			</div>
			{/* brillos */}
			{Array.from({length: 9}).map((_, i) => {
				const x = 80 + random(`spx${i}`) * 900;
				const y = 90 + random(`spy${i}`) * 380;
				const tw = Math.abs(Math.sin((frame + i * 7) / 5));
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, fontSize: 50 + 30 * tw, opacity: tw}}>
						✨
					</div>
				);
			})}
			{/* cohete */}
			<div
				style={{
					position: 'absolute',
					left: interpolate(frame, [0, 60], [80, 820], clamp),
					top: interpolate(frame, [0, 60], [820, 470], clamp),
					fontSize: 140,
				}}
			>
				🚀
			</div>
			{/* gráfico que sube */}
			<svg width={1080} height={400} style={{position: 'absolute', top: 520, left: 0}}>
				{candles.map((h, i) => {
					const hh = h * grow;
					return <rect key={i} x={110 + i * 88} y={390 - hh} width={52} height={hh} rx={6} fill={C.green} />;
				})}
				<polyline
					points={candles.map((h, i) => `${136 + i * 88},${390 - h * grow - 20}`).join(' ')}
					fill="none"
					stroke={C.yellow}
					strokeWidth={8}
					strokeLinejoin="round"
				/>
			</svg>
		</div>
	);
};

/** Ficha seria de registro mercantil. */
const Registry: React.FC<{at: number; stampAt: number}> = ({at, stampAt}) => {
	const frame = useCurrentFrame();
	const p = pop(frame, at, {damping: 20, stiffness: 300});
	const rows: [string, string][] = [
		['Denominación', 'CAPITALLY PROPERTY SL'],
		['Alta', '02/06/2026'],
		['Capital', '3.000 €'],
	];
	return (
		<div
			style={{
				position: 'absolute',
				top: 140,
				left: 90,
				right: 90,
				transform: `translateY(${(1 - p) * 60}px)`,
				opacity: p,
			}}
		>
			<div
				style={{
					background: '#F2F2F2',
					borderRadius: 18,
					overflow: 'hidden',
					fontFamily: FONT_BODY,
					color: '#111',
					boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
				}}
			>
				<div style={{background: '#1C1C1C', color: '#F2F2F2', padding: '22px 40px', fontSize: 34, fontWeight: 800, letterSpacing: 4}}>
					FICHA · REGISTRO MERCANTIL
				</div>
				{rows.map(([k, v]) => (
					<div key={k} style={{padding: '26px 40px', borderBottom: '2px solid #D5D5D5'}}>
						<div style={{fontSize: 30, color: '#666', fontWeight: 600}}>{k}</div>
						<div style={{fontSize: 56, fontWeight: 800, marginTop: 4}}>{v}</div>
					</div>
				))}
			</div>
			<Stamp at={stampAt} text="REAL ✅" color={C.green} fontSize={120} rotate={-10} style={{right: -30, bottom: -110}} />
		</div>
	);
};

export const Scene2Name: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tReal = beat(scene, 'pero');
	const tStamp = Math.max(beat(scene, 'real'), tReal + GLITCH + 4);
	const glitching = frame >= tReal && frame < tReal + GLITCH;
	const g = frame - tReal;

	return (
		<SceneShell scene={scene}>
			{frame < tReal + GLITCH ? (
				<div style={{position: 'absolute', inset: 0}}>
					{glitching ? (
						// glitch: copias desplazadas en rojo/cian + cortes horizontales
						<>
							<div style={{position: 'absolute', inset: 0, opacity: 0.6}}>
								<CryptoLogo />
							</div>
							<div style={{position: 'absolute', inset: 0, transform: `translateX(${18 + g * 4}px)`, mixBlendMode: 'screen', filter: 'hue-rotate(-60deg) saturate(3)', opacity: 0.8}}>
								<CryptoLogo />
							</div>
							{Array.from({length: 6}).map((_, i) => {
								const top = random(`gt${i}-${g}`) * 900;
								const h = 30 + random(`gh${i}-${g}`) * 90;
								const dx = (random(`gx${i}-${g}`) - 0.5) * 220;
								return (
									<div key={i} style={{position: 'absolute', left: 0, right: 0, top, height: h, overflow: 'hidden'}}>
										<div style={{position: 'absolute', left: dx, top: -top, width: 1080, height: 930}}>
											<CryptoLogo />
										</div>
									</div>
								);
							})}
							<div style={{position: 'absolute', inset: 0, background: `rgba(${g % 2 ? '255,59,48' : '0,229,255'},0.18)`}} />
						</>
					) : (
						<CryptoLogo />
					)}
				</div>
			) : (
				<Registry at={tReal + GLITCH} stampAt={tStamp} />
			)}
		</SceneShell>
	);
};
