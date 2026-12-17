#!/usr/bin/env bash
# Instala dependencias y descarga las voces libres de Piper (no se versionan por tamaño).
set -e
cd "$(dirname "$0")/.."
npm install
pip install piper-tts numpy
B=https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES
for v in davefx/medium/es_ES-davefx-medium sharvard/medium/es_ES-sharvard-medium carlfm/x_low/es_ES-carlfm-x_low; do
  n=$(basename $v)
  [ -f assets/voices/$n.onnx ] || curl -fL -o assets/voices/$n.onnx "$B/$v.onnx"
  [ -f assets/voices/$n.onnx.json ] || curl -fL -o assets/voices/$n.onnx.json "$B/$v.onnx.json"
done
echo "Listo. Prueba: node pipeline/produce.mjs episodes/ep02-persiana-inteligente.json"

# ── Voces v2: Chatterbox Multilingual (MIT) + Whisper para control de calidad ──
# Entorno aparte (torch es pesado). produce.mjs lo usa por defecto; ARIZA_VOICES=piper vuelve a Piper.
if [ ! -x /opt/tts/bin/python ]; then
  python3 -m venv /opt/tts
  /opt/tts/bin/pip install -q chatterbox-tts faster-whisper librosa soundfile "setuptools<81"
fi
