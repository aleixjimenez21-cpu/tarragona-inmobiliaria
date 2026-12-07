import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {Bubble, Navecita} from '../components/Characters';
import {Burst, Flash, Halftone, Sunburst} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {Stamp, Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_HEAD} from '../lib/theme';

const NAVE_W = 820;
const NAVE_LEFT = (1080 - NAVE_W) / 2;
const NAVE_TOP = 240;

export const Scene3Nave: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tHouse = Math.min(beat(scene, 'pisito'), 18);
	const tCross = beat(scene, 'no', 2);
	const tNave = beat(scene, 'media');
	const tUso = beat(scene, 'para');
	const tIdea = beat(scene, 'idea');

	// pisito: aparece, se tacha y sale volando ("yeet")
	const house = pop(frame, tHouse, {damping: 9});
	const cross = interpolate(frame, [tCross, tCross + 6], [0, 1], clamp);
	const yeet = interpolate(frame, [tCross + 9, tCross + 22], [0, 1], {...clamp, easing: (t) => t * t});

	// nave: baja del cielo en un rayo de ovni y aterriza
	const land = interpolate(frame, [tNave, tNave + 14], [0, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
	const landed = frame >= tNave + 14;
	const beam = frame >= tNave - 4 ? interpolate(frame, [tNave - 4, tNave, tNave + 14, tNave + 22], [0, 1, 1, 0], clamp) : 0;
	// láser que la parte por la mitad
	const laser = interpolate(frame, [tNave + 16, tNave + 24], [0, 1], clamp);
	const lit = interpolate(frame, [tNave + 24, tNave + 30], [0, 1], clamp);
	const label = pop(frame, tNave + 26);
	const confused = frame >= tUso;

	const backdrop =
		frame < tNave ? (
			<Halftone bg="#101826" dot="#1E2E4A" />
		) : confused ? (
			<Sunburst a="#3A0008" b="#14000A" speed={-1.5} glow="rgba(255,59,48,0.4)" />
		) : (
			<Sunburst a="#2B2400" b="#0E0E0E" speed={1} glow="rgba(255,212,0,0.55)" />
		);

	return (
		<SceneShell
			scene={scene}
			shakeAt={[tNave + 14, tUso]}
			hits={[tCross, tNave + 14, tUso]}
			backdrop={backdrop}
			overlay={
				<>
					<Flash at={[tNave + 14]} strength={0.6} />
					{confused ? (
						<div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
							{Array.from({length: 14}).map((_, i) => {
								const lt = frame - tUso - random(`q${i}`) * 25;
								if (lt < 0) return null;
								return (
									<div
										key={i}
										style={{
											position: 'absolute',
											left: random(`qx${i}`) * 1000,
											top: -150 + lt * (20 + random(`qv${i}`) * 15),
											fontFamily: FONT_HEAD,
											fontSize: 120 + random(`qs${i}`) * 80,
											color: i % 2 ? C.yellow : C.white,
											textShadow: extrude('#000', 6),
											transform: `rotate(${(random(`qr${i}`) - 0.5) * 60 + lt * 4}deg)`,
										}}
									>
										?
									</div>
								);
							})}
						</div>
					) : null}
				</>
			}
		>
			{/* pisito + X roja + yeet */}
			<div
				style={{
					position: 'absolute',
					left: 540 - 180,
					top: 200,
					width: 360,
					height: 360,
					transform: `translate(${yeet * -900}px, ${yeet * -700}px) rotate(${yeet * -720}deg) scale(${(0.3 + 0.7 * house) * (1 - yeet * 0.5)})`,
					opacity: house,
				}}
			>
				<div style={{fontSize: 280, lineHeight: '360px', textAlign: 'center', transform: `rotate(${Math.sin(frame / 3) * (cross > 0 ? 8 : 2)}deg)`}}>🏠</div>
				<svg width={360} height={360} style={{position: 'absolute', inset: 0}}>
					<line x1={40} y1={40} x2={40 + 280 * Math.min(1, cross * 2)} y2={40 + 280 * Math.min(1, cross * 2)} stroke={C.red} strokeWidth={38} strokeLinecap="round" opacity={cross > 0 ? 1 : 0} />
					<line x1={320} y1={40} x2={320 - 280 * Math.max(0, cross * 2 - 1)} y2={40 + 280 * Math.max(0, cross * 2 - 1)} stroke={C.red} strokeWidth={38} strokeLinecap="round" opacity={cross > 0.5 ? 1 : 0} />
				</svg>
				{frame < tCross + 9 && frame >= tHouse + 4 ? (
					<div style={{position: 'absolute', left: 250, top: -30}}>
						<Bubble text="¿PISITO?" size={56} />
					</div>
				) : null}
			</div>

			{/* rayo ovni */}
			{beam > 0 ? (
				<div
					style={{
						position: 'absolute',
						left: NAVE_LEFT - 80,
						width: NAVE_W + 160,
						top: -400,
						height: NAVE_TOP + 400 + 520,
						background: 'linear-gradient(180deg, rgba(180,255,120,0.9), rgba(180,255,120,0.15))',
						clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
						opacity: beam,
						mixBlendMode: 'screen',
					}}
				/>
			) : null}

			{/* NAVECITA */}
			{frame >= tNave ? (
				<div style={{position: 'absolute', left: NAVE_LEFT, top: NAVE_TOP + (1 - land) * -900, transform: `rotate(${(1 - land) * 12}deg)`}}>
					<Navecita
						width={NAVE_W}
						lit={lit}
						split={laser >= 1}
						sweat={confused}
						look={confused ? {x: Math.sin(frame / 3), y: -0.6} : landed ? undefined : {x: 0, y: -1}}
						mouth={confused ? 0.35 : landed && frame < tNave + 30 ? 0.6 : 0}
						dance={landed && !confused && frame > tNave + 30}
					/>
					{/* láser */}
					{laser > 0 && laser < 1 ? (
						<div style={{position: 'absolute', left: NAVE_W / 2 - 6, top: 0, width: 12, height: 480 * laser, background: C.red, boxShadow: `0 0 30px 10px ${C.red}`}} />
					) : null}
				</div>
			) : null}
			<Burst at={tNave + 14} x={540} y={NAVE_TOP + 520} items={['💨', '☁️', '💨']} count={10} seed="dust" power={30} size={110} gravity={0.4} />

			{label > 0 ? (
				<div style={{position: 'absolute', top: 810, width: '100%', display: 'flex', justifyContent: 'center', opacity: label, transform: `scale(${0.4 + 0.6 * label}) rotate(${Math.sin(frame / 7) * 2}deg)`}}>
					<Tag fontSize={74} style={{border: '5px solid #000', boxShadow: '10px 10px 0 #000'}}>
						50% · SANT JUST DESVERN
					</Tag>
				</div>
			) : null}

			{/* "¿para qué?" → encogimiento de hombros + sello */}
			{confused ? (
				<div style={{position: 'absolute', left: 760, top: 60, fontSize: 170, transform: `scale(${pop(frame, tUso + 2)}) rotate(${Math.sin(frame / 4) * 12}deg)`}}>🤷</div>
			) : null}
			<div style={{position: 'absolute', left: 0, right: 0, top: 420, display: 'flex', justifyContent: 'center'}}>
				<div style={{position: 'relative', width: 1, height: 1}}>
					<Stamp at={tUso} text="USO: ???" color={C.red} fontSize={150} rotate={-10} style={{left: -280, top: -60}} />
				</div>
			</div>
			{frame >= tIdea ? (
				<div style={{position: 'absolute', left: 60, top: 40, transform: `scale(${pop(frame, tIdea)}) rotate(-8deg)`}}>
					<Bubble text="NI IDEA 🤪" size={64} bg={C.yellow} tail="right" />
				</div>
			) : null}
		</SceneShell>
	);
};
