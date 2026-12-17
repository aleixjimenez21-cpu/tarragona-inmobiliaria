import { Stage } from './stage';
import { Director, Timeline } from './director';
import { Overlay, loadFonts } from './overlay';

// Punto de entrada del motor en el navegador headless.
let stage: Stage, director: Director, overlay: Overlay, tl: Timeline;

(window as any).ARIZA = {
  async init() {
    await loadFonts();
  },
  load(timeline: Timeline) {
    tl = timeline;
    stage = new Stage();
    director = new Director(stage);
    director.load(tl);
    overlay = new Overlay();
    overlay.load(tl, director);
    // primer render para compilar shaders
    director.update(0);
    stage.render();
    return { frames: Math.ceil(tl.duration * tl.fps) };
  },
  frame(i: number, opts: { quality?: number; thumbnail?: boolean; png?: boolean } = {}) {
    const t = i / tl.fps;
    const info = director.update(t);
    stage.render();
    const out = overlay.compose(stage.canvas, t, info, i, opts);
    return opts.png ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', opts.quality ?? 0.93);
  },
};
