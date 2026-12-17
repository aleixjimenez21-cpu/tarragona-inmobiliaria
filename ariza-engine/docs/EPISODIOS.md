# Formato de episodio

Un episodio es una lista de **beats**. La duración de cada beat la marca su frase (la voz real sintetizada) más `hold`, o `dur` si no hay diálogo. Así el ritmo se ajusta solo a las voces.

```jsonc
{
  "id": "ep02-persiana-inteligente",
  "series": "E",                       // A–H (ver editorial)
  "set": "piso", "setOptions": { "oldWindow": true },
  "meta": { "badge": { "series": "Padre vs. Hijo", "ep": "EP.01" } },
  "score": { "stop": 22, "share": 23, "retention": 18, "original": 13, "comments": 14, "total": 90 },
  "music": [{ "track": "bouncy", "at": 0, "gain": -21 }],
  "cast": { "ramon": { "pos": [0.8, -2.4], "rotY": -28, "pose": "reachUp" } },
  "thumbnail": { "beat": "lift", "offset": 1.3, "texts": [{ "style": "hook", "text": "…" }] },
  "publish": { "title": "…", "hook": "…", "description": "…", "cta": "…", "hashtags": [] },
  "beats": [
    {
      "id": "hook",
      "cam": { "target": "ramon", "frame": "ms", "angle": 24, "move": "push" },
      "say": { "who": "marc", "text": "Papá, ¿todavía tiras de la cinta?", "emo": "smug" },
      "do": [
        { "who": "ramon", "gesture": "pullStrap", "dur": 2.1 },
        { "set": "ventana.persiana", "keys": [[0, 0.78], [2.1, 0.42, "out"]] },
        { "sfx": "rattle", "gain": -14 },
        { "text": "EQUIPO CINTA VS. EQUIPO MOTOR", "style": "hook", "dur": 2.6 }
      ]
    }
  ]
}
```

## Tiempos (`at`)
Número = segundos desde el inicio del beat · `"S+0.2"` desde que empieza la frase · `"L-0.3"` respecto al final de la frase · `"L0+0.1"` final de la primera frase · `"E-0.5"` respecto al final del beat.

## Acciones (`do`)
| Clave | Ejemplo |
|---|---|
| `pose` | `idle relaxed handsHips crossArms point pointUp pointSelf shrug armsUp celebrate facepalm think phone phoneUp present shock handsHead reachUp pull sneak sit slouch sitFloor fist dive run freeze hero wave hang` |
| `emo` | `neutral happy laugh angry furious shocked smug sad suspicious panic proud annoyed scheming worried dreamy determined blank pain` |
| `gesture` | `take jump hop nod shake laugh shiver tremble stomp pullStrap tug spin vibrate bow sigh lean fallBack wobble beat wag run` |
| `move` / `turn` / `look` | `{"move":[x,z],"dur":1}` · `{"turn":90}` · `{"look":"marc" \| "camera" \| ancla \| null}` |
| `offset` | Trayectoria libre `[[t,[x,y,z]],…]` para vuelos y caídas |
| `prop` | `phone tape cup remote binoculars drill tablet` |
| `set` | Control animable de set o prop: `ventana.persiana`, `ventana.open`, `ventana.strap`, `aire.on`, `aire.flow`, `lights`, `sun`, `v_b21.persiana`… |
| `sfx` | `whoosh whip pop boing thud crash snap ding scratch braam hit riser tick motor rattle slide beep error powerdown wind sparkle zip fall gulp tada logo gasp drum heartbeat impact tape drill bell_alarm cricket` |
| `fx` | `shake flash punch impact letterbox tint desat cold hot noir black` |
| `text` (style) | `hook label title poll price caption sfx stamp notif` |
| `freeze` | Congela la escena N segundos (los rótulos siguen vivos) |
| `music` | `bouncy sneaky epic tension lounge` |

## Cámara
`target` (personaje, lista de personajes para un plano conjunto, ancla del set o `[x,y,z]`) · `frame` `ecu cu mcu ms mws ws est` · `angle` (grados; 0 = de frente al set) · `pitch` · `move` `push pull crash crashOut orbitL orbitR rise drop truckL truckR vertigo static` · `whip: true` (barrido al cortar) · `blend` (transición suave) · `offset` · `fov`.

**Regla de plano y contraplano:** para ver la cara de quien mira a otro personaje, coloca la cámara del lado del personaje mirado.
