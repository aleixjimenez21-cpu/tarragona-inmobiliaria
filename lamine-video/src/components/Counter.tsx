import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {clamp} from '../lib/anim';
import {C, FONT_HEAD} from '../lib/theme';

// Formato español con punto de millar (3.000), sin depender de Intl.
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Contador de 0 € a `to` € que empieza en el frame `at` y dura `duration` frames. */
export const Counter: React.FC<{at: number; to?: number; duration?: number; fontSize?: number; shadow?: string}> = ({
	at,
	to = 3000,
	duration = 22,
	fontSize = 230,
	shadow,
}) => {
	const frame = useCurrentFrame();
	const value = interpolate(frame, [at, at + duration], [0, to], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const done = frame >= at + duration;
	const bump = done ? interpolate(frame, [at + duration, at + duration + 6], [1.12, 1], clamp) : 1;
	return (
		<div
			style={{
				fontFamily: FONT_HEAD,
				fontSize,
				color: C.yellow,
				lineHeight: 1,
				fontVariantNumeric: 'tabular-nums',
				transform: `scale(${bump})`,
				textShadow: [shadow, done ? '0 0 60px rgba(255,212,0,0.45)' : ''].filter(Boolean).join(', ') || 'none',
			}}
		>
			{fmt(value)} €
		</div>
	);
};
