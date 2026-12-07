import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SceneShell} from '../components/SceneShell';
import {pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_BODY, FONT_HEAD} from '../lib/theme';

const Button: React.FC<{label: string; on: boolean; enter: number}> = ({label, on, enter}) => (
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
			color: on ? '#000' : '#9A9A9A',
			border: `8px solid ${on ? C.white : '#3A3A3A'}`,
			boxShadow: on ? '0 0 90px rgba(255,212,0,0.6)' : 'none',
			transform: `scale(${(on ? 1.04 : 0.96) * enter})`,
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
	const a = pop(frame, 0);
	const b = pop(frame, 4);
	// se iluminan alternándose; con "casero" la alternancia arranca desde CASERO
	const phase = Math.floor((frame - (frame >= tCasero ? tCasero : 0)) / 9) % 2;
	const genioOn = frame < tCasero ? phase === 0 : phase === 1;
	const comment = pop(frame, tComment, {damping: 9});

	return (
		<>
			<SceneShell scene={scene}>
				<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, paddingTop: 20}}>
					<Button label="🧠 GENIO" on={genioOn} enter={a} />
					<div style={{fontFamily: FONT_HEAD, fontSize: 80, color: C.white, lineHeight: 1}}>VS</div>
					<Button label="🔑 CASERO" on={!genioOn} enter={b} />
					<div
						style={{
							marginTop: 30,
							fontFamily: FONT_HEAD,
							fontSize: 120,
							color: C.white,
							opacity: comment,
							transform: `translateY(${Math.sin(frame / 4) * 10}px) scale(${0.5 + 0.5 * comment})`,
						}}
					>
						👇 COMENTA
					</div>
				</div>
			</SceneShell>
			<div
				style={{
					position: 'absolute',
					top: 1472,
					width: '100%',
					textAlign: 'center',
					fontFamily: FONT_BODY,
					fontSize: 24,
					color: '#8A8A8A',
				}}
			>
				Fuente: Vanitatis / Brainsre, nov. 2026
			</div>
		</>
	);
};
