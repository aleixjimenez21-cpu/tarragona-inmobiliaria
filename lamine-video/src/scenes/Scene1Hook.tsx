import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {MeltingClock} from '../components/Characters';
import {Counter} from '../components/Counter';
import {Burst, EmojiRain, Flash, Marquee, Sunburst} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_HEAD} from '../lib/theme';

/** Letras que caen una a una con rebote. */
const DropLetters: React.FC<{text: string; at: number; fontSize: number; color: string; shadow: string}> = ({text, at, fontSize, color, shadow}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{display: 'flex', justifyContent: 'center'}}>
			{text.split('').map((ch, i) => {
				const p = pop(frame, at + i * 1.5, {damping: 9, stiffness: 260});
				const rot = (random(`dl${i}`) - 0.5) * 50 * (1 - p);
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							fontFamily: FONT_HEAD,
							fontSize,
							lineHeight: 1,
							color,
							textShadow: shadow,
							transform: `translateY(${(1 - p) * -500}px) rotate(${rot}deg)`,
							width: ch === ' ' ? fontSize * 0.25 : undefined,
						}}
					>
						{ch}
					</span>
				);
			})}
		</div>
	);
};

export const Scene1Hook: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tInmo = Math.min(beat(scene, 'inmobiliaria'), 14);
	const tMoney = beat(scene, 'tres');
	const tGana = beat(scene, 'gana');
	const tHour = beat(scene, 'menos');

	const inmo = pop(frame, tInmo, {damping: 10});
	const counterIn = pop(frame, tMoney);
	const clockIn = pop(frame, tHour, {damping: 11, stiffness: 420, mass: 0.5});
	const punch = frame >= tHour ? interpolate(frame - tHour, [0, 3, 12], [1, 1.14, 1.03], clamp) : 1;
	const red = frame >= tHour;

	const backdrop = (
		<>
			{red ? (
				<Sunburst a="#C8102E" b="#7A0014" speed={2.2} glow="rgba(255,212,0,0.45)" cy="60%" />
			) : frame >= tMoney ? (
				<Sunburst a="#1A1A1A" b="#262000" speed={1.2} glow="rgba(255,212,0,0.35)" />
			) : (
				<Sunburst a="#111" b="#1B1B1B" speed={0.8} />
			)}
			<Marquee text={red ? '< 1 HORA' : 'INMOBILIARIA'} opacity={red ? 0.18 : 0.08} color={red ? C.yellow : C.white} />
		</>
	);

	return (
		<SceneShell
			scene={scene}
			shakeAt={[tHour]}
			hits={[tMoney + 20, tHour]}
			backdrop={backdrop}
			overlay={
				<>
					<EmojiRain at={tMoney + 18} emojis={['💶', '🪙', '💶', '💸']} count={16} seed="cash" duration={40} />
					<EmojiRain at={tHour + 2} emojis={['⏰', '⌛', '⏱️']} count={10} seed="clocks" duration={30} fall={1.3} />
					<Flash at={[tHour]} />
				</>
			}
		>
			<div style={{position: 'absolute', inset: 0, transform: `scale(${punch})`}}>
				<div style={{position: 'absolute', top: 0, width: '100%'}}>
					<DropLetters text="LAMINE YAMAL" at={0} fontSize={172} color={C.white} shadow={extrude('#C8102E', 12)} />
				</div>
				<div
					style={{
						position: 'absolute',
						top: 215,
						width: '100%',
						display: 'flex',
						justifyContent: 'center',
						opacity: inmo,
						transform: `scale(${0.3 + 0.7 * inmo}) rotate(${-4 + Math.sin(frame / 6) * 2}deg)`,
					}}
				>
					<Tag fontSize={80} style={{boxShadow: '10px 12px 0 #000', border: '5px solid #000'}}>
						🏢 INMOBILIARIA
					</Tag>
				</div>
				{frame >= tMoney ? (
					<div
						style={{
							position: 'absolute',
							top: 365,
							width: '100%',
							display: 'flex',
							justifyContent: 'center',
							opacity: counterIn,
							transform: `scale(${(0.4 + 0.6 * counterIn) * (frame >= tGana && frame < tHour ? 0.9 : 1)}) rotate(${frame >= tMoney + 20 ? Math.sin(frame / 3) * 2 : 0}deg)`,
						}}
					>
						<Counter at={tMoney} to={3000} duration={20} fontSize={240} shadow={extrude('#7A5A00', 12)} />
					</div>
				) : null}
				<Burst at={tMoney + 20} x={540} y={490} items={['💶', '🪙', '✨', '💰']} count={14} seed="b1" power={38} size={90} />
				{frame >= tHour ? (
					<div
						style={{
							position: 'absolute',
							top: 630,
							width: '100%',
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							gap: 30,
							transform: `scale(${interpolate(clockIn, [0, 1], [3.2, 1])}) rotate(${interpolate(clockIn, [0, 1], [-20, -3])}deg)`,
							opacity: interpolate(frame - tHour, [0, 2], [0, 1], clamp),
						}}
					>
						<MeltingClock size={250} at={tHour} />
						<div style={{fontFamily: FONT_HEAD, fontSize: 230, color: C.white, lineHeight: 1, textShadow: extrude('#000', 14)}}>&lt; 1 H</div>
					</div>
				) : null}
			</div>
		</SceneShell>
	);
};
