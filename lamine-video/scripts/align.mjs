/**
 * Alinea las palabras del guion con las palabras transcritas por Whisper
 * (alineamiento global tipo Needleman-Wunsch con coincidencia aproximada) y
 * devuelve, para cada escena, sus palabras del guion con tiempos reales.
 * Las palabras que Whisper no reconoce se interpolan entre sus vecinas.
 */

const NUMBERS = {
	'19': 'diecinueve',
	'1': 'uno',
	'50': 'cincuenta',
	'3000': 'tresmil',
};

export const normalize = (w) => {
	const n = w
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]/g, '');
	return NUMBERS[n] ?? n;
};

const levenshtein = (a, b) => {
	const dp = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
	for (let j = 1; j <= b.length; j++) dp[0][j] = j;
	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
	}
	return dp[a.length][b.length];
};

export const similarity = (a, b) => {
	if (!a || !b) return 0;
	if (a === b) return 1;
	return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
};

const MIN_SIM = 0.67;

/**
 * @param script  {scenes: {id, text}[]}
 * @param transcript  [{text, start, end}] en segundos
 * @param audioDurationSec
 */
export const alignScriptToTranscript = (script, transcript, audioDurationSec) => {
	const sw = script.scenes.flatMap((s, sceneIdx) =>
		s.text
			.split(/\s+/)
			.filter(Boolean)
			.map((text) => ({text, sceneIdx, norm: normalize(text)})),
	);
	const tw = transcript.map((w) => ({...w, norm: normalize(w.text)}));
	const n = sw.length;
	const m = tw.length;

	// DP: score máximo alineando sw[0..i) con tw[0..j)
	const score = Array.from({length: n + 1}, () => new Float64Array(m + 1));
	const move = Array.from({length: n + 1}, () => new Uint8Array(m + 1)); // 1 diag, 2 up, 3 left
	for (let i = 1; i <= n; i++) move[i][0] = 2;
	for (let j = 1; j <= m; j++) move[0][j] = 3;
	for (let i = 1; i <= n; i++) {
		for (let j = 1; j <= m; j++) {
			const sim = similarity(sw[i - 1].norm, tw[j - 1].norm);
			const diag = sim >= MIN_SIM ? score[i - 1][j - 1] + sim : -Infinity;
			const up = score[i - 1][j];
			const left = score[i][j - 1];
			if (diag >= up && diag >= left) {
				score[i][j] = diag;
				move[i][j] = 1;
			} else if (up >= left) {
				score[i][j] = up;
				move[i][j] = 2;
			} else {
				score[i][j] = left;
				move[i][j] = 3;
			}
		}
	}

	const times = new Array(n).fill(null);
	for (let i = n, j = m; i > 0 || j > 0; ) {
		const mv = move[i][j];
		if (mv === 1) {
			times[i - 1] = {start: tw[j - 1].start, end: tw[j - 1].end};
			i--;
			j--;
		} else if (mv === 2) {
			i--;
		} else {
			j--;
		}
	}
	const matched = times.filter(Boolean).length;

	// Interpolación de las palabras sin pareja
	const speechStart = tw.length ? tw[0].start : 0;
	const speechEnd = tw.length ? tw[tw.length - 1].end : audioDurationSec;
	let i = 0;
	while (i < n) {
		if (times[i]) {
			i++;
			continue;
		}
		let k = i;
		while (k < n && !times[k]) k++;
		const from = i > 0 ? times[i - 1].end : Math.min(speechStart, times[k]?.start ?? speechStart);
		const to = k < n ? times[k].start : Math.max(speechEnd, from + 0.3 * (k - i));
		const step = Math.max(0, to - from) / (k - i);
		for (let q = i; q < k; q++) {
			times[q] = {start: from + (q - i) * step, end: from + (q - i + 1) * step};
		}
		i = k;
	}
	// monotonía
	for (let q = 1; q < n; q++) {
		if (times[q].start < times[q - 1].start) times[q].start = times[q - 1].start;
		if (times[q].end < times[q].start) times[q].end = times[q].start;
	}

	// Palabras por escena y límites de cada <Sequence>
	const scenes = script.scenes.map((s, idx) => ({
		id: s.id,
		start: 0,
		end: 0,
		words: sw
			.map((w, q) => ({w, q}))
			.filter(({w}) => w.sceneIdx === idx)
			.map(({w, q}) => ({text: w.text, start: round(times[q].start), end: round(times[q].end)})),
	}));
	for (let q = 0; q < scenes.length; q++) {
		const s = scenes[q];
		s.start = q === 0 ? 0 : scenes[q - 1].end;
		const lastEnd = s.words[s.words.length - 1].end;
		if (q === scenes.length - 1) {
			s.end = round(Math.max(audioDurationSec, lastEnd + 0.3));
		} else {
			const nextStart = scenes[q + 1].words[0].start;
			const gap = nextStart - lastEnd;
			// la escena acaba al final real de su frase (con un respiro mínimo si hay silencio)
			s.end = round(gap > 0 ? lastEnd + Math.min(0.15, gap / 2) : nextStart);
			if (s.end <= s.start) s.end = round(s.start + 0.5);
		}
	}

	return {scenes, matched, total: n};
};

const round = (x) => Math.round(x * 1000) / 1000;
