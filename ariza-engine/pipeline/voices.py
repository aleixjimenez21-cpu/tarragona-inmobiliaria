#!/usr/bin/env python3
"""
Sistema de locuciones Ariza.
Sintetiza cada frase con Piper (voces libres: davefx CC0, carlfm dominio público,
sharvard CC BY 3.0) y aplica un "perfil de personaje" con FFmpeg (tono, velocidad,
ecualización). Devuelve duración, envolvente para lip-sync y tiempos de palabra.

Uso: python3 voices.py lines.json out_dir
lines.json: [{"id": "b1", "who": "ramon", "text": "...", "rate": 1.0, "pitch": 0, "fx": "shout"}]
"""
import json, os, subprocess, sys, wave, hashlib, re
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = os.path.join(ROOT, 'assets', 'voices')
FPS = 30
SR = 44100

# Perfiles de voz: modelo base + transformación. Ajustables sin tocar código.
PROFILES = {
    'ramon':    {'model': 'es_ES-davefx-medium', 'speaker': 0, 'length': 1.02, 'pitch': -3.0, 'eq': 'bass=g=4:f=140,equalizer=f=2500:t=q:w=1:g=2', 'noise': 0.75},
    'marc':     {'model': 'es_ES-davefx-medium', 'speaker': 0, 'length': 0.86, 'pitch': 2.5, 'eq': 'highpass=f=110,equalizer=f=4000:t=q:w=1:g=2', 'noise': 0.8},
    'toni':     {'model': 'es_ES-carlfm-x_low', 'speaker': 0, 'length': 0.88, 'pitch': 0.5, 'eq': 'highpass=f=260,equalizer=f=1400:t=q:w=0.8:g=7,equalizer=f=3200:t=q:w=1:g=3', 'noise': 0.8},
    'fermin':   {'model': 'es_ES-davefx-medium', 'speaker': 0, 'length': 1.1, 'pitch': 4.5, 'eq': 'highpass=f=180,tremolo=f=5:d=0.18,equalizer=f=1800:t=q:w=1:g=3', 'noise': 0.7},
    'begona':   {'model': 'es_ES-sharvard-medium', 'speaker': 1, 'length': 0.9, 'pitch': 1.0, 'eq': 'highpass=f=150,equalizer=f=3500:t=q:w=1:g=2', 'noise': 0.7},
    'narrador': {'model': 'es_ES-davefx-medium', 'speaker': 0, 'length': 1.18, 'pitch': -4.5, 'eq': 'bass=g=6:f=110,aecho=0.8:0.6:60|120:0.25|0.15', 'noise': 0.55},
    'asistente':{'model': 'es_ES-sharvard-medium', 'speaker': 1, 'length': 1.0, 'pitch': 0.0, 'eq': 'highpass=f=300,lowpass=f=6000,aecho=0.7:0.5:20:0.2', 'noise': 0.3},
}

FX = {
    'shout': 'acompressor=threshold=0.1:ratio=6:attack=5:release=50,volume=3dB',
    'whisper': 'lowpass=f=3500,volume=-6dB',
    'phone': 'highpass=f=400,lowpass=f=3200',
    'echo': 'aecho=0.8:0.7:200:0.3',
}


def piper(text, prof, length, out):
    model = os.path.join(VOICES, prof['model'] + '.onnx')
    cmd = [sys.executable, '-m', 'piper', '-m', model, '-f', out, '--length-scale', str(length),
           '--noise-scale', str(prof.get('noise', 0.667)), '--sentence-silence', '0.05']
    if prof.get('speaker'):
        cmd += ['-s', str(prof['speaker'])]
    subprocess.run(cmd, input=text.encode('utf-8'), check=True, capture_output=True)


def process(raw, out, prof, line):
    pitch = prof['pitch'] + line.get('pitch', 0)
    ratio = 2 ** (pitch / 12)
    filt = [f'rubberband=pitch={ratio:.4f}:formant=preserved,aformat=sample_fmts=s16' if abs(pitch) > 0.01 else 'anull', prof['eq']]
    if line.get('fx') in FX:
        filt.append(FX[line['fx']])
    # recorte de silencios de los extremos + pequeño margen
    filt += ['silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02',
             'areverse', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04', 'areverse']
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', ','.join(filt), '-ar', str(SR), '-ac', '1', out], check=True)


def read_wav(path):
    with wave.open(path) as w:
        n = w.getnframes()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
        return data, w.getframerate()


def envelope(x, sr):
    hop = sr // FPS
    n = int(np.ceil(len(x) / hop))
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    ref = np.percentile(rms, 92) + 1e-6
    v = np.clip(rms / ref, 0, 1.2)
    v = np.where(v < 0.15, 0, v)
    # ataque rápido, caída suave + ligera cuantización para "mordida" cartoon
    out = np.zeros_like(v)
    prev = 0
    for i, s in enumerate(v):
        prev = s if s > prev else prev * 0.55 + s * 0.45
        out[i] = prev
    out = np.sqrt(np.clip(out, 0, 1)) * 0.9
    # alterna apertura para que la boca "articule" aunque el volumen sea constante
    mod = 0.75 + 0.25 * np.sin(np.arange(len(out)) * 2.1)
    return [round(float(a * m), 3) for a, m in zip(out, mod)]


def word_times(text, x, sr):
    """Reparte palabras sobre los tramos con voz, respetando pausas de puntuación."""
    words = [w for w in re.split(r'\s+', text.strip()) if w]
    dur = len(x) / sr
    # detecta tramos sonoros
    hop = int(sr * 0.01)
    e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    thr = max(1e-4, np.percentile(e, 90) * 0.08)
    voiced = e > thr
    # pesos: letras + pausas
    weights = []
    for w in words:
        base = len(re.sub(r'[^\wáéíóúüñÁÉÍÓÚÜÑ]', '', w)) + 1.5
        weights.append(base)
    total_voiced = voiced.sum() * 0.01
    pause_w = sum(1 for w in words[:-1] if re.search(r'[,.;:!?…]$', w))
    speech = max(0.2, total_voiced)
    gap = 0.0 if pause_w == 0 else max(0, (dur - speech)) / max(1, pause_w)
    gap = min(gap, 0.35)
    span = dur - gap * pause_w
    tot = sum(weights)
    t = 0.0
    out = []
    for w, wt in zip(words, weights):
        d = span * wt / tot
        out.append({'w': w, 't0': round(t, 3), 't1': round(t + d, 3)})
        t += d
        if re.search(r'[,.;:!?…]$', w):
            t += gap
    return out, dur


def main():
    lines = json.load(open(sys.argv[1]))
    out_dir = sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    result = {}
    for line in lines:
        who = line['who'].split('#')[0]
        prof = PROFILES.get(who, PROFILES['ramon'])
        text = line['text']
        spoken = line.get('spoken', text)
        h = hashlib.md5(json.dumps([who, spoken, line.get('rate'), line.get('pitch'), line.get('fx'), prof], sort_keys=True).encode()).hexdigest()[:10]
        final = os.path.join(out_dir, f"{line['id']}_{h}.wav")
        if not os.path.exists(final):
            raw = final + '.raw.wav'
            piper(spoken, prof, prof['length'] / line.get('rate', 1.0), raw)
            process(raw, final, prof, line)
            os.remove(raw)
        x, sr = read_wav(final)
        words, dur = word_times(text, x, sr)
        result[line['id']] = {'file': final, 'dur': round(dur, 3), 'env': envelope(x, sr), 'words': words}
        print(f"  voz {line['id']:>8} {who:<9} {dur:5.2f}s  {text}")
    json.dump(result, open(os.path.join(out_dir, 'voices.json'), 'w'))


if __name__ == '__main__':
    main()
