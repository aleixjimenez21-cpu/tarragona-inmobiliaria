# Ariza Viral Engine

Motor propio para producir vídeos verticales en 3D (1080 × 1920, 30 fps, MP4) para Instagram Reels, TikTok, YouTube Shorts y Facebook, a partir de un **archivo de episodio en JSON**.

```
episodes/*.json ──► voces (Piper TTS + perfil de personaje)
                 ──► línea de tiempo (beats → eventos absolutos)
                 ──► render 3D (Three.js en Chromium headless, fotograma a fotograma)
                 ──► audio (efectos y música sintetizados + mezcla + −14 LUFS)
                 ──► MP4 + miniatura + textos de publicación
```

## Uso

```bash
npm run setup                                   # dependencias + voces libres
node pipeline/produce.mjs episodes/ep02-persiana-inteligente.json            # vídeo completo
node pipeline/produce.mjs episodes/ep02-persiana-inteligente.json --stills=1s,5s,9.5s   # fotogramas de control
node pipeline/produce.mjs episodes/X.json --audio      # solo voces + mezcla
python3 editorial/ideas.py                       # regenera la base editorial (100 ideas + top 10)
```

Salida en `out/<id>/`: `<id>.mp4`, `miniatura.jpg`, `publicacion.md` / `publicacion.json` (títulos, descripciones y hashtags por plataforma, más créditos de licencias).

En este contenedor (sin GPU, 4 núcleos) el render va a ~3,5 fotogramas/s con 3 procesos: unos 3–4 minutos por vídeo de 20 s.

## Por qué este stack

| Herramienta | Decisión | Motivo |
|---|---|---|
| **Three.js + TypeScript** | ✅ núcleo | 3D estilizado en tiempo real, sin GPU (SwiftShader), control total. |
| **FFmpeg** | ✅ | Codificación H.264, normalización EBU R128, mezcla y procesado de voz. |
| **Piper TTS** | ✅ | Voces en castellano locales y con licencia libre (davefx CC0, carlfm dominio público, sharvard CC BY 3.0). |
| Remotion | ❌ | Requiere licencia de empresa por encima de 3 empleados y añade poco sobre nuestro render determinista. |
| Blender | ⏸ fase 2 | Mejor calidad final pero render lento sin GPU. Encaja para importar modelos `.glb` más detallados más adelante. |

## Estructura

```
src/runtime/            Código que corre en el navegador (bundle con esbuild)
  stage.ts              Renderer, luces, environment map, tonemapping
  director.ts           Evalúa la línea de tiempo en cualquier instante (sin estado → render paralelo)
  overlay.ts            Compositor 2D: grading, grano, subtítulos, rótulos, efectos de montaje
  characters/rig.ts     Rig procedural de personajes "vinilo" (caras expresivas, lip-sync)
  characters/cast.ts    Biblioteca de personajes: Ramón, Marc, Toni, Fermín, Begoña
  anim/library.ts       Biblioteca de poses, emociones y gestos reutilizables
  sets/sets.ts          Biblioteca de escenarios: piso (+cocina), patio de luces, estudio
  props/products.ts     Objetos y productos: ventana corredera + persiana + cinta, aire, sofá…
pipeline/
  produce.mjs           Orquestador (compilador de episodios, render paralelo, mux, miniatura)
  voices.py             Sistema de locuciones (perfiles de voz, envolvente lip-sync, tiempos de palabra)
  audio.py              35 efectos y 5 músicas 100 % sintetizados + mezcla con ducking + loudnorm
  publish.cjs           Generador de títulos, descripciones y hashtags
editorial/              Base de datos editorial (100 ideas puntuadas)
episodes/               Un archivo por vídeo
docs/                   Identidad audiovisual y guía de formato de episodio
```

Ver `docs/IDENTIDAD.md` y `docs/EPISODIOS.md`.
