#!/usr/bin/env python3
"""
Locuciones Ariza v2: Chatterbox Multilingual (Resemble AI, licencia MIT).

Cada personaje tiene una voz de referencia propia (assets/voices/refs/*.wav), generada
con voces libres (Kokoro Apache-2.0, Piper CC0 / dominio público / CC BY 3.0).
Chatterbox interpreta el texto con esa voz y con "exageración" emocional por frase.

Control de calidad automático por frase:
  1. Genera hasta N tomas con semillas distintas.
  2. Transcribe cada toma con Whisper y la compara con el guion.
  3. Recorta lo que sobre tras la última palabra (Chatterbox a veces repite el final).
  4. Se queda con la toma más fiel; los tiempos de palabra salen de Whisper.

Uso: /opt/tts/bin/python voices_cb.py lines.json out_dir
Mismo formato de salida que voices.py (voices.json con dur, env y words).
"""
import difflib, hashlib, json, os, re, subprocess, sys, unicodedata
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voices import envelope, FX  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REFS = os.path.join(ROOT, 'assets', 'voices', 'refs')
SR = 44100
TAKES = int(os.environ.get('ARIZA_TAKES', '3'))

# ref: voz base · ex: exageración por defecto · cfg: ritmo (bajo = más suelto)
# pitch: semitonos de ajuste fino · eq: color final
PROFILES = {
    'ramon':     {'ref': 'sharvard0', 'ex': 0.6, 'cfg': 0.4, 'pitch': -1.0, 'eq': 'bass=g=3:f=120'},
    'marc':      {'ref': 'em_alex', 'ex': 0.55, 'cfg': 0.45, 'pitch': 0.5, 'eq': 'highpass=f=90'},
    'toni':      {'ref': 'carlfm', 'ex': 0.75, 'cfg': 0.35, 'pitch': 0.5, 'eq': 'highpass=f=120,equalizer=f=1800:t=q:w=1:g=3'},
    'fermin':    {'ref': 'em_santa', 'ex': 0.45, 'cfg': 0.5, 'pitch': -0.5, 'eq': 'highpass=f=110'},
    'begona':    {'ref': 'sharvard1', 'ex': 0.65, 'cfg': 0.4, 'pitch': 0.0, 'eq': 'highpass=f=130'},
    'narrador':  {'ref': 'davefx', 'ex': 0.4, 'cfg': 0.5, 'pitch': -1.0, 'eq': 'bass=g=4:f=110'},
    'narradora': {'ref': 'ef_dora', 'ex': 0.9, 'cfg': 0.3, 'pitch': 0.0, 'rate': 1.12,
                  'eq': 'highpass=f=90,equalizer=f=3000:t=q:w=1:g=3,acompressor=threshold=0.1:ratio=4:attack=5:release=60'},
    'quimvo':    {'ref': 'em_alex', 'ex': 0.7, 'cfg': 0.35, 'pitch': 2.5, 'rate': 1.08,
                  'eq': 'highpass=f=110,equalizer=f=3000:t=q:w=1:g=2,acompressor=threshold=0.1:ratio=3:attack=5:release=60'},
    'asistente': {'ref': 'ef_dora', 'ex': 0.3, 'cfg': 0.5, 'pitch': 0.0, 'eq': 'highpass=f=300,lowpass=f=6500'},
}


def spell(s):
    """Pasa cifras y símbolos a palabras para comparar guion y transcripción (25% → veinticinco por ciento)."""
    try:
        from num2words import num2words
        s = re.sub(r'(\d+)[.,](\d+)', lambda m: num2words(int(m.group(1)), lang='es') + ' coma ' + num2words(int(m.group(2)), lang='es'), s)
        s = re.sub(r'\d+', lambda m: ' ' + num2words(int(m.group(0)), lang='es') + ' ', s)
    except ImportError:
        pass
    return s.replace('%', ' por ciento ').replace('€', ' euros ')


def norm(s):
    s = unicodedata.normalize('NFD', spell(s).lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9ñ ]', '', s)


def toks(s):
    return [t for t in norm(s).split() if t]


class Engine:
    def __init__(self):
        import torch
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        from faster_whisper import WhisperModel
        torch.set_num_threads(os.cpu_count() or 4)
        self.torch = torch
        self.tts = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
        self.asr = WhisperModel('small', device='cpu', compute_type='int8')

    def take(self, text, prof, ex, seed):
        self.torch.manual_seed(seed)
        w = self.tts.generate(text, language_id='es', audio_prompt_path=os.path.join(REFS, prof['ref'] + '.wav'),
                              exaggeration=ex, cfg_weight=prof['cfg'], temperature=0.8)
        return w.squeeze(0).numpy(), self.tts.sr

    def words(self, y, sr):
        import librosa
        y16 = librosa.resample(y, orig_sr=sr, target_sr=16000) if sr != 16000 else y
        segs, _ = self.asr.transcribe(y16.astype(np.float32), language='es', beam_size=3, word_timestamps=True)
        return [(w.word.strip(), w.start, w.end) for s in segs for w in (s.words or [])]


def align(script, heard):
    """Asocia palabras del guion a las oídas. Devuelve (puntuación, t_fin, tiempos por palabra)."""
    st = toks(' '.join(script))
    # una palabra oída puede convertirse en varias ("20%" → veinte por ciento): se reparten su tiempo
    exp = []
    for w, a, b in heard:
        parts = toks(w) or ['']
        for i, p in enumerate(parts):
            exp.append((p, a + (b - a) * i / len(parts), a + (b - a) * (i + 1) / len(parts)))
    heard = exp
    ht = [h[0] for h in heard]
    sm = difflib.SequenceMatcher(a=st, b=ht, autojunk=False)
    score = sm.ratio()
    times = [None] * len(st)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            times[a + k] = (heard[b + k][1], heard[b + k][2])
    # extra oído tras la última palabra del guion = repetición a recortar
    last = max((i for i, t in enumerate(times) if t), default=None)
    extra = 0
    if last is not None:
        lb = [b + k for a, b, n in sm.get_matching_blocks() for k in range(n) if a + k == last]
        if lb:
            extra = len(ht) - lb[0] - 1
    score -= 0.08 * extra
    t_end = times[last][1] if last is not None else None
    return score, t_end, times, extra


def fill_times(script_words, times, dur):
    """Interpola tiempos para las palabras del guion que Whisper no reconoció."""
    n = len(script_words)
    known = [(i, t) for i, t in enumerate(times) if t]
    out = []
    for i, w in enumerate(script_words):
        if times[i]:
            t0, t1 = times[i]
        else:
            prev = max((k for k in known if k[0] < i), default=None, key=lambda k: k[0])
            nxt = min((k for k in known if k[0] > i), default=None, key=lambda k: k[0])
            a = prev[1][1] if prev else 0.0
            b = nxt[1][0] if nxt else dur
            gaps = (nxt[0] if nxt else n) - (prev[0] if prev else -1) - 1
            pos = i - (prev[0] if prev else -1) - 1
            step = (b - a) / max(1, gaps)
            t0, t1 = a + step * pos, a + step * (pos + 1)
        out.append({'w': w, 't0': round(float(t0), 3), 't1': round(float(t1), 3)})
    return out


def finish(y, sr, prof, line, out):
    tmp = out + '.tmp.wav'
    sf.write(tmp, y, sr)
    pitch = prof['pitch'] + line.get('pitch', 0)
    filt = []
    if abs(pitch) > 0.01:
        filt.append(f'rubberband=pitch={2 ** (pitch / 12):.4f}:formant=preserved,aformat=sample_fmts=s16')
    rate = line.get('rate', prof.get('rate', 1.0))
    if abs(rate - 1) > 0.01:
        filt.append(f'atempo={rate:.3f}')
    filt.append(prof['eq'])
    if line.get('fx') in FX:
        filt.append(FX[line['fx']])
    filt += ['afade=t=in:d=0.01', 'areverse', 'afade=t=in:d=0.04', 'areverse']
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', ','.join(filt), '-ar', str(SR), '-ac', '1',
                    '-sample_fmt', 's16', out], check=True)
    os.remove(tmp)


def main():
    lines = json.load(open(sys.argv[1]))
    out_dir = sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    cache_path = os.path.join(out_dir, 'voices.json')
    eng = None
    result = {}
    for line in lines:
        who = line['who'].split('#')[0]
        prof = PROFILES.get(who, PROFILES['ramon'])
        text, spoken = line['text'], line.get('spoken', line['text'])
        ex = line.get('ex', prof['ex'])
        key = json.dumps([who, spoken, ex, line.get('rate'), line.get('pitch'), line.get('fx'), line.get('seed'), prof, 'cb3'], sort_keys=True)
        h = hashlib.md5(key.encode()).hexdigest()[:10]
        final = os.path.join(out_dir, f"{line['id']}_{h}.wav")
        meta = final + '.json'
        if not (os.path.exists(final) and os.path.exists(meta)):
            eng = eng or Engine()
            script_words = spoken.split()
            best = None
            for k in range(TAKES):
                seed = line.get('seed', 11) + k * 101
                y, sr = eng.take(spoken, prof, ex, seed)
                heard = eng.words(y, sr)
                score, t_end, times, extra = align(script_words, heard)
                if t_end is not None:
                    y = y[:int(min(len(y), (t_end + 0.12) * sr))]
                # recorta silencio inicial
                lead = np.argmax(np.abs(y) > 0.01) if np.any(np.abs(y) > 0.01) else 0
                lead = max(0, lead - int(0.03 * sr))
                y = y[lead:]
                times = [(a - lead / sr, b - lead / sr) if t else None for t in times for a, b in [t or (0, 0)]]
                cand = (score, k, y, sr, times)
                print(f"    toma {k} {line['id']}: fidelidad {score:.2f} sobra {extra}", flush=True)
                if best is None or score > best[0]:
                    best = cand
                if score > 0.97 and extra == 0:
                    break
            score, k, y, sr, times = best
            finish(y, sr, prof, line, final)
            rate = line.get('rate', prof.get('rate', 1.0))
            times = [(a / rate, b / rate) if t else None for t in times for a, b in [t or (0, 0)]]
            json.dump({'times': times, 'score': score}, open(meta, 'w'))
        x, sr = sf.read(final, dtype='float32')
        dur = len(x) / sr
        m = json.load(open(meta))
        disp = text.split()
        times = m['times'] if len(disp) == len(m['times']) else [None] * len(disp)
        words = fill_times(disp, times, dur)
        result[line['id']] = {'file': final, 'dur': round(dur, 3), 'env': envelope(x, sr), 'words': words}
        print(f"  voz {line['id']:>8} {who:<9} {dur:5.2f}s  fid {m['score']:.2f}  {text}", flush=True)
    json.dump(result, open(cache_path, 'w'))


if __name__ == '__main__':
    main()
