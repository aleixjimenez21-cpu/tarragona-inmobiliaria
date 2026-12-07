import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {pop} from '../lib/anim';
import {FPS, normalize, SceneTiming, Word} from '../lib/timeline';
import {C, CAPTIONS, FONT_HEAD} from '../lib/theme';

type Chunk = {words: Word[]; start: number; end: number};

/** Agrupa las palabras de una escena en bloques de 2 a 4 palabras, cortando en la puntuación. */
export const chunkScene = (scene: SceneTiming): Chunk[] => {
	const groups: Word[][] = [];
	let cur: Word[] = [];
	scene.words.forEach((w) => {
		cur.push(w);
		const punct = /[.,?!…:;]$/.test(w.text);
		if (cur.length >= 3 || (punct && cur.length >= 2)) {
			groups.push(cur);
			cur = [];
		}
	});
	if (cur.length === 1 && groups.length > 0) {
		groups[groups.length - 1].push(cur[0]);
	} else if (cur.length > 0) {
		groups.push(cur);
	}
	return groups.map((g, i) => ({
		words: g,
		start: g[0].start,
		end: i < groups.length - 1 ? groups[i + 1][0].start : scene.end,
	}));
};

/** Emojis que "reaccionan" a ciertas palabras del guion. */
const REACTIONS: Record<string, string> = {
	inmobiliaria: '🏢',
	euros: '💶',
	hora: '⏰',
	criptos: '🪙',
	real: '✅',
	pisito: '🏠',
	nave: '🏭',
	idea: '🤷',
	mansion: '🏰',
	shakira: '💃',
	coches: '🚗',
	abogado: '⚖️',
	familia: '👨‍👩‍👦',
	legal: '✅',
	listo: '🧠',
	habitacion: '🛏️',
	naves: '🏭',
	genio: '🧠',
	casero: '🔑',
	leo: '👀',
};

const clean = (t: string) => t.replace(/^[¿¡]+/, '').toUpperCase();

export const Captions: React.FC<{scenes: SceneTiming[]}> = ({scenes}) => {
	const frame = useCurrentFrame();
	const t = frame / FPS;
	const chunks = scenes.flatMap(chunkScene);
	const chunk = chunks.find((c) => t >= c.start && t < c.end);
	if (!chunk) return null;

	const activeIndex = chunk.words.reduce((acc, w, i) => (t >= w.start ? i : acc), 0);
	const chunkIn = pop(frame, Math.round(chunk.start * FPS), {damping: 16, stiffness: 320});
	const tilt = (random(`tilt-${chunk.start}`) - 0.5) * 7;
	const reactWord = [...chunk.words].reverse().find((w) => t >= w.start && REACTIONS[normalize(w.text)]);
	const reactStart = reactWord ? Math.round(reactWord.start * FPS) : 0;
	const reactP = reactWord ? pop(frame, reactStart, {damping: 8, stiffness: 300}) : 0;
	const reactLeft = random(`side-${reactWord?.start}`) > 0.5;

	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<div
				style={{
					position: 'absolute',
					top: CAPTIONS.top,
					height: CAPTIONS.height,
					left: 70,
					right: 70,
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					alignItems: 'center',
					alignContent: 'center',
					columnGap: 30,
					rowGap: 0,
					transform: `scale(${0.85 + 0.15 * chunkIn}) rotate(${tilt}deg)`,
					opacity: chunkIn,
				}}
			>
				{chunk.words.map((w, i) => {
					const active = i === activeIndex;
					const wordPop = active ? pop(frame, Math.round(w.start * FPS), {damping: 10, stiffness: 400}) : 1;
					// pop: sube un poco y vuelve a 1 para no pisar a las palabras vecinas
					const scale = active ? 1 + 0.14 * (1 - wordPop) : 1;
					return (
						<span
							key={`${w.start}-${i}`}
							style={{
								fontFamily: FONT_HEAD,
								fontSize: 96,
								lineHeight: 1.08,
								color: active ? C.yellow : C.white,
								opacity: t >= w.start || active ? 1 : 0.9,
								WebkitTextStroke: '14px #000',
								paintOrder: 'stroke fill',
								textShadow: '0 8px 0 rgba(0,0,0,0.85)',
								display: 'inline-block',
								transformOrigin: '50% 60%',
								transform: `scale(${scale})`,
								letterSpacing: 1,
							}}
						>
							{clean(w.text)}
						</span>
					);
				})}
			</div>
			{reactWord ? (
				<div
					style={{
						position: 'absolute',
						top: CAPTIONS.top - 130,
						left: reactLeft ? 40 : undefined,
						right: reactLeft ? undefined : 40,
						fontSize: 150,
						lineHeight: 1,
						transform: `scale(${reactP}) rotate(${(reactLeft ? -1 : 1) * 14 + Math.sin(frame / 3) * 8}deg)`,
						filter: 'drop-shadow(6px 8px 0 rgba(0,0,0,0.6))',
					}}
				>
					{REACTIONS[normalize(reactWord.text)]}
				</div>
			) : null}
		</AbsoluteFill>
	);
};
