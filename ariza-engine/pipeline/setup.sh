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
