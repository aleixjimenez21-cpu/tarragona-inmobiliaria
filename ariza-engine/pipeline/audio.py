#!/usr/bin/env python3
"""
Sistema de efectos sonoros + música + mezcla.
Todo el audio no vocal se SINTETIZA aquí: cero samples de terceros, cero licencias.

Uso: python3 audio.py timeline.json voices.json out.wav
"""
import json, sys, os, subprocess, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(SR * d)) / SR


def env_adsr(n, a=0.005, d=0.1, s=0.0, r=0.05):
    e = np.zeros(n)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = max(1, min(A, n)); e[:A] = np.linspace(0, 1, A)
    D2 = max(0, min(D, n - A)); e[A:A + D2] = np.linspace(1, s, D2) if D2 else []
    e[A + D2:] = s
    if R and n > R:
        e[-R:] *= np.linspace(1, 0, R)
    return e


def lp(x, cutoff):
    """Filtro paso bajo de un polo (cutoff puede ser array)."""
    if np.ndim(cutoff) == 0:
        from scipy.signal import lfilter
        a = np.exp(-2 * np.pi * float(cutoff) / SR)
        return lfilter([1 - a], [1, -a], x)
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * c / SR)
    y = np.zeros_like(x)
    prev = 0.0
    for i in range(len(x)):
        prev = (1 - a[i]) * x[i] + a[i] * prev
        y[i] = prev
    return y


def hp(x, cutoff):
    return x - lp(x, cutoff)


def noise(d):
    return rng.uniform(-1, 1, int(SR * d))


def sweep(f0, f1, d, shape='exp'):
    t = t_(d)
    if shape == 'exp':
        f = f0 * (f1 / f0) ** (t / d)
    else:
        f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak


# ── Biblioteca de efectos ───────────────────────────────────────────────────
def sfx_whoosh(d=0.45):
    n = noise(d)
    t = t_(d)
    cut = 300 + 5000 * np.sin(np.pi * t / d) ** 2
    e = np.sin(np.pi * t / d) ** 1.5
    return norm(lp(n, cut) * e, 0.7)

def sfx_whip():
    return sfx_whoosh(0.22)

def sfx_pop():
    d = 0.12
    return norm(sweep(900, 180, d) * env_adsr(int(SR * d), 0.002, 0.1), 0.8)

def sfx_boing():
    d = 0.6
    t = t_(d)
    f = 180 + 260 * np.exp(-t * 5) * (1 + 0.5 * np.sin(2 * np.pi * 14 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return norm(x * np.exp(-t * 4.5), 0.8)

def sfx_thud():
    d = 0.35
    t = t_(d)
    x = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 6) + 45) / SR) * np.exp(-t * 12)
    x += lp(noise(d), 600) * np.exp(-t * 30) * 0.8
    return norm(x, 0.95)

def sfx_crash():
    d = 1.4
    t = t_(d)
    x = noise(d) * np.exp(-t * 4)
    for f in [523, 811, 1307, 1999, 2711, 3411]:
        x += 0.25 * np.sin(2 * np.pi * f * t * (1 + 0.002 * rng.standard_normal())) * np.exp(-t * (3 + f / 900))
    x = hp(x, 200)
    return norm(x, 0.85)

def sfx_snap():
    d = 0.18
    t = t_(d)
    x = noise(d) * np.exp(-t * 60)
    x += np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 80) * 0.6
    return norm(hp(x, 800), 0.9)

def sfx_ding():
    d = 1.2
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in [(1318, 1, 3), (2637, 0.4, 5), (3950, 0.2, 7), (1760, 0.3, 4)])
    return norm(x * env_adsr(len(t), 0.002, 1.2, 0, 0.01), 0.6)

def sfx_scratch():
    d = 0.5
    t = t_(d)
    rate = 1 + 0.9 * np.sin(2 * np.pi * 6 * t)
    n = noise(d)
    x = lp(n, 600 + 2500 * np.abs(rate)) * np.abs(np.sin(2 * np.pi * 6 * t))
    return norm(hp(x, 300), 0.8)

def sfx_braam():
    d = 2.6
    t = t_(d)
    x = np.zeros_like(t)
    for f in [43.65, 43.65 * 1.005, 87.3, 87.3 * 0.995, 130.8, 65.4]:
        ph = 2 * np.pi * f * t
        x += 2 * ((ph / (2 * np.pi)) % 1) - 1  # saw
    x = np.tanh(lp(x, 900 * np.exp(-t * 0.8) + 200) * 1.8)
    e = env_adsr(len(t), 0.04, 0.4, 0.75, 1.2)
    return norm(x * e, 0.95)

def sfx_hit():
    d = 1.5
    t = t_(d)
    x = np.sin(2 * np.pi * np.cumsum(30 + 80 * np.exp(-t * 18)) / SR) * np.exp(-t * 3)
    x += lp(noise(d), 2500) * np.exp(-t * 18) * 0.7
    return norm(np.tanh(x * 1.6), 0.95)

def sfx_riser(d=1.5):
    t = t_(d)
    x = sweep(120, 1600, d) * 0.4 + lp(noise(d), 300 + 6000 * (t / d) ** 2) * 0.8
    return norm(x * (t / d) ** 2, 0.7)

def sfx_tick():
    d = 0.05
    t = t_(d)
    return norm(np.sin(2 * np.pi * 3000 * t) * np.exp(-t * 200) + noise(d) * np.exp(-t * 300) * 0.3, 0.5)

def sfx_motor(d=1.6):
    t = t_(d)
    x = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.3 + np.sin(2 * np.pi * 220 * t) * 0.5 + np.sin(2 * np.pi * 330 * t) * 0.2
    x = lp(x, 1200) * env_adsr(len(t), 0.08, 0.1, 1, 0.12)
    return norm(x, 0.5)

def sfx_rattle(d=1.2):
    out = np.zeros(int(SR * d))
    for i in range(14):
        p = int(SR * (i / 14) * d * (0.6 + 0.4 * rng.random()))
        c = sfx_clack()
        out[p:p + len(c)] += c[:max(0, len(out) - p)] * (0.5 + 0.5 * rng.random())
    return norm(out, 0.8)

def sfx_clack():
    d = 0.08
    t = t_(d)
    f = 900 + 600 * rng.random()
    return (np.sin(2 * np.pi * f * t) + noise(d) * 0.6) * np.exp(-t * 70)

def sfx_slide():
    d = 0.6
    t = t_(d)
    x = lp(noise(d), 900) * env_adsr(len(t), 0.05, 0.1, 0.8, 0.15)
    x += np.sin(2 * np.pi * 70 * t) * 0.2 * env_adsr(len(t), 0.05, 0.1, 0.8, 0.15)
    return norm(x, 0.55)

def sfx_beep():
    d = 0.42
    t = t_(d)
    x = np.where(t < 0.18, np.sin(2 * np.pi * 880 * t), np.sin(2 * np.pi * 1320 * t))
    e = np.where(t < 0.18, env_adsr(len(t), 0.005, 0.17, 0, 0.0), 1) * np.where(t >= 0.2, np.exp(-(t - 0.2) * 10), 1)
    return norm(x * e * (t > 0) * np.where((t > 0.17) & (t < 0.2), 0, 1), 0.45)

def sfx_error():
    d = 0.5
    t = t_(d)
    x = np.where(t < 0.22, np.sin(2 * np.pi * 440 * t), np.sin(2 * np.pi * 330 * t))
    x *= np.where((t > 0.2) & (t < 0.25), 0, 1) * np.exp(-t * 2)
    return norm(x, 0.45)

def sfx_powerdown():
    d = 1.0
    t = t_(d)
    x = sweep(600, 40, d) * np.exp(-t * 2.5)
    return norm(x + lp(noise(d), 300) * 0.1 * np.exp(-t * 3), 0.7)

def sfx_wind(d=2.0):
    t = t_(d)
    x = lp(noise(d), 400 + 300 * np.sin(2 * np.pi * 0.7 * t) ** 2)
    return norm(x * env_adsr(len(t), 0.3, 0.1, 1, 0.4), 0.5)

def sfx_sparkle():
    d = 0.8
    out = np.zeros(int(SR * d))
    for i in range(8):
        p = int(SR * i * 0.07)
        f = 2000 + i * 300
        tt = t_(0.25)
        s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18)
        out[p:p + len(s)] += s[:len(out) - p]
    return norm(out, 0.4)

def sfx_zip():
    d = 0.3
    return norm(sweep(300, 2400, d) * env_adsr(int(SR * d), 0.01, 0.25, 0, 0.04), 0.6)

def sfx_fall():
    d = 0.9
    return norm(sweep(1400, 200, d) * env_adsr(int(SR * d), 0.01, 0.85, 0, 0.05), 0.5)

def sfx_gulp():
    d = 0.25
    t = t_(d)
    return norm(sweep(200, 700, d, 'lin') * np.sin(np.pi * t / d), 0.6)

def sfx_tada():
    out = np.zeros(int(SR * 1.2))
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
        n = pluck(f, 1.0 - i * 0.1, 0.996)
        p = int(SR * i * 0.08)
        out[p:p + len(n)] += n[:len(out) - p]
    return norm(out, 0.7)

def sfx_logo():
    """Firma sonora Ariza: cuatro notas pulsadas (Sol-Do-Mi-Sol↑) + golpe de metal."""
    out = np.zeros(int(SR * 1.4))
    for i, (f, tt) in enumerate([(392, 0), (523.25, 0.11), (659.25, 0.22), (783.99, 0.36)]):
        n = pluck(f, 1.0, 0.997) * (1.2 if i == 3 else 1)
        p = int(SR * tt)
        out[p:p + len(n)] += n[:len(out) - p]
    t = t_(1.0)
    metal = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1568, 4), (2350, 6), (3137, 8)]) * 0.25
    p = int(SR * 0.36)
    out[p:p + len(metal)] += metal[:len(out) - p]
    return norm(out, 0.75)

def sfx_gasp():
    d = 0.35
    t = t_(d)
    x = hp(lp(noise(d), 3500), 500) * np.sin(np.pi * t / d) ** 0.5
    return norm(x, 0.4)

def sfx_drum():
    d = 0.4
    t = t_(d)
    return norm(np.sin(2 * np.pi * np.cumsum(55 + 120 * np.exp(-t * 30)) / SR) * np.exp(-t * 9), 0.9)

def sfx_heartbeat():
    out = np.zeros(int(SR * 0.9))
    for p in [0, 0.22]:
        d = sfx_drum() * (1 if p == 0 else 0.7)
        i = int(SR * p)
        out[i:i + len(d)] += d[:len(out) - i]
    return norm(lp(out, 300), 0.9)

def sfx_impact():
    return norm(sfx_hit()[: int(SR * 0.8)] * 0.7 + np.pad(sfx_crash(), (0, 0))[: int(SR * 0.8)] * 0.3, 0.95)

def sfx_tape():
    """Cinta americana desenrollándose."""
    d = 0.7
    t = t_(d)
    x = noise(d) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (35 + 25 * t) * t)))
    return norm(hp(lp(x, 4000), 700) * env_adsr(len(t), 0.02, 0.1, 0.9, 0.1), 0.55)

def sfx_drill():
    d = 1.0
    t = t_(d)
    f = 180 + 40 * np.sin(2 * np.pi * 3 * t)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + lp(noise(d), 3000) * 0.3
    return norm(lp(x, 2500) * env_adsr(len(t), 0.05, 0.1, 1, 0.1), 0.55)

def sfx_bell_alarm():
    out = np.zeros(int(SR * 1.0))
    for i in range(8):
        p = int(SR * i * 0.12)
        tt = t_(0.11)
        s = (np.sin(2 * np.pi * 1800 * tt) + 0.5 * np.sin(2 * np.pi * 2400 * tt)) * np.exp(-tt * 15)
        out[p:p + len(s)] += s[:len(out) - p]
    return norm(out, 0.45)

def sfx_cricket():
    out = np.zeros(int(SR * 1.5))
    for i in range(3):
        p = int(SR * i * 0.5)
        tt = t_(0.15)
        s = np.sin(2 * np.pi * 4500 * tt) * (np.sin(2 * np.pi * 60 * tt) > 0) * 0.4
        out[p:p + len(s)] += s[:len(out) - p]
    return norm(out, 0.25)


def sfx_knock():
    """Nudillo contra perfil de aluminio: golpe seco con resonancia metálica corta."""
    d = 0.16
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in [(820, 1.0, 45), (1390, 0.6, 60), (2270, 0.35, 80), (3650, 0.2, 110)])
    click = noise(0.012) * np.exp(-np.arange(int(SR * 0.012)) / (SR * 0.002))
    x[:len(click)] += click * 0.8
    return norm(x, 0.8)


def sfx_knock3():
    out = np.zeros(int(SR * 0.62))
    for i, (t0, g) in enumerate([(0, 1.0), (0.19, 0.85), (0.38, 0.95)]):
        k = sfx_knock() * g
        p = int(t0 * SR)
        out[p:p + len(k)] += k
    return norm(out, 0.85)


def sfx_squeak(d=0.55):
    """Hoja corredera vieja rozando: chirrido con vibrato y aspereza."""
    t = t_(d)
    f = 1500 + 700 * (t / d) + 120 * np.sin(2 * np.pi * 23 * t)
    ph = np.cumsum(f) / SR
    x = np.sin(2 * np.pi * ph) + 0.45 * np.sin(4 * np.pi * ph) + 0.2 * np.sin(6 * np.pi * ph)
    am = (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 37 * t))) * env_adsr(len(t), 0.03, 0.1, 0.8, 0.12)
    rough = lp(noise(d), 4000) * 0.25
    return norm((x * am + rough * am) * 0.6, 0.7)


def sfx_gull():
    """Gaviotas lejanas (síntesis): llamadas descendentes."""
    out = np.zeros(int(SR * 1.6))
    for t0, f0 in [(0.0, 2100), (0.32, 2300), (0.62, 1950), (1.05, 2200)]:
        d = 0.24
        t = t_(d)
        f = f0 * (1 - 0.35 * (t / d) ** 0.6)
        ph = np.cumsum(f) / SR
        x = (np.sin(2 * np.pi * ph) + 0.5 * np.sin(4 * np.pi * ph) + 0.3 * np.sin(6 * np.pi * ph)) * env_adsr(len(t), 0.02, 0.05, 0.7, 0.1)
        p = int(t0 * SR)
        out[p:p + len(x)] += x
    return norm(lp(out, 5000), 0.5)


def sfx_click():
    x = noise(0.02) * np.exp(-np.arange(int(SR * 0.02)) / (SR * 0.003))
    return norm(hp(x, 1500), 0.6)


def sfx_type():
    """Tecleo de móvil."""
    out = np.zeros(int(SR * 1.2))
    for i in range(9):
        c = sfx_click() * (0.6 + 0.4 * rng.random())
        p = int((i * 0.12 + rng.random() * 0.04) * SR)
        out[p:p + len(c)] += c
    return out * 0.7


# ── Ambientes (estéreo, en bucle bajo los diálogos) ───────────────────────────
def amb_waves(d):
    """Olas suaves: ruido filtrado con oleaje lento, estéreo decorrelado."""
    t = t_(d)
    chans = []
    for ph in (0.0, 1.7):
        swell = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 6.5 + ph)) ** 2
        cut = 500 + 1400 * swell
        x = lp(rng.uniform(-1, 1, len(t)), cut) * swell
        chans.append(x)
    st = np.stack(chans, 1)
    return st / (np.max(np.abs(st)) + 1e-9) * 0.6


def amb_room(d):
    t = t_(d)
    st = np.stack([lp(rng.uniform(-1, 1, len(t)), 300), lp(rng.uniform(-1, 1, len(t)), 300)], 1)
    return st / (np.max(np.abs(st)) + 1e-9) * 0.3


def amb_night(d):
    base = amb_room(d) * 0.6
    cr = np.zeros(len(base))
    k = 0.0
    while k < d - 0.6:
        c = sfx_cricket()
        p = int(k * SR)
        e = min(len(cr), p + len(c))
        cr[p:e] += c[: e - p] * 0.35
        k += 0.9 + rng.random() * 0.8
    base[:, 0] += cr
    base[:, 1] += np.roll(cr, int(SR * 0.013))
    return base


AMB = {'waves': amb_waves, 'room': amb_room, 'night': amb_night}


def room_reverb(x, wet=0.12, size=0.32):
    """Reverb de habitación pequeña (IR sintética) para que las voces 'estén' en el set."""
    from scipy.signal import fftconvolve
    n = int(SR * size)
    ir = rng.uniform(-1, 1, n) * np.exp(-np.arange(n) / (SR * size / 5))
    ir = lp(ir, 3500)
    ir[:int(SR * 0.008)] = 0
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    y = fftconvolve(x, ir)[: len(x)]
    return x + y * wet * 3


# ── Efectos "meme" (síntesis propia, sin muestras de terceros) ──────────────
def sfx_boom():
    """Golpe grave con caída de tono y cola larga (estilo 'boom' de reacción)."""
    d = 1.6
    t = t_(d)
    f = 38 + 110 * np.exp(-t * 9)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x = np.tanh(x * 3.5) * np.exp(-t * 2.2)
    click = lp(noise(0.03), 2500) * np.exp(-np.arange(int(SR * 0.03)) / (SR * 0.006))
    x[:len(click)] += click * 0.6
    return norm(x, 0.95)


def sfx_cash():
    """Caja registradora: dos campanitas + cajón."""
    out = np.zeros(int(SR * 0.9))
    for t0, f in [(0.0, 2637), (0.09, 3520)]:
        tt = t_(0.7)
        b = sum(a * np.sin(2 * np.pi * f * m * tt) for m, a in [(1, 1), (2.76, 0.4), (5.4, 0.2)]) * np.exp(-tt * 6)
        p = int(t0 * SR)
        out[p:p + len(b)] += b[:len(out) - p]
    dr = lp(noise(0.25), 1800) * np.exp(-t_(0.25) * 14)
    p = int(0.2 * SR)
    out[p:p + len(dr)] += dr * 0.9
    return norm(out, 0.8)


def sfx_sadtrombone():
    """Trombón triste: cuatro notas descendentes con 'wah' y vibrato final."""
    notes = [(0.0, 0.32, 293.7), (0.34, 0.32, 277.2), (0.68, 0.32, 261.6), (1.02, 1.0, 246.9)]
    out = np.zeros(int(SR * 2.1))
    for t0, d, f in notes:
        t = t_(d)
        vib = 1 + (0.025 * np.sin(2 * np.pi * 6 * t) * (t > 0.2) if d > 0.5 else np.zeros_like(t))
        ph = np.cumsum(f * vib) / SR
        saw = 2 * (ph % 1) - 1
        wah = 500 + 1600 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
        x = lp(saw, wah) * env_adsr(len(t), 0.03, 0.1, 0.85, 0.08)
        p = int(t0 * SR)
        out[p:p + len(x)] += x
    return norm(out, 0.8)


def sfx_horn():
    """Bocina de estadio: acorde de dientes de sierra en tres ráfagas."""
    out = np.zeros(int(SR * 1.3))
    for t0, d in [(0, 0.16), (0.2, 0.16), (0.4, 0.8)]:
        t = t_(d)
        x = sum(2 * ((f * t) % 1) - 1 for f in (466.2, 554.4, 698.5, 233.1))
        x = np.tanh(lp(x, 3500) * 1.5) * env_adsr(len(t), 0.01, 0.05, 0.9, 0.05)
        p = int(t0 * SR)
        out[p:p + len(x)] += x
    return norm(out, 0.75)


def sfx_glitch():
    """Corte digital: tartamudeo de ruido + bitcrush."""
    out = np.zeros(int(SR * 0.35))
    for i in range(7):
        seg = np.round(noise(0.025) * 4) / 4 * (1 if i % 2 == 0 else 0.4)
        p = int(i * 0.045 * SR)
        out[p:p + len(seg)] += seg
    return norm(hp(out, 400), 0.6)


def sfx_bass_drop():
    """Caída de sub para el remate."""
    d = 1.0
    t = t_(d)
    f = 90 * np.exp(-t * 2.5) + 30
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_adsr(len(t), 0.005, 0.3, 0.6, 0.4)
    return norm(np.tanh(x * 2), 0.9)


def sfx_ding2():
    tt = t_(0.8)
    x = sum(a * np.sin(2 * np.pi * 1318.5 * m * tt) for m, a in [(1, 1), (2, 0.3), (3, 0.12)]) * np.exp(-tt * 5)
    return norm(x, 0.7)


def pluck(f, d=1.0, decay=0.996):
    """Karplus-Strong: cuerda pulsada sintética."""
    n = int(SR * d)
    N = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, N)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % N]
        buf[i % N] = decay * 0.5 * (buf[i % N] + buf[(i + 1) % N])
    return out


SFX = {k[4:]: v for k, v in globals().items() if k.startswith('sfx_') and callable(v)}


# ── Música procedural (bucles originales) ───────────────────────────────────
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

def music_bouncy(d, bpm=118):
    """Tema Ariza: ukelele sintético + bajo + percusión de cajón. Do mayor."""
    beat = 60 / bpm
    out = np.zeros(int(SR * (d + 2)))
    prog = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]]  # C Am F G
    bass = [36, 33, 41, 43]
    nb = int(d / beat) + 1
    kick = sfx_drum() * 0.5
    snare = hp(noise(0.12), 1500) * np.exp(-t_(0.12) * 30) * 0.25
    for b in range(nb):
        bar = (b // 4) % 4
        p = int(SR * b * beat)
        if b % 2 == 0:
            k = kick
        else:
            k = snare
        out[p:p + len(k)] += k[:len(out) - p]
        # rasgueo en corcheas con patrón
        for s, acc in [(0, 1), (0.5, 0.6)]:
            if (b + s) % 1 == 0.5 and b % 4 == 3:
                continue
            pp = int(SR * (b + s) * beat)
            for j, m in enumerate(prog[bar]):
                n = pluck(NOTE(m + 12), 0.5, 0.993) * 0.18 * acc
                q = pp + int(SR * 0.012 * j)
                out[q:q + len(n)] += n[:max(0, len(out) - q)]
        if b % 2 == 0:
            n = pluck(NOTE(bass[bar]), beat * 1.9, 0.998) * 0.5
            out[p:p + len(n)] += n[:len(out) - p]
    # melodía silbada simple (seno con vibrato) cada 2 compases
    mel = [72, 74, 76, 79, 76, 74, 72, None, 69, 72, 74, 72, 71, 67, None, None]
    for b in range(nb):
        m = mel[b % 16]
        if m is None or (b // 16) % 2 == 1:
            continue
        p = int(SR * b * beat)
        tt = t_(beat * 0.9)
        f = NOTE(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * tt))
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_adsr(len(tt), 0.03, 0.2, 0.6, 0.1) * 0.12
        out[p:p + len(s)] += s[:len(out) - p]
    return out[: int(SR * d)]


def music_sneaky(d, bpm=100):
    """Pizzicato de 'plan maestro' en Re menor (para el cuñado)."""
    beat = 60 / bpm
    out = np.zeros(int(SR * (d + 2)))
    line = [50, None, 53, None, 57, None, 56, 57, 50, None, 53, None, 55, 53, 52, None]
    nb = int(d / (beat / 2)) + 1
    for i in range(nb):
        m = line[i % 16]
        p = int(SR * i * beat / 2)
        if m is not None:
            n = pluck(NOTE(m), 0.35, 0.985) * 0.6
            out[p:p + len(n)] += n[:len(out) - p]
            n2 = pluck(NOTE(m + 12), 0.25, 0.98) * 0.2
            out[p:p + len(n2)] += n2[:len(out) - p]
        if i % 4 == 0:
            k = sfx_drum() * 0.35
            out[p:p + len(k)] += k[:len(out) - p]
        if i % 2 == 1:
            tk = sfx_tick() * 0.25
            out[p:p + len(tk)] += tk[:len(out) - p]
    return out[: int(SR * d)]


def music_epic(d, bpm=80):
    """Tráiler: dron grave, ostinato de cuerdas y timbales. Totalmente sintético."""
    beat = 60 / bpm
    t = t_(d + 2)
    out = np.zeros(len(t))
    drone = sum(np.sin(2 * np.pi * f * t) for f in [36.7, 55.0, 73.4]) * 0.15
    out += lp(drone, 400) * np.minimum(1, t / 2)
    ost = [62, 62, 65, 62, 69, 62, 65, 64]
    nb = int(d / (beat / 2)) + 1
    for i in range(nb):
        p = int(SR * i * beat / 2)
        m = ost[i % 8]
        tt = t_(beat / 2 * 0.95)
        saw = sum((2 * ((NOTE(m + k) * tt * mul) % 1) - 1) for k, mul in [(0, 1), (12, 1.003)])
        s = lp(saw, 1800) * env_adsr(len(tt), 0.01, 0.15, 0.3, 0.05) * 0.08 * min(1, i / 16 + 0.3)
        out[p:p + len(s)] += s[:len(out) - p]
        if i % 4 == 0:
            k = sfx_drum() * 0.6
            out[p:p + len(k)] += k[:len(out) - p]
    return out[: int(SR * d)]


def music_tension(d):
    t = t_(d + 1)
    x = lp(sum(np.sin(2 * np.pi * f * t) for f in [55, 58.3, 82.4]) * 0.2, 300)
    beat = 0.5
    for i in range(int(d / beat)):
        p = int(SR * i * beat)
        k = sfx_tick() * 0.4
        x[p:p + len(k)] += k[:len(x) - p]
    return x[: int(SR * d)]


def music_lounge(d, bpm=92):
    """Bossa ligera para precios / curiosidades."""
    beat = 60 / bpm
    out = np.zeros(int(SR * (d + 2)))
    prog = [[62, 65, 69, 72], [67, 71, 74, 77], [60, 64, 67, 71], [57, 61, 64, 67]]
    nb = int(d / (beat / 2)) + 1
    pat = [1, 0, 0, 1, 0, 0, 1, 0]
    for i in range(nb):
        bar = (i // 8) % 4
        p = int(SR * i * beat / 2)
        if pat[i % 8]:
            for j, m in enumerate(prog[bar]):
                n = pluck(NOTE(m), 0.6, 0.994) * 0.12
                out[p:p + len(n)] += n[:len(out) - p]
        if i % 8 == 0:
            n = pluck(NOTE(prog[bar][0] - 24), beat * 3, 0.998) * 0.45
            out[p:p + len(n)] += n[:len(out) - p]
        if i % 2 == 0:
            sh = hp(noise(0.05), 5000) * np.exp(-t_(0.05) * 60) * 0.08
            out[p:p + len(sh)] += sh[:len(out) - p]
    return out[: int(SR * d)]


MUSIC = {'bouncy': music_bouncy, 'sneaky': music_sneaky, 'epic': music_epic, 'tension': music_tension, 'lounge': music_lounge}


def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if sr != SR:
        idx = np.arange(0, len(x), sr / SR)
        x = np.interp(idx, np.arange(len(x)), x)
    return x


def place(buf, x, t, gain_db=0.0):
    p = int(round(t * SR))
    if p >= len(buf) or p + len(x) <= 0:
        return
    if p < 0:
        x = x[-p:]
        p = 0
    g = 10 ** (gain_db / 20)
    end = min(len(buf), p + len(x))
    buf[p:end] += x[: end - p] * g


def main():
    tl = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    dur = tl['duration']
    n = int(SR * dur)
    voice = np.zeros(n)
    fx = np.zeros(n)
    mus = np.zeros(n)
    for ln in tl['lines']:
        if ln.get('file'):
            place(voice, read_wav(ln['file']), ln['t'], ln.get('gain', 0))
    for e in tl['events']:
        if e['type'] == 'sfx':
            fn = SFX.get(e['name'])
            if not fn:
                print('  ! sfx desconocido', e['name'])
                continue
            x = fn(e['len']) if 'len' in e and e['name'] in ('whoosh', 'motor', 'rattle', 'wind', 'riser', 'squeak') else fn()
            if e.get('pitch'):
                r = 2 ** (e['pitch'] / 12)
                x = np.interp(np.arange(0, len(x), r), np.arange(len(x)), x)
            place(fx, x, e['t'], e.get('gain', -6))
        if e['type'] == 'music':
            d = min(e.get('dur', dur - e['t']), dur - e['t'])
            m = MUSIC[e['track']](d + 0.01)
            fade = int(SR * e.get('fadeOut', 0.4))
            if fade and len(m) > fade:
                m[-fade:] *= np.linspace(1, 0, fade)
            fi = int(SR * e.get('fadeIn', 0.02))
            if fi:
                m[:fi] *= np.linspace(0, 1, fi)
            m = m / (np.max(np.abs(m)) + 1e-9) * 0.8
            place(mus, m, e['t'], e.get('gain', -16))
    # ducking: la música baja cuando alguien habla
    hop = SR // 100
    ve = np.array([np.max(np.abs(voice[i:i + hop])) if i < n else 0 for i in range(0, n, hop)])
    duck = np.repeat(np.where(ve > 0.02, 0.45, 1.0), hop)[:n]
    k = int(SR * 0.12)
    duck = np.convolve(duck, np.ones(k) / k, mode='same')
    if tl.get('meta', {}).get('reverb', True):
        voice = room_reverb(voice, wet=tl.get('meta', {}).get('reverbWet', 0.1))
    mono = voice * 1.0 + fx * 0.9 + mus * duck
    amb = np.zeros((n, 2))
    for e in tl['events']:
        if e['type'] == 'amb' and e.get('name') in AMB:
            d = min(e.get('dur', dur - e['t']), dur - e['t'])
            a = AMB[e['name']](d + 0.01)
            f = int(SR * min(0.4, d / 3))
            a[:f] *= np.linspace(0, 1, f)[:, None]
            a[-f:] *= np.linspace(1, 0, f)[:, None]
            p = int(e['t'] * SR)
            end = min(n, p + len(a))
            amb[p:end] += a[: end - p] * 10 ** (e.get('gain', -24) / 20)
    # el ambiente también se aparta un poco cuando hay voz
    mix = np.stack([mono, mono], 1) + amb * duck[:, None]
    peak = np.max(np.abs(mix)) + 1e-9
    if peak > 0.98:
        mix = mix / peak * 0.98
    tmp = out + '.pre.wav'
    with wave.open(tmp, 'w') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    # normalización EBU R128 en dos pasadas (−14 LUFS, pico −1.5 dBTP: estándar de plataformas sociales)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    js = r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1]
    m = json.loads(js)
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', af, '-ar', '48000', '-ac', '2', out + '.ln.wav'], check=True)
    # si el modo lineal no alcanza el objetivo (limitado por picos), compensamos con limitador
    r2 = subprocess.run(['ffmpeg', '-hide_banner', '-i', out + '.ln.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    m2 = json.loads(r2.stderr[r2.stderr.rfind('{'):r2.stderr.rfind('}') + 1])
    gain = -14.0 - float(m2['input_i'])
    post = f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=2:release=60:level=false' if abs(gain) > 0.3 else 'anull'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', out + '.ln.wav', '-af', post, '-ar', '48000', '-ac', '2', out], check=True)
    os.remove(out + '.ln.wav')
    os.remove(tmp)
    print(f"  audio: entrada {m['input_i']} LUFS → −14 LUFS · {out}")


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--demo':
        # exporta todos los efectos para escucharlos
        os.makedirs(sys.argv[2], exist_ok=True)
        for k, fn in SFX.items():
            x = fn()
            with wave.open(os.path.join(sys.argv[2], k + '.wav'), 'w') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
        print('ok', len(SFX))
    else:
        main()
