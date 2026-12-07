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

## Cómo está montado

- `src/data/script.json` – texto de cada escena con inicio/fin (fase 1: palabras repartidas uniformemente).
- `src/lib/timeline.ts` – tiempos de escenas/palabras (de script.json o de captions.json) y `beat()`,
  que da el frame de una palabra dentro de su escena: así los efectos van pegados a la voz.
- `src/scenes/Scene1Hook.tsx … Scene7CTA.tsx`, `src/components/` (Captions, OrgChart, Counter, Shapes…).
- `scripts/align.mjs` – alineación guion ↔ transcripción (tolera errores de Whisper).
- `scripts/make-sfx.sh` – genera los efectos (whoosh, golpe, glitch, sello) con ffmpeg. Se quitan con
  `SFX_ENABLED = false` en `src/Video.tsx`.

Si cambias el texto de la locución, cambia también `script.json` (los subtítulos usan el texto del guion).
