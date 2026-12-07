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
ls -la public/sfx
