import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Navecita} from '../components/Characters';
import {Versus} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_BODY, FONT_HEAD} from '../lib/theme';

const Button: React.FC<{label: string; on: boolean; enter: number; tilt: number}> = ({label, on, enter, tilt}) => (
	<div
		style={{
			width: 880,
			height: 230,
			borderRadius: 46,
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			fontFamily: FONT_HEAD,
			fontSize: 140,
			paddingTop: 10,
			boxSizing: 'border-box',
			background: on ? C.yellow : '#1A1A1A',
			color: on ? '#000' : '#8A8A8A',
			border: `10px solid ${on ? '#000' : '#3A3A3A'}`,
			boxShadow: on ? `14px 16px 0 #000, 0 0 120px rgba(255,212,0,0.8)` : '8px 10px 0 #000',
			transform: `scale(${(on ? 1.06 : 0.92) * enter}) rotate(${on ? tilt : 0}deg)`,
			opacity: enter,
		}}
	>
		{label}
	</div>
);

export const Scene7CTA: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tCasero = beat(scene, 'casero');
	const tComment = Math.min(beat(scene, 'te'), 40);
	const a = pop(frame, 0, {damping: 9});
	const b = pop(frame, 4, {damping: 9});
	const phase = Math.floor((frame - (frame >= tCasero ? tCasero : 0)) / 7) % 2;
	const genioOn = frame < tCasero ? phase === 0 : phase === 1;
	const comment = pop(frame, tComment, {damping: 8});
	const vs = 1 + Math.abs(Math.sin(frame / 3)) * 0.15;

	return (
		<SceneShell
			scene={scene}
			backdrop={<Versus left="#2B2000" right="#3A0008" flip={!genioOn} />}
			overlay={
				<div style={{position: 'absolute', top: 1472, width: '100%', textAlign: 'center', fontFamily: FONT_BODY, fontSize: 24, color: '#BDBDBD'}}>
					Fuente: Vanitatis / Brainsre, nov. 2026
				</div>
			}
		>
			<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30, paddingTop: 20}}>
				<Button label="🧠 GENIO" on={genioOn} enter={a} tilt={-3} />
				<div style={{fontFamily: FONT_HEAD, fontSize: 110, color: C.white, lineHeight: 1, textShadow: extrude(C.red, 8), transform: `scale(${vs}) rotate(-8deg)`}}>⚡VS⚡</div>
				<Button label="🔑 CASERO" on={!genioOn} enter={b} tilt={3} />
				<div
					style={{
						marginTop: 26,
						fontFamily: FONT_HEAD,
						fontSize: 120,
						color: C.white,
						textShadow: extrude('#000', 8),
						opacity: comment,
						transform: `translateY(${Math.sin(frame / 3) * 14}px) scale(${0.3 + 0.7 * comment})`,
					}}
				>
					👇 COMENTA 👇
				</div>
			</div>
			{/* Navecita se asoma para despedirse */}
			<div style={{position: 'absolute', right: -30, top: 700 + (1 - pop(frame, tComment + 4)) * 400, transform: 'rotate(-14deg)'}}>
				<Navecita width={260} lit={1} legs={false} look={{x: -1, y: -0.5}} mouth={0.4} />
			</div>
		</SceneShell>
	);
};
