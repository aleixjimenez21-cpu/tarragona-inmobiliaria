import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {Burst, EmojiRain, Flash, Paper, VaporGrid} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {Stamp} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_BODY, FONT_HAND, FONT_HEAD} from '../lib/theme';

const GLITCH = 9; // frames de glitch

/** Logo "cripto" cutre (versión broma), con emojis orbitando. */
const CryptoLogo: React.FC = () => {
	const frame = useCurrentFrame();
	const p = pop(frame, 0, {damping: 9});
	const hue = (frame * 8) % 360;
	const candles = [40, 70, 55, 110, 95, 160, 140, 220, 200, 300];
	const grow = interpolate(frame, [4, 40], [0, 1], clamp);
	const orbit = ['💎', '🚀', '🌕', '📈', '🦍', '💎'];
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<div style={{position: 'absolute', top: -10, width: '100%', display: 'flex', justifyContent: 'center'}}>
				<div
					style={{
						fontFamily: FONT_HAND,
						fontSize: 40,
						color: '#000',
						background: C.yellow,
						padding: '6px 26px',
						borderRadius: 8,
						border: '4px solid #000',
						transform: `rotate(${-4 + Math.sin(frame / 5) * 2}deg)`,
						boxShadow: '8px 8px 0 #000',
					}}
				>
					🤡 versión cripto (es broma)
				</div>
			</div>
			<div style={{position: 'absolute', top: 120, width: '100%', textAlign: 'center', perspective: 900}}>
				<div style={{transform: `scale(${0.3 + 0.7 * p}) rotateY(${Math.sin(frame / 7) * 22}deg) rotateZ(${Math.sin(frame / 11) * 3}deg)`}}>
					<div
						style={{
							fontFamily: FONT_HEAD,
							fontSize: 200,
							lineHeight: 1,
							color: `hsl(${hue},100%,65%)`,
							textShadow: extrude(`hsl(${(hue + 120) % 360},100%,40%)`, 14),
						}}
					>
						CAPITALLY
					</div>
					<div style={{fontFamily: FONT_HEAD, fontSize: 116, lineHeight: 1.05, color: C.white, letterSpacing: 10, textShadow: `0 0 30px ${C.cyan}, ${extrude(C.purple, 8)}`}}>
						PROPERTY SL
					</div>
				</div>
			</div>
			{/* órbita de emojis cripto */}
			{orbit.map((e, i) => {
				const a = frame / 9 + (i / orbit.length) * Math.PI * 2;
				const x = 540 + Math.cos(a) * 470 - 55;
				const y = 270 + Math.sin(a) * 210 - 55;
				const front = Math.sin(a) > 0;
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, fontSize: front ? 110 : 80, opacity: front ? 1 : 0.6, zIndex: front ? 2 : 0}}>
						{e}
					</div>
				);
			})}
			{/* gráfico que solo sube */}
			<svg width={1080} height={420} style={{position: 'absolute', top: 500, left: 0}}>
				{candles.map((h, i) => {
					const hh = h * grow;
					return <rect key={i} x={110 + i * 88} y={400 - hh} width={52} height={hh} rx={6} fill={C.green} stroke="#000" strokeWidth={4} />;
				})}
				<polyline points={candles.map((h, i) => `${136 + i * 88},${400 - h * grow - 20}`).join(' ')} fill="none" stroke={C.yellow} strokeWidth={10} strokeLinejoin="round" />
			</svg>
			<div style={{position: 'absolute', left: 120 + grow * 700, top: 800 - grow * 330, fontSize: 150, transform: 'rotate(10deg)'}}>🚀</div>
		</div>
	);
};

/** Ficha seria de registro mercantil, que se "teclea". */
const Registry: React.FC<{at: number; stampAt: number}> = ({at, stampAt}) => {
	const frame = useCurrentFrame();
	const p = pop(frame, at, {damping: 20, stiffness: 300});
	const rows: [string, string][] = [
		['Denominación', 'CAPITALLY PROPERTY SL'],
		['Alta', '02/06/2026'],
		['Capital', '3.000 €'],
	];
	return (
		<div style={{position: 'absolute', top: 110, left: 80, right: 80, transform: `translateY(${(1 - p) * 80}px) rotate(${(1 - p) * 4 - 1}deg)`, opacity: p}}>
			<div style={{background: '#FFF', borderRadius: 6, overflow: 'hidden', fontFamily: FONT_BODY, color: '#111', boxShadow: '0 30px 60px rgba(0,0,0,0.35)', border: '3px solid #111'}}>
				<div style={{background: '#111', color: '#FFF', padding: '22px 40px', fontSize: 34, fontWeight: 800, letterSpacing: 4}}>FICHA · REGISTRO MERCANTIL</div>
				{rows.map(([k, v], i) => {
					const start = at + 4 + i * 6;
					const chars = Math.floor(interpolate(frame, [start, start + 8], [0, v.length], clamp));
					return (
						<div key={k} style={{padding: '24px 40px', borderBottom: '2px solid #DDD'}}>
							<div style={{fontSize: 30, color: '#666', fontWeight: 600}}>{k}</div>
							<div style={{fontSize: 58, fontWeight: 800, marginTop: 4, fontFamily: '"Courier New", monospace', minHeight: 70}}>
								{v.slice(0, chars)}
								{chars < v.length && frame >= start ? <span style={{opacity: frame % 6 < 3 ? 1 : 0}}>▌</span> : null}
							</div>
						</div>
					);
				})}
			</div>
			<Stamp at={stampAt} text="REAL ✅" color={C.green} fontSize={140} rotate={-12} style={{right: -40, bottom: -130, background: 'rgba(255,255,255,0.85)'}} />
			<Burst at={stampAt} x={720} y={560} items={['✅', '🟩', '✔️']} count={12} seed="ink" power={30} size={70} gravity={1.2} />
		</div>
	);
};

export const Scene2Name: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tReal = beat(scene, 'pero');
	const tStamp = Math.max(beat(scene, 'real'), tReal + GLITCH + 14);
	const crypto = frame < tReal + GLITCH;
	const glitching = frame >= tReal && frame < tReal + GLITCH;
	const g = frame - tReal;

	const backdrop = crypto ? <VaporGrid hueShift={glitching ? g * 40 : 0} /> : <Paper />;

	return (
		<SceneShell
			scene={scene}
			hits={[tReal, tStamp]}
			shakeAt={[tStamp]}
			backdrop={backdrop}
			overlay={
				<>
					{crypto ? <EmojiRain at={6} emojis={['🪙', '💎', '🚀']} count={10} seed="coin" duration={60} minSize={50} maxSize={90} /> : null}
					{glitching ? (
						<div style={{position: 'absolute', inset: 0, background: `rgba(${g % 2 ? '255,0,60' : '0,229,255'},0.22)`, mixBlendMode: 'screen'}} />
					) : null}
					<Flash at={[tReal + GLITCH]} />
				</>
			}
		>
			{crypto ? (
				<div style={{position: 'absolute', inset: 0}}>
					{glitching ? (
						<>
							<div style={{position: 'absolute', inset: 0, opacity: 0.6}}>
								<CryptoLogo />
							</div>
							{Array.from({length: 8}).map((_, i) => {
								const top = random(`gt${i}-${g}`) * 900;
								const h = 30 + random(`gh${i}-${g}`) * 110;
								const dx = (random(`gx${i}-${g}`) - 0.5) * 320;
								return (
									<div key={i} style={{position: 'absolute', left: 0, right: 0, top, height: h, overflow: 'hidden'}}>
										<div style={{position: 'absolute', left: dx, top: -top, width: 1080, height: 930, filter: `hue-rotate(${i * 50}deg) saturate(3)`}}>
											<CryptoLogo />
										</div>
									</div>
								);
							})}
							<div style={{position: 'absolute', top: 380, width: '100%', textAlign: 'center', fontFamily: FONT_HEAD, fontSize: 160, color: C.red, textShadow: extrude('#000', 8), transform: `skewX(${(random(`sk${g}`) - 0.5) * 40}deg)`}}>
								ERROR 404
							</div>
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
