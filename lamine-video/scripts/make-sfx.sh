#!/usr/bin/env bash
# Genera efectos de sonido sintéticos (sin licencias) en public/sfx con ffmpeg.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/sfx
FF="${FFMPEG:-ffmpeg}"
command -v "$FF" >/dev/null || FF="npx remotion ffmpeg"

# whoosh: ruido filtrado con barrido y fundido
$FF -y -loglevel error -f lavfi -i "anoisesrc=d=0.45:c=pink:a=0.9" \
  -af "highpass=f=300,lowpass=f=4000,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.25:d=0.2,volume=1.6" \
  -ar 44100 -ac 1 public/sfx/whoosh.wav
# golpe seco: seno grave con caída rápida + clic
$FF -y -loglevel error -f lavfi -i "sine=f=55:d=0.5" -f lavfi -i "anoisesrc=d=0.05:c=white:a=0.8" \
  -filter_complex "[0]afade=t=out:st=0:d=0.5:curve=exp,volume=2.4[a];[1]lowpass=f=2500[b];[a][b]amix=inputs=2:normalize=0" \
  -ar 44100 -ac 1 public/sfx/hit.wav
# glitch: ráfagas de onda cuadrada y ruido troceadas
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.5*sgn(sin(2*PI*(180+900*mod(floor(t*40),3))*t))*gt(sin(2*PI*22*t),-0.2)':d=0.35" \
  -af "acrusher=bits=4:mix=0.8,afade=t=out:st=0.25:d=0.1" \
  -ar 44100 -ac 1 public/sfx/glitch.wav
# sello: golpe medio con algo de cuerpo
$FF -y -loglevel error -f lavfi -i "sine=f=120:d=0.3" -f lavfi -i "anoisesrc=d=0.08:c=brown:a=1" \
  -filter_complex "[0]afade=t=out:st=0:d=0.3:curve=exp,volume=1.8[a];[1]lowpass=f=900,afade=t=out:st=0:d=0.08[b];[a][b]amix=inputs=2:normalize=0" \
  -ar 44100 -ac 1 public/sfx/stamp.wav
# pop: barrido ascendente cortito
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.8*sin(2*PI*(400*t+4000*t*t))*exp(-t*35)':d=0.15" -ar 44100 -ac 1 public/sfx/pop.wav
# boing: muelle de dibujos animados
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.7*sin(2*PI*(180*t+60*t*t) - 7*cos(2*PI*14*t))*exp(-t*3.5)':d=0.7" -ar 44100 -ac 1 public/sfx/boing.wav
# ka-ching: caja registradora
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.35*(sin(2*PI*2093*t)+sin(2*PI*2637*t))*exp(-t*9)+0.45*(sin(2*PI*3136*t)+0.5*sin(2*PI*4186*t))*exp(-(t-0.1)*5)*gt(t,0.1)':d=0.8" -ar 44100 -ac 1 public/sfx/kaching.wav
# bocina de estadio (tres toques)
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.22*(2*(t*233-floor(0.5+t*233))+2*(t*294-floor(0.5+t*294))+2*(t*349-floor(0.5+t*349)))*(between(t,0,0.16)+between(t,0.22,0.36)+between(t,0.42,1.05))':d=1.1" \
  -af "lowpass=f=3500,afade=t=out:st=0.95:d=0.15" -ar 44100 -ac 1 public/sfx/airhorn.wav
# boom grave
$FF -y -loglevel error -f lavfi -i "aevalsrc='0.95*sin(2*PI*(70*t-14*t*t))*exp(-t*2.2)':d=1.3" -af "volume=1.4,alimiter=limit=0.9" -ar 44100 -ac 1 public/sfx/boom.wav
ls -la public/sfx
