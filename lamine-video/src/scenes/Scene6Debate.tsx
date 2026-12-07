import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {SceneShell} from '../components/SceneShell';
import {Mansion, Nave, TinyRoom} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_HEAD} from '../lib/theme';

const Badge: React.FC<{at: number; text: string}> = ({at, text}) => {
	const frame = useCurrentFrame();
	const p = pop(frame, at, {damping: 11, stiffness: 380});
	if (frame < at) return null;
	return (
		<div
			style={{
				fontFamily: FONT_HEAD,
				fontSize: 200,
				lineHeight: 1.05,
				color: C.green,
				transform: `scale(${interpolate(p, [0, 1], [1.8, 1])})`,
				opacity: interpolate(frame - at, [0, 3], [0, 1], clamp),
				textShadow: '0 0 60px rgba(52,199,89,0.45)',
			}}
		>
			{text}
		</div>
	);
};

export const Scene6Debate: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tLegal = Math.min(beat(scene, 'legal'), 6);
	const tListo = beat(scene, 'listo');
	const tSplit = beat(scene, 'pero');
	const tYou = beat(scene, 'barcelona');
	const tHim = beat(scene, 'el');

	if (frame < tSplit) {
		return (
			<SceneShell scene={scene}>
				<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20}}>
					<Badge at={tLegal} text="✅ LEGAL" />
					<Badge at={tListo} text="🧠 LISTO" />
				</div>
			</SceneShell>
		);
	}

	const split = pop(frame, tSplit, {damping: 20});
	const you = pop(frame, tYou);
	const him = pop(frame, tHim);
	const money = (frame - tYou) / 30;

	return (
		<SceneShell scene={scene}>
			{/* línea divisoria */}
			<div style={{position: 'absolute', left: 537, top: -40, width: 6, height: 1010 * split, background: C.white}} />

			{/* TÚ A LOS 19 */}
			<div style={{position: 'absolute', left: 0, width: 540, top: 0, bottom: 0, transform: `translateX(${(1 - split) * -540}px)`}}>
				<div style={{fontFamily: FONT_HEAD, fontSize: 76, color: C.white, textAlign: 'center', marginTop: 10}}>TÚ A LOS 19</div>
				<div style={{display: 'flex', justifyContent: 'center', marginTop: 90, opacity: you, transform: `scale(${0.4 + 0.6 * you})`}}>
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
										top: 700 - t * 300,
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
				<div style={{fontFamily: FONT_HEAD, fontSize: 76, color: C.yellow, textAlign: 'center', marginTop: 10}}>LAMINE A LOS 19</div>
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30, marginTop: 50, opacity: him, transform: `scale(${0.4 + 0.6 * him})`}}>
					<Nave width={420} lit={1} />
					<Mansion width={420} />
				</div>
				{frame >= tHim ? (
					<div
						style={{
							position: 'absolute',
							left: 200,
							top: 690 - Math.abs(Math.sin((frame - tHim) / 4)) * 40,
							fontSize: 140,
							transform: `scale(${him})`,
						}}
					>
						💰
					</div>
				) : null}
			</div>
		</SceneShell>
	);
};
