import {loadFont as loadAnton} from '@remotion/google-fonts/Anton';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMarker} from '@remotion/google-fonts/PermanentMarker';

const anton = loadAnton('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']});
const inter = loadInter('normal', {weights: ['400', '600', '800'], subsets: ['latin', 'latin-ext']});

const marker = loadMarker('normal', {weights: ['400'], subsets: ['latin']});

export const EMOJI = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';

export const FONT_HEAD = `${anton.fontFamily}, Impact, ${EMOJI}`;
export const FONT_BODY = `${inter.fontFamily}, Arial, ${EMOJI}`;
export const FONT_HAND = `${marker.fontFamily}, 'Comic Sans MS', ${EMOJI}`;

export const C = {
	bg: '#0B0B0B',
	yellow: '#FFD400',
	red: '#FF3B30',
	green: '#34C759',
	white: '#FFFFFF',
	grey: '#2A2A2A',
	pink: '#FF4FD8',
	cyan: '#00E5FF',
	purple: '#6B2BFF',
	orange: '#FF8A00',
	greyLight: '#8A8A8A',
};

export const W = 1080;
export const H = 1920;

/** Zona segura: nada importante en los 250 px de arriba ni en los 420 px de abajo. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = H - 420; // 1500

/** Zona de gráficos de cada escena (encima de los subtítulos). */
export const STAGE = {top: 270, height: 930}; // 270 → 1200

/** Banda de subtítulos. */
export const CAPTIONS = {top: 1225, height: 240}; // 1225 → 1465

/** Texto con extrusión 3D a base de sombras apiladas. */
export const extrude = (color: string, depth = 10, dx = 1, dy = 1) =>
	[
		...Array.from({length: depth}, (_, i) => `${(i + 1) * dx}px ${(i + 1) * dy}px 0 ${color}`),
		`${depth * dx + 6}px ${depth * dy + 10}px 24px rgba(0,0,0,0.55)`,
	].join(', ');
