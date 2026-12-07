import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Counter} from '../components/Counter';
import {SceneShell} from '../components/SceneShell';
import {Clock, Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_HEAD} from '../lib/theme';

export const Scene1Hook: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tInmo = Math.min(beat(scene, 'inmobiliaria'), 12);
	const tMoney = beat(scene, 'tres');
	const tHour = beat(scene, 'menos');

	const title = pop(frame, 0);
	const inmo = pop(frame, tInmo);
	const counterIn = pop(frame, tMoney);
	const clockIn = pop(frame, tHour, {damping: 11, stiffness: 420, mass: 0.5});
	// golpe: el escenario hace un zoom de punch al aparecer el reloj
	const punch = frame >= tHour ? interpolate(frame - tHour, [0, 3, 12], [1, 1.12, 1.03], clamp) : 1;

	return (
		<SceneShell scene={scene} shakeAt={[tHour]}>
			<div style={{position: 'absolute', inset: 0, transform: `scale(${punch})`}}>
				<div
					style={{
						position: 'absolute',
						top: 10,
						width: '100%',
						textAlign: 'center',
						fontFamily: FONT_HEAD,
						fontSize: 168,
						lineHeight: 1,
						color: C.white,
						letterSpacing: 3,
						transform: `translateX(${(1 - title) * -700}px)`,
					}}
				>
					LAMINE YAMAL
				</div>
				<div
					style={{
						position: 'absolute',
						top: 205,
						width: '100%',
						display: 'flex',
						justifyContent: 'center',
						opacity: inmo,
						transform: `scale(${0.5 + 0.5 * inmo})`,
					}}
				>
					<Tag fontSize={78}>🏢 INMOBILIARIA</Tag>
				</div>
				{frame >= tMoney ? (
					<div
						style={{
							position: 'absolute',
							top: 360,
							width: '100%',
							display: 'flex',
							justifyContent: 'center',
							opacity: counterIn,
							transform: `scale(${0.6 + 0.4 * counterIn})`,
						}}
					>
						<Counter at={tMoney} to={3000} duration={20} />
					</div>
				) : null}
				{frame >= tHour ? (
					<div
						style={{
							position: 'absolute',
							top: 640,
							width: '100%',
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							gap: 40,
							transform: `scale(${interpolate(clockIn, [0, 1], [3, 1])})`,
							opacity: interpolate(frame - tHour, [0, 2], [0, 1], clamp),
						}}
					>
						<Clock size={260} spin={(frame - tHour) * 40} />
						<div style={{fontFamily: FONT_HEAD, fontSize: 210, color: C.white, lineHeight: 1}}>
							&lt; 1 H
						</div>
					</div>
				) : null}
			</div>
		</SceneShell>
	);
};
