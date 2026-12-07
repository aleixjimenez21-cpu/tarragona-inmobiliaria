import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Confetti, Cork, Flash, Stadium} from '../components/Fx';
import {OrgChart} from '../components/OrgChart';
import {SceneShell} from '../components/SceneShell';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, extrude, FONT_HEAD} from '../lib/theme';

const Scoreboard: React.FC<{at: number}> = ({at}) => {
	const frame = useCurrentFrame();
	if (frame < at) return null;
	const p = pop(frame, at, {damping: 9, stiffness: 380, mass: 0.5});
	const blink = Math.floor((frame - at) / 4) % 2 === 0;
	return (
		<div
			style={{
				position: 'absolute',
				top: 120,
				left: 0,
				right: 0,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				transform: `scale(${interpolate(p, [0, 1], [2.6, 1])}) rotate(${interpolate(p, [0, 1], [10, -2])}deg)`,
				opacity: interpolate(frame - at, [0, 3], [0, 1], clamp),
			}}
		>
			<div style={{fontFamily: FONT_HEAD, fontSize: 70, color: blink ? C.yellow : C.white, letterSpacing: 8, textShadow: extrude('#000', 6)}}>⚽ FINAL ⚽</div>
			<div style={{display: 'flex', alignItems: 'stretch', borderRadius: 22, overflow: 'hidden', border: `10px solid ${C.white}`, boxShadow: `0 0 ${blink ? 120 : 60}px rgba(255,212,0,0.7)`, marginTop: 14}}>
				<div style={{background: C.yellow, color: '#000', fontFamily: FONT_HEAD, fontSize: 120, padding: '18px 34px 6px'}}>CASA</div>
				<div style={{background: '#000', color: C.yellow, fontFamily: FONT_HEAD, fontSize: 140, padding: '10px 36px 0', textShadow: `0 0 30px ${C.yellow}`}}>1 – 1</div>
				<div style={{background: C.yellow, color: '#000', fontFamily: FONT_HEAD, fontSize: 120, padding: '18px 34px 6px'}}>CASA</div>
			</div>
			<div style={{fontSize: 260, marginTop: 30, transform: `rotate(${Math.sin(frame / 2.5) * 14}deg) scale(${1 + Math.abs(Math.sin(frame / 3)) * 0.1})`}}>🤝</div>
		</div>
	);
};

export const Scene5Lawyer: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const frame = useCurrentFrame();
	const tCompany = beat(scene, 'empresa');
	const tLawyer = beat(scene, 'abogado');
	const tScore = beat(scene, 'gana');
	const final = frame >= tScore;
	return (
		<SceneShell
			scene={scene}
			shakeAt={[tLawyer, tScore]}
			backdrop={final ? <Stadium /> : <Cork />}
			overlay={
				<>
					<Confetti at={tScore} />
					<Flash at={[tScore]} color={C.yellow} strength={0.7} />
				</>
			}
		>
			{final ? <Scoreboard at={tScore} /> : <OrgChart leftAt={0} companyAt={tCompany} lawyerAt={tLawyer} />}
		</SceneShell>
	);
};
