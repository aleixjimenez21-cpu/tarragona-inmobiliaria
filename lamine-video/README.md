# Vídeo "Lamine Yamal se monta una inmobiliaria" (Remotion)

Vertical 1080×1920 · 30 fps · ~35 s · motion graphics + subtítulos palabra a palabra.

```bash
npm install
npx remotion studio                                              # previsualizar
npx remotion render Video out/lamine_inmobiliaria.mp4 --crf 18   # render (o: npm run render)
```

## Meter tu voz (fase 2)

1. Copia tu locución a `public/voz.wav`.
2. `npm run sync-voice` → transcribe con whisper.cpp (marcas por palabra), la alinea con el guion
   y escribe `src/data/captions.json`. Después, `npm run render`.

El vídeo detecta `captions.json` solo: resincroniza subtítulos, golpes de cada escena y la duración
de cada `<Sequence>`, añade `<Audio src={staticFile('voz.wav')}>` y ajusta la duración total a la voz.
La primera vez descarga y compila whisper.cpp y el modelo `medium` (~1,5 GB; `WHISPER_MODEL=small`
para uno más ligero). `npm run sync-voice -- --reset` vuelve a la fase 1.

## Estilo

Motion graphics "sin sentido" a tope: cada escena tiene su fondo (rayos, retícula vaporwave, papel,
corcho de conspiración, atardecer, estadio, versus), y **Navecita** (la nave industrial con ojos saltones)
hace de protagonista absurda: aterriza como un ovni, se encoge de hombros, se come los coches y baila
con corona. Encima: grano de película, scanlines, flashes en los cortes, barridos de cámara, golpes con
colores invertidos, lluvias y explosiones de emojis y emojis que reaccionan a los subtítulos.

El render usa 1 pestaña de Chrome (`remotion.config.ts`): con varias en paralelo algunos frames
pueden salir en mosaico por falta de memoria de GPU. Si quieres probar más rápido: `--concurrency=2`
y revisa el vídeo.

## Cómo está montado

- `src/data/script.json` – texto de cada escena con inicio/fin (fase 1: palabras repartidas uniformemente).
- `src/lib/timeline.ts` – tiempos de escenas/palabras (de script.json o de captions.json) y `beat()`,
  que da el frame de una palabra dentro de su escena: así los efectos van pegados a la voz.
- `src/scenes/Scene1Hook.tsx … Scene7CTA.tsx`, `src/components/` (Captions, OrgChart, Counter, Shapes,
  Fx = fondos/partículas/acabado, Characters = Navecita, ojos, reloj derretido…).
- `scripts/align.mjs` – alineación guion ↔ transcripción (tolera errores de Whisper).
- `scripts/make-sfx.sh` – genera los efectos con ffmpeg (whoosh, golpe, boom, glitch, sello, pop, boing,
  ka-ching y bocina de estadio). Se quitan con
  `SFX_ENABLED = false` en `src/Video.tsx`.

Si cambias el texto de la locución, cambia también `script.json` (los subtítulos usan el texto del guion).
