import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {SceneShell} from '../components/SceneShell';
import {Mansion, Nave, Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_BODY} from '../lib/theme';

export const Scene4Shakira: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tLabel = beat(scene, 'mansion');
	const tCars = beat(scene, 'igual');

	const mansion = pop(frame, 0);
	const label = pop(frame, tLabel);
	const road = pop(frame, tCars);
	const joke = pop(frame, tCars + 6);

	return (
		<SceneShell scene={scene}>
			<div
				style={{
					position: 'absolute',
					top: 30,
					width: '100%',
					display: 'flex',
					justifyContent: 'center',
					opacity: mansion,
					transform: `translateY(${(1 - mansion) * 120}px)`,
				}}
			>
				<Mansion width={780} />
			</div>
			<div
				style={{
					position: 'absolute',
					top: 545,
					width: '100%',
					display: 'flex',
					justifyContent: 'center',
					opacity: label,
					transform: `scale(${0.6 + 0.4 * label})`,
				}}
			>
				<Tag fontSize={56} style={{padding: '12px 28px 8px'}}>
					EX-CASA DE SHAKIRA Y PIQUÉ · ~10,5 M€
				</Tag>
			</div>

			{/* coches hacia la nave (broma) */}
			{frame >= tCars ? (
				<div style={{position: 'absolute', top: 660, left: 0, right: 0, height: 260, opacity: road}}>
					<div style={{position: 'absolute', left: 30, top: 40, transform: `scale(${0.6 + 0.4 * road})`, transformOrigin: 'left bottom'}}>
						<Nave width={300} lit={1} split />
					</div>
					<div style={{position: 'absolute', left: 0, right: 0, top: 220, height: 10, background: '#3A3A3A'}} />
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: 224,
							height: 2,
							backgroundImage: `repeating-linear-gradient(90deg, ${C.white} 0 40px, transparent 40px 80px)`,
							opacity: 0.6,
						}}
					/>
					{[0, 1, 2].map((i) => {
						const start = tCars + i * 6;
						const x = interpolate(frame, [start, start + 40], [1100, 340 + i * 150], {
							...clamp,
							easing: (t) => 1 - Math.pow(1 - t, 3),
						});
						const bounce = Math.abs(Math.sin((frame - start) / 2.5)) * 6;
						return (
							<div key={i} style={{position: 'absolute', left: x, top: 108 - bounce, fontSize: 120, lineHeight: 1}}>
								🚗
							</div>
						);
					})}
				</div>
			) : null}

			{/* rótulo de broma en la esquina */}
			<div
				style={{
					position: 'absolute',
					top: -10,
					right: 40,
					fontFamily: FONT_BODY,
					fontStyle: 'italic',
					fontWeight: 600,
					fontSize: 32,
					color: C.white,
					background: 'rgba(255,255,255,0.12)',
					padding: '8px 18px',
					borderRadius: 10,
					opacity: joke,
					transform: `rotate(3deg) scale(${0.7 + 0.3 * joke})`,
				}}
			>
				(es broma, el uso no se sabe)
			</div>
		</SceneShell>
	);
};
