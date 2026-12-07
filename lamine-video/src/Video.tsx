import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Captions} from './components/Captions';
import {FilmLook, Flash} from './components/Fx';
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
	const v = SFX_VOLUME;
	const cars = [0, 1, 2, 3, 4].map((i) => ({file: 'sfx/boing.wav', at: at('shakira', 'igual') + 6 + i * 7, volume: v * 0.6}));
	return [
		...SCENES.slice(1).map((s) => ({file: 'sfx/whoosh.wav', at: Math.max(0, toFrame(s.start) - 4), volume: v * 0.8})),
		// 1 · gancho
		{file: 'sfx/kaching.wav', at: at('hook', 'tres') + 20, volume: v * 0.8},
		{file: 'sfx/boom.wav', at: at('hook', 'menos'), volume: v},
		{file: 'sfx/hit.wav', at: at('hook', 'menos'), volume: v},
		// 2 · nombre
		{file: 'sfx/glitch.wav', at: at('nombre', 'pero'), volume: v},
		{file: 'sfx/stamp.wav', at: Math.max(at('nombre', 'real'), at('nombre', 'pero') + 23), volume: v},
		// 3 · nave
		{file: 'sfx/pop.wav', at: at('nave', 'no', 2), volume: v * 0.7},
		{file: 'sfx/whoosh.wav', at: at('nave', 'no', 2) + 9, volume: v * 0.7},
		{file: 'sfx/boom.wav', at: at('nave', 'media') + 14, volume: v},
		{file: 'sfx/stamp.wav', at: at('nave', 'para'), volume: v},
		{file: 'sfx/boing.wav', at: at('nave', 'idea'), volume: v * 0.6},
		// 4 · coches
		...cars,
		// 5 · abogado
		{file: 'sfx/pop.wav', at: at('abogado', 'empresa'), volume: v * 0.7},
		{file: 'sfx/hit.wav', at: at('abogado', 'abogado'), volume: v},
		{file: 'sfx/airhorn.wav', at: at('abogado', 'gana'), volume: v * 0.7},
		// 6 · polémica
		{file: 'sfx/stamp.wav', at: toFrame(sceneById('polemica').start) + Math.min(beat(sceneById('polemica'), 'legal'), 6), volume: v},
		{file: 'sfx/stamp.wav', at: at('polemica', 'listo'), volume: v},
		{file: 'sfx/kaching.wav', at: at('polemica', 'el'), volume: v * 0.8},
		// 7 · cierre
		{file: 'sfx/pop.wav', at: toFrame(sceneById('cierre').start) + Math.min(beat(sceneById('cierre'), 'te'), 40), volume: v * 0.7},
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

			{/* flash en cada corte */}
			<Flash at={SCENES.slice(1).map((sc) => toFrame(sc.start))} strength={0.55} />

			<Captions scenes={SCENES} />

			<FilmLook />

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
