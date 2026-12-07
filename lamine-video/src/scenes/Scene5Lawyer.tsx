import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {OrgChart} from '../components/OrgChart';
import {SceneShell} from '../components/SceneShell';
import {clamp, pop} from '../lib/anim';
import {beat, SceneTiming} from '../lib/timeline';
import {C, FONT_HEAD} from '../lib/theme';

const Scoreboard: React.FC<{at: number}> = ({at}) => {
	const frame = useCurrentFrame();
	if (frame < at) return null;
	const p = pop(frame, at, {damping: 11, stiffness: 380, mass: 0.5});
	const dim = interpolate(frame, [at, at + 5], [0, 0.78], clamp);
	return (
		<>
			<div style={{position: 'absolute', inset: -400, background: `rgba(11,11,11,${dim})`}} />
			<div
				style={{
					position: 'absolute',
					top: 250,
					left: 0,
					right: 0,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					transform: `scale(${interpolate(p, [0, 1], [2.2, 1])})`,
					opacity: interpolate(frame - at, [0, 3], [0, 1], clamp),
				}}
			>
				<div style={{display: 'flex', alignItems: 'stretch', borderRadius: 22, overflow: 'hidden', border: `8px solid ${C.white}`, boxShadow: '0 0 80px rgba(255,212,0,0.35)'}}>
					<div style={{background: C.yellow, color: '#000', fontFamily: FONT_HEAD, fontSize: 110, padding: '18px 34px 6px'}}>CASA</div>
					<div style={{background: '#000', color: C.yellow, fontFamily: FONT_HEAD, fontSize: 130, padding: '10px 36px 0', fontVariantNumeric: 'tabular-nums'}}>
						1 – 1
					</div>
					<div style={{background: C.yellow, color: '#000', fontFamily: FONT_HEAD, fontSize: 110, padding: '18px 34px 6px'}}>CASA</div>
				</div>
				<div style={{fontSize: 170, marginTop: 30, transform: `rotate(${Math.sin(frame / 3) * 8}deg)`}}>🤝</div>
			</div>
		</>
	);
};

export const Scene5Lawyer: React.FC<{scene: SceneTiming}> = ({scene}) => {
	const tCompany = beat(scene, 'empresa');
	const tLawyer = beat(scene, 'abogado');
	const tScore = beat(scene, 'gana');
	return (
		<SceneShell scene={scene} shakeAt={[tLawyer, tScore]}>
			<OrgChart leftAt={0} companyAt={tCompany} lawyerAt={tLawyer} />
			<Scoreboard at={tScore} />
		</SceneShell>
	);
};
