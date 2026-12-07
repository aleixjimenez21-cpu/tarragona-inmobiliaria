import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Navecita} from '../components/Characters';
import {Burst, EmojiRain, SadRain, Sunburst} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {Mansion, Stamp, TinyRoom} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_HEAD} from '../lib/theme';

export const Scene6Debate: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tLegal = Math.min(beat(scene, 'legal'), 6);
	const tListo = beat(scene, 'listo');
	const tSplit = beat(scene, 'pero');
	const tYou = beat(scene, 'barcelona');
	const tHim = beat(scene, 'el');

	if (frame < tSplit) {
		return (
			<SceneShell scene={scene} hits={[tLegal, tListo]} shakeAt={[tListo]} backdrop={<Sunburst a="#0E3B1A" b="#06200D" speed={1.6} glow="rgba(52,199,89,0.5)" />}>
				<div style={{position: 'absolute', left: 0, right: 0, top: 260, display: 'flex', justifyContent: 'center'}}>
					<div style={{position: 'relative', width: 1, height: 1}}>
						<Stamp at={tLegal} text="✅ LEGAL" color={C.green} fontSize={190} rotate={-8} style={{left: -330, top: -130}} />
					</div>
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, top: 590, display: 'flex', justifyContent: 'center'}}>
					<div style={{position: 'relative', width: 1, height: 1}}>
						<Stamp at={tListo} text="🧠 LISTO" color={C.green} fontSize={190} rotate={6} style={{left: -320, top: -130}} />
					</div>
				</div>
				<Burst at={tLegal} x={540} y={260} items={['✅', '✨']} count={10} seed="lg" />
				<Burst at={tListo} x={540} y={590} items={['🧠', '✨', '💡']} count={12} seed="ls" />
			</SceneShell>
		);
	}

	const split = pop(frame, tSplit, {damping: 18});
	const you = pop(frame, tYou);
	const him = pop(frame, tHim, {damping: 9});
	const money = (frame - tYou) / 30;
	const shrink = interpolate(frame, [tYou, tYou + 90], [1, 0.75], clamp);

	const backdrop = (
		<>
			{/* izquierda: gris y triste · derecha: dorado */}
			<div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 1920, background: '#2A2F36', filter: 'grayscale(1)'}} />
			<div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 1920, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: -540, top: 0, width: 1080, height: 1920}}>
					<Sunburst a="#5A4500" b="#2B2000" speed={2} glow="rgba(255,212,0,0.6)" cy="35%" />
				</div>
			</div>
		</>
	);

	return (
		<SceneShell
			scene={scene}
			hits={[tSplit, tHim]}
			backdrop={backdrop}
			overlay={
				frame >= tHim ? (
					<div style={{position: 'absolute', left: 540, top: 0, width: 540, height: 1920, overflow: 'hidden'}}>
						<div style={{position: 'absolute', left: -540, width: 1080, height: 1920}}>
							<EmojiRain at={tHim} emojis={['💰', '💶', '💎', '🪙']} count={18} seed="rich" duration={50} />
						</div>
					</div>
				) : null
			}
		>
			{/* línea divisoria tipo rayo */}
			<div style={{position: 'absolute', left: 534, top: -60, width: 12, height: 1060 * split, background: C.white, boxShadow: `0 0 30px ${C.yellow}`}} />

			{/* TÚ A LOS 19 */}
			<div style={{position: 'absolute', left: 0, width: 540, top: 0, bottom: 0, transform: `translateX(${(1 - split) * -540}px)`, filter: 'grayscale(0.85)'}}>
				<SadRain width={540} height={930} />
				<div style={{fontFamily: FONT_HEAD, fontSize: 76, color: C.white, textAlign: 'center', marginTop: 10, transform: 'rotate(-3deg)'}}>TÚ A LOS 19</div>
				<div style={{fontSize: 120, textAlign: 'center', marginTop: 20, transform: `translateX(${Math.sin(frame / 10) * 20}px)`}}>🌧️</div>
				<div style={{display: 'flex', justifyContent: 'center', marginTop: 10, opacity: you, transform: `scale(${(0.4 + 0.6 * you) * shrink})`}}>
					<TinyRoom size={340} />
				</div>
				{frame >= tYou
					? [0, 1, 2].map((i) => {
							const t = Math.max(0, money - i * 0.35);
							return (
								<div
									key={i}
									style={{
										position: 'absolute',
										left: 130 + i * 100 + Math.sin(t * 6 + i) * 30,
										top: 700 - t * 320,
										fontSize: 100,
										opacity: interpolate(t, [0, 0.15, 1.3, 1.8], [0, 1, 1, 0], clamp),
									}}
								>
									💸
								</div>
							);
						})
					: null}
			</div>

			{/* LAMINE A LOS 19 */}
			<div style={{position: 'absolute', left: 540, width: 540, top: 0, bottom: 0, transform: `translateX(${(1 - split) * 540}px)`}}>
				<div style={{fontFamily: FONT_HEAD, fontSize: 76, color: C.yellow, textAlign: 'center', marginTop: 10, textShadow: extrude('#000', 6), transform: 'rotate(3deg)'}}>LAMINE A LOS 19</div>
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginTop: 70, opacity: him, transform: `scale(${0.3 + 0.7 * him})`}}>
					<Navecita width={400} lit={1} dance crown />
					<div style={{transform: `translateY(${Math.abs(Math.sin(frame / 4 + 1)) * -20}px)`}}>
						<Mansion width={400} />
					</div>
				</div>
			</div>
		</SceneShell>
	);
};
