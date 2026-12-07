import React from 'react';
import {Composition} from 'remotion';
import {FPS, TOTAL_FRAMES} from './lib/timeline';
import {H, W} from './lib/theme';
import {Video} from './Video';

export const RemotionRoot: React.FC = () => (
	<Composition id="Video" component={Video} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} />
);
