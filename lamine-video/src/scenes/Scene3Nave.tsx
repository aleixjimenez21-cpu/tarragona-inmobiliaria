import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {SceneShell} from '../components/SceneShell';
import {Nave, Stamp, Tag} from '../components/Shapes';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C} from '../lib/theme';

export const Scene3Nave: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tHouse = Math.min(beat(scene, 'pisito'), 20);
	const tCross = beat(scene, 'no', 2);
	const tNave = beat(scene, 'media');
	const tUso = beat(scene, 'para');

	const house = pop(frame, tHouse);
	const cross = interpolate(frame, [tCross, tCross + 7], [0, 1], clamp);
	// al llegar la nave, el pisito tachado se encoge a la esquina
	const moveAway = pop(frame, tNave, {damping: 20});
	const naveIn = pop(frame, tNave, {damping: 13});
	const lit = interpolate(frame, [tNave + 8, tNave + 16], [0, 1], clamp);
	const label = pop(frame, tNave + 12);

	const houseScale = interpolate(moveAway, [0, 1], [1, 0.45]);
	const houseX = interpolate(moveAway, [0, 1], [0, -360]);
	const houseY = interpolate(moveAway, [0, 1], [180, -10]);

	return (
		<SceneShell scene={scene} shakeAt={[tUso]}>
			{/* pisito + X roja */}
			<div
				style={{
					position: 'absolute',
					left: 540 - 170,
					top: 0,
					width: 340,
					height: 340,
					transform: `translate(${houseX}px, ${houseY}px) scale(${houseScale * (0.4 + 0.6 * house)})`,
					opacity: house,
				}}
			>
				<div style={{fontSize: 260, lineHeight: '340px', textAlign: 'center'}}>🏠</div>
				<svg width={340} height={340} style={{position: 'absolute', inset: 0}}>
					<line x1={40} y1={40} x2={40 + 260 * Math.min(1, cross * 2)} y2={40 + 260 * Math.min(1, cross * 2)} stroke={C.red} strokeWidth={34} strokeLinecap="round" opacity={cross > 0 ? 1 : 0} />
					<line x1={300} y1={40} x2={300 - 260 * Math.max(0, cross * 2 - 1)} y2={40 + 260 * Math.max(0, cross * 2 - 1)} stroke={C.red} strokeWidth={34} strokeLinecap="round" opacity={cross > 0.5 ? 1 : 0} />
				</svg>
			</div>

			{/* nave industrial partida por la mitad */}
			{frame >= tNave ? (
				<>
					<div
						style={{
							position: 'absolute',
							top: 200,
							left: 40,
							transform: `translateY(${(1 - naveIn) * 500}px)`,
							opacity: naveIn,
						}}
					>
						<Nave width={1000} lit={lit} split />
					</div>
					<div
						style={{
							position: 'absolute',
							top: 820,
							width: '100%',
							display: 'flex',
							justifyContent: 'center',
							opacity: label,
							transform: `scale(${0.6 + 0.4 * label})`,
						}}
					>
						<Tag fontSize={70}>50% · SANT JUST DESVERN</Tag>
					</div>
				</>
			) : null}

			{/* sello USO: ??? */}
			<div style={{position: 'absolute', left: 0, right: 0, top: 380, display: 'flex', justifyContent: 'center'}}>
				<div style={{position: 'relative', width: 1, height: 1}}>
					<Stamp at={tUso} text="USO: ???" color={C.red} fontSize={140} rotate={-9} style={{left: -260, top: -40}} />
				</div>
			</div>
		</SceneShell>
	);
};
