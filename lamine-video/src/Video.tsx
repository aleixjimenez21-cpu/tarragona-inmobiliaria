import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Captions} from './components/Captions';
import {beat, HAS_AUDIO, SCENES, sceneById, SceneTiming, toFrame} from './lib/timeline';
import {C} from './lib/theme';
import {Scene1Hook} from './scenes/Scene1Hook';
import {Scene2Name} from './scenes/Scene2Name';
import {Scene3Nave} from './scenes/Scene3Nave';
import {Scene4Shakira} from './scenes/Scene4Shakira';
import {Scene5Lawyer} from './scenes/Scene5Lawyer';
import {Scene6Debate} from './scenes/Scene6Debate';
import {Scene7CTA} from './scenes/Scene7CTA';

const COMPONENTS: Record<string, React.FC<{scene: SceneTiming}>> = {
	hook: Scene1Hook,
	nombre: Scene2Name,
	nave: Scene3Nave,
	shakira: Scene4Shakira,
	abogado: Scene5Lawyer,
	polemica: Scene6Debate,
	cierre: Scene7CTA,
};

/** Efectos de sonido opcionales (generados con `npm run sfx`). Pon a false para quitarlos. */
const SFX_ENABLED = true;
const SFX_VOLUME = HAS_AUDIO ? 0.25 : 0.4;

const sfxCues = (): {file: string; at: number; volume: number}[] => {
	const at = (id: string, word: string, occ = 1) => {
		const s = sceneById(id);
		return toFrame(s.start) + beat(s, word, occ);
	};
	return [
		...SCENES.slice(1).map((s) => ({file: 'sfx/whoosh.wav', at: Math.max(0, toFrame(s.start) - 4), volume: SFX_VOLUME * 0.8})),
		{file: 'sfx/hit.wav', at: at('hook', 'menos'), volume: SFX_VOLUME},
		{file: 'sfx/glitch.wav', at: at('nombre', 'pero'), volume: SFX_VOLUME},
		{file: 'sfx/stamp.wav', at: at('nave', 'para'), volume: SFX_VOLUME},
	];
};

export const Video: React.FC = () => {
	return (
		<AbsoluteFill style={{background: C.bg}}>
			{SCENES.map((scene) => {
				const Comp = COMPONENTS[scene.id];
				const from = toFrame(scene.start);
				const duration = Math.max(1, toFrame(scene.end) - from);
				return (
					<Sequence key={scene.id} from={from} durationInFrames={duration} name={scene.id}>
						<Comp scene={scene} />
					</Sequence>
				);
			})}

			<Captions scenes={SCENES} />

			{HAS_AUDIO ? <Audio src={staticFile('voz.wav')} /> : null}

			{SFX_ENABLED
				? sfxCues().map((c, i) => (
						<Sequence key={i} from={c.at} durationInFrames={30} name={`sfx ${c.file}`} layout="none">
							<Audio src={staticFile(c.file)} volume={c.volume} />
						</Sequence>
					))
				: null}
		</AbsoluteFill>
	);
};
