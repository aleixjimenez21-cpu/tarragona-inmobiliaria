import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {microZoom, shake} from '../lib/anim';
import {phraseStarts, SceneTiming} from '../lib/timeline';
import {C, STAGE} from '../lib/theme';

/**
 * Contenedor común de cada escena: fondo, zona de escenario (por encima de los
 * subtítulos), micro-zoom en cada frase y shake en los golpes.
 */
export const SceneShell: React.FC<{
	scene: SceneTiming;
	shakeAt?: number[];
	children: React.ReactNode;
	background?: string;
}> = ({scene, shakeAt = [], children, background = C.bg}) => {
	const frame = useCurrentFrame();
	const zoom = microZoom(frame, phraseStarts(scene));
	const shakes = shakeAt.map((s) => shake(frame, s)).join(' ');
	return (
		<AbsoluteFill style={{background}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: STAGE.top,
					height: STAGE.height,
					transform: `${shakes} scale(${zoom})`,
					transformOrigin: '50% 50%',
				}}
			>
				{children}
			</div>
		</AbsoluteFill>
	);
};
