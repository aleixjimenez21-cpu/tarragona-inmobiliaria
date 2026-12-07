#!/usr/bin/env node
/**
 * Fase 2: sincroniza el vídeo con tu voz.
 *
 *   1. Transcribe public/voz.wav con whisper.cpp (marcas de tiempo por palabra).
 *   2. Alinea lo transcrito con el guion de src/data/script.json
 *      (los subtítulos siempre usan el texto del guion, bien escrito).
 *   3. Escribe src/data/captions.json con los tiempos reales de cada palabra y
 *      de cada escena. El vídeo lo detecta solo: resincroniza subtítulos,
 *      golpes y <Sequence>, añade <Audio src="voz.wav"> y ajusta la duración.
 *
 * Uso:  npm run sync-voice            (modelo "medium" por defecto)
 *       WHISPER_MODEL=small npm run sync-voice
 *       npm run sync-voice -- --reset  (vuelve a la fase 1, sin voz)
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {alignScriptToTranscript} from './align.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICE = path.join(ROOT, 'public', 'voz.wav');
const SCRIPT = path.join(ROOT, 'src', 'data', 'script.json');
const OUT = path.join(ROOT, 'src', 'data', 'captions.json');
const WAV16 = path.join(ROOT, '.voz-16k.wav');
const WHISPER_DIR = path.join(ROOT, 'whisper.cpp');
const MODEL_DIR = path.join(ROOT, 'whisper-models');
const WHISPER_VERSION = '1.5.5';
const MODEL = process.env.WHISPER_MODEL ?? 'medium';

if (process.argv.includes('--reset')) {
	fs.writeFileSync(OUT, JSON.stringify({source: 'none', hasAudio: false, audioDurationSec: null, scenes: []}, null, 2) + '\n');
	console.log('captions.json reiniciado: el vídeo vuelve a la fase 1 (sin voz).');
	process.exit(0);
}

if (!fs.existsSync(VOICE)) {
	console.error('No encuentro public/voz.wav. Ponlo ahí y vuelve a lanzar el script.');
	process.exit(1);
}

const run = (cmd, args) => execFileSync(cmd, args, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
const hasBin = (bin) => {
	try {
		run(bin, ['-version']);
		return true;
	} catch {
		return false;
	}
};
// ffmpeg del sistema si existe; si no, el que trae Remotion
const ffmpeg = (args) => (hasBin('ffmpeg') ? run('ffmpeg', args) : run('npx', ['remotion', 'ffmpeg', ...args]));
const ffprobe = (args) => (hasBin('ffprobe') ? run('ffprobe', args) : run('npx', ['remotion', 'ffprobe', ...args]));

const {installWhisperCpp, downloadWhisperModel, transcribe} = await import('@remotion/install-whisper-cpp');

console.log('1/4 · Duración del audio…');
const audioDurationSec = Number(
	ffprobe(['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', VOICE]).trim(),
);
console.log(`     ${audioDurationSec.toFixed(2)} s`);

console.log('2/4 · Preparando whisper.cpp y el modelo (solo tarda la primera vez)…');
await installWhisperCpp({to: WHISPER_DIR, version: WHISPER_VERSION});
await downloadWhisperModel({model: MODEL, folder: MODEL_DIR});

console.log('3/4 · Transcribiendo…');
ffmpeg(['-y', '-loglevel', 'error', '-i', VOICE, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', WAV16]);
const whisperOutput = await transcribe({
	inputPath: WAV16,
	whisperPath: WHISPER_DIR,
	whisperCppVersion: WHISPER_VERSION,
	model: MODEL,
	modelFolder: MODEL_DIR,
	tokenLevelTimestamps: true,
	language: 'es',
	printOutput: false,
});
fs.rmSync(WAV16, {force: true});

// Tokens → palabras (un token que empieza por espacio abre palabra nueva)
const transcriptWords = [];
for (const item of whisperOutput.transcription) {
	for (const tok of item.tokens) {
		if (!tok.text || /^\[.*\]$/.test(tok.text.trim())) continue; // [_BEG_], [_TT_...]
		const start = tok.offsets.from / 1000;
		const end = tok.offsets.to / 1000;
		if (tok.text.startsWith(' ') || transcriptWords.length === 0) {
			transcriptWords.push({text: tok.text.trim(), start, end});
		} else {
			const last = transcriptWords[transcriptWords.length - 1];
			last.text += tok.text;
			last.end = end;
		}
	}
}
const cleanTranscript = transcriptWords.filter((w) => w.text.length > 0);
console.log(`     ${cleanTranscript.length} palabras: "${cleanTranscript.map((w) => w.text).join(' ')}"`);

console.log('4/4 · Alineando con el guion y escribiendo captions.json…');
const script = JSON.parse(fs.readFileSync(SCRIPT, 'utf8'));
const {scenes, matched, total} = alignScriptToTranscript(script, cleanTranscript, audioDurationSec);

fs.writeFileSync(
	OUT,
	JSON.stringify(
		{
			source: 'whisper',
			hasAudio: true,
			audioDurationSec,
			model: MODEL,
			generatedAt: new Date().toISOString(),
			matchedWords: `${matched}/${total}`,
			scenes,
			transcript: cleanTranscript,
		},
		null,
		2,
	) + '\n',
);

console.log(`\n✔ Listo. ${matched}/${total} palabras del guion encontradas en la voz.`);
for (const s of scenes) {
	console.log(`   ${s.id.padEnd(9)} ${s.start.toFixed(2).padStart(6)}s → ${s.end.toFixed(2).padStart(6)}s`);
}
if (matched / total < 0.6) {
	console.warn('\n⚠ Menos del 60% de coincidencia: revisa que la locución siga el guion de script.json.');
}
console.log('\nAhora: npx remotion studio   (o)   npm run render');
