import { Stage } from './stage';
import { Director, Timeline } from './director';
import { Overlay, loadFonts } from './overlay';

// Punto de entrada del motor en el navegador headless.
let stage: Stage, director: Director, overlay: Overlay, tl: Timeline;
let lastSt = -1, lastInfo: any = null;

(window as any).ARIZA = {
  async init() {
    await loadFonts();
  },
  load(timeline: Timeline) {
    tl = timeline;
    stage = new Stage();
    (window as any).__stage = stage;
    if (tl.post !== false) stage.enablePost(typeof tl.post === 'object' ? tl.post : {});
    director = new Director(stage);
    director.load(tl);
    director.stop = tl.meta?.stop ?? 0;
    overlay = new Overlay();
    overlay.load(tl, director);
    // primer render para compilar shaders
    director.update(0);
    stage.render();
    return { frames: Math.ceil(tl.duration * tl.fps) };
  },
  frame(i: number, opts: { quality?: number; thumbnail?: boolean; png?: boolean } = {}) {
    const t = i / tl.fps;
    // stop-motion: la escena 3D avanza a 12 fps; rótulos y subtítulos siguen fluidos
    const st = director.stop ? Math.floor(t * director.stop + 1e-6) / director.stop : t;
    // en stop-motion, los fotogramas intermedios reutilizan el render 3D anterior
    let info = lastInfo;
    if (!director.stop || st !== lastSt || !info) {
      info = director.update(st);
      stage.render();
      lastSt = st;
      lastInfo = info;
    }
    const out = overlay.compose(stage.canvas, t, info, i, opts);
    return opts.png ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', opts.quality ?? 0.93);
  },
};
