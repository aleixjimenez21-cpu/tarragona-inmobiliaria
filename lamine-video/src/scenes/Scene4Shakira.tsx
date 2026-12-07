import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Bubble, Navecita} from '../components/Characters';
import {Burst, Sunset} from '../components/Fx';
import {SceneShell} from '../components/SceneShell';
import {Mansion, Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_HAND} from '../lib/theme';

const CARS = ['🚗', '🏎️', '🚙', '🚓', '🚕'];
const NAVE_W = 380;
const MOUTH = {x: 40 + NAVE_W / 2, y: 640 + 150}; // boca de la nave (coords de escenario)

export const Scene4Shakira: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tLabel = beat(scene, 'mansion');
	const tCars = beat(scene, 'igual');

	const mansion = pop(frame, 0, {damping: 10});
	const label = pop(frame, tLabel, {damping: 10});
	const naveIn = pop(frame, tCars - 4, {damping: 10});
	const joke = pop(frame, tCars + 6);
	const eaten = CARS.filter((_, i) => frame >= tCars + 6 + i * 7 + 14).length;

	return (
		<SceneShell scene={scene} backdrop={<Sunset />} hits={[tCars + 20]}>
			{/* mansión con gafas de sol */}
			<div
				style={{
					position: 'absolute',
					top: 10,
					width: '100%',
					display: 'flex',
					justifyContent: 'center',
					opacity: mansion,
					transform: `translateY(${(1 - mansion) * 200}px) scale(${1 + Math.sin(frame / 5) * 0.015})`,
				}}
			>
				<div style={{position: 'relative'}}>
					<Mansion width={760} />
					<div style={{position: 'absolute', left: 300, top: 40, fontSize: 150, transform: `rotate(${Math.sin(frame / 6) * 6}deg)`}}>🕶️</div>
					<div style={{position: 'absolute', left: 30, top: 330, fontSize: 90, transform: `translateY(${Math.sin(frame / 5) * 10}px)`}}>🦩</div>
				</div>
			</div>
			<div style={{position: 'absolute', top: 505, width: '100%', display: 'flex', justifyContent: 'center', opacity: label, transform: `scale(${0.4 + 0.6 * label}) rotate(-2deg)`}}>
				<Tag fontSize={56} style={{padding: '12px 28px 8px', border: '5px solid #000', boxShadow: '8px 8px 0 #000'}}>
					EX-CASA DE SHAKIRA Y PIQUÉ · ~10,5 M€
				</Tag>
			</div>

			{/* la nave se come los coches (broma) */}
			{frame >= tCars - 4 ? (
				<>
					<div style={{position: 'absolute', left: 40, top: 640, transform: `scale(${naveIn})`, transformOrigin: '50% 100%'}}>
						<Navecita width={NAVE_W} lit={1} split mouth={0.9} fat={1 + eaten * 0.08} look={{x: 1, y: -0.2}} />
					</div>
					{CARS.map((car, i) => {
						const start = tCars + 6 + i * 7;
						const t = interpolate(frame, [start, start + 14], [0, 1], clamp);
						if (frame < start || t >= 1) return null;
						const x0 = 1000;
						const y0 = 850;
						const x = x0 + (MOUTH.x - x0) * t;
						const y = y0 + (MOUTH.y - y0) * t - Math.sin(t * Math.PI) * 360;
						return (
							<div key={i} style={{position: 'absolute', left: x - 60, top: y - 60, fontSize: 120, transform: `rotate(${-t * 360}deg) scale(${1 - t * 0.5})`}}>
								{car}
							</div>
						);
					})}
					{CARS.map((_, i) => (
						<Burst key={i} at={tCars + 6 + i * 7 + 14} x={MOUTH.x} y={MOUTH.y - 40} items={['💥', '✨']} count={5} seed={`nom${i}`} power={18} size={60} />
					))}
					{eaten > 0 ? (
						<div style={{position: 'absolute', left: 400, top: 620, transform: `scale(${pop(frame, tCars + 20)}) rotate(-6deg)`}}>
							<Bubble text={`ÑAM ×${eaten}`} size={72} bg={C.yellow} />
						</div>
					) : null}
				</>
			) : null}

			{/* rótulo de broma en la esquina */}
			<div
				style={{
					position: 'absolute',
					top: -10,
					right: 30,
					fontFamily: FONT_HAND,
					fontSize: 36,
					color: '#000',
					background: C.white,
					padding: '6px 18px',
					borderRadius: 6,
					border: '4px solid #000',
					opacity: joke,
					transform: `rotate(4deg) scale(${0.6 + 0.4 * joke})`,
				}}
			>
				(es broma, el uso no se sabe)
			</div>
		</SceneShell>
	);
};
