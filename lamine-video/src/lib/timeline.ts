import scriptData from '../data/script.json';
import captionsData from '../data/captions.json';

export const FPS = 30;

export type Word = {text: string; start: number; end: number};
export type SceneTiming = {id: string; start: number; end: number; words: Word[]};

type ScriptFile = {
	fps: number;
	scenes: {id: string; start: number; end: number; text: string}[];
};

type CaptionsFile = {
	source: 'none' | 'whisper';
	hasAudio: boolean;
	audioDurationSec: number | null;
	scenes: SceneTiming[];
};

const script = scriptData as ScriptFile;
const captions = captionsData as unknown as CaptionsFile;

export const splitWords = (text: string) => text.split(/\s+/).filter(Boolean);

/** Fase 1: reparte las palabras de cada escena de forma uniforme entre su inicio y su fin. */
const fromScript = (): SceneTiming[] =>
	script.scenes.map((s) => {
		const words = splitWords(s.text);
		const step = (s.end - s.start) / words.length;
		return {
			id: s.id,
			start: s.start,
			end: s.end,
			words: words.map((text, i) => ({
				text,
				start: s.start + i * step,
				end: s.start + (i + 1) * step,
			})),
		};
	});

/** true cuando `npm run sync-voice` ha generado captions.json a partir de public/voz.wav */
export const HAS_VOICE = captions.source === 'whisper' && captions.scenes.length > 0;
export const HAS_AUDIO = HAS_VOICE && captions.hasAudio;

export const SCENES: SceneTiming[] = HAS_VOICE ? captions.scenes : fromScript();

export const TOTAL_SECONDS =
	HAS_VOICE && captions.audioDurationSec
		? Math.max(captions.audioDurationSec, SCENES[SCENES.length - 1].end)
		: SCENES[SCENES.length - 1].end;

export const TOTAL_FRAMES = Math.ceil(TOTAL_SECONDS * FPS);

export const toFrame = (sec: number) => Math.round(sec * FPS);

export const normalize = (w: string) =>
	w
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]/g, '');

/**
 * Frame (relativo al inicio de la escena) en el que empieza la palabra `word`.
 * Como se calcula desde las marcas de tiempo, los "golpes" de cada escena se
 * resincronizan solos cuando llega la voz real.
 */
export const beat = (scene: SceneTiming, word: string, occurrence = 1): number => {
	const target = normalize(word);
	let seen = 0;
	for (const w of scene.words) {
		if (normalize(w.text) === target) {
			seen++;
			if (seen === occurrence) {
				return toFrame(w.start - scene.start);
			}
		}
	}
	console.warn(`beat(): no encuentro "${word}" en la escena ${scene.id}`);
	return 0;
};

/** Frames (relativos a la escena) en los que empieza cada frase, para el micro-zoom. */
export const phraseStarts = (scene: SceneTiming): number[] => {
	const starts: number[] = [];
	scene.words.forEach((w, i) => {
		const prev = scene.words[i - 1];
		if (i === 0 || /[.?!…:]$/.test(prev.text)) {
			starts.push(toFrame(w.start - scene.start));
		}
	});
	return starts;
};

export const sceneById = (id: string) => {
	const s = SCENES.find((x) => x.id === id);
	if (!s) throw new Error(`Escena desconocida: ${id}`);
	return s;
};
