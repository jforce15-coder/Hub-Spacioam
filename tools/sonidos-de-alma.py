#!/usr/bin/env python3
"""Sonidos de Alma: genera los 9 WAV de la familia C · Madera tibia (más grave).

Hub specs/2026-12-18-sonidos-de-alma (Juan, 18-dic-2026; familia C · Madera tibia, elegida en su banco).
Todo se sintetiza aquí (spec R-04): nada sale de un video ni de ElevenLabs.
Decisión 154 (docs/decisiones/154-sonidos-de-alma.md).
Solo biblioteca estándar y semilla fija: el mismo resultado siempre.

Uso:
  python3 tools/sonidos-de-alma.py                 # escribe en assets/alma/sonidos/
  python3 tools/sonidos-de-alma.py --app ../alma-app   # además en <app>/Alma/Recursos/Sonidos/
  python3 tools/sonidos-de-alma.py --revisar       # duración y pico de cada uno; falla si algo se pasa
"""
import math
import os
import random
import struct
import sys
import wave

SR = 48000
AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = os.path.join(AQUI, "..", "assets", "alma", "sonidos")
BARRA_MAX = 0.30
GOLPE_MAZO = 10 ** (-20 / 20) * 3  # el ruido del mazo, unos −20 dB bajo el parcial 1 (el ruido filtrado sale ~3 veces más bajo)  # spec R-02: los sonidos de barra duran menos de 0,3 s

G3, D4, E4, A4 = 196.0, 293.66, 329.63, 440.0


def ceros(dur):
    return [0.0] * int(round(dur * SR))


def paso_bajo(x, fc):
    a = math.exp(-2 * math.pi * fc / SR)
    y, s = [], 0.0
    for v in x:
        s = (1 - a) * v + a * s
        y.append(s)
    return y


def nota(buf, t0, frec, dur, razones=(1, 3.93, 9.24), amps=(1, 0.30, 0.08),
         taus=(0.42, 0.11, 0.045), escala_tau=None, mazo=True, desliza=None,
         vaiven=None, rnd=None):
    """Un golpe de madera tibia sumado a buf desde t0.

    frec: número o función t -> Hz (para la goma y la gota).
    desliza: cents de entrada (−80 → 0 en 60 ms), la idea del video.
    vaiven: (hz_inicio, hz_fin): vibrato ±4 cents + trémolo 12 % que se acelera o se frena solo.
    """
    k = escala_tau if escala_tau is not None else 1.0
    n0 = int(round(t0 * SR))
    n = int(round(dur * SR))
    fases = [0.0] * len(razones)
    fase_v = 0.0
    for i in range(n):
        if n0 + i >= len(buf):
            break
        t = i / SR
        f = frec(t) if callable(frec) else frec
        cents = 0.0
        trem = 1.0
        if desliza and t < 0.06:
            cents += desliza * (1 - t / 0.06)
        if vaiven:
            vh = vaiven[0] + (vaiven[1] - vaiven[0]) * min(1.0, t / dur)
            fase_v += 2 * math.pi * vh / SR
            cents += 4 * math.sin(fase_v)
            trem = 1 - 0.12 * (0.5 + 0.5 * math.sin(fase_v))
        f *= 2 ** (cents / 1200)
        s = 0.0
        for j, r in enumerate(razones):
            fases[j] += 2 * math.pi * f * r / SR
            s += amps[j] * math.exp(-t / (taus[j] * k)) * math.sin(fases[j])
        buf[n0 + i] += s * trem
    if mazo and rnd is not None:
        m = int(0.004 * SR)
        ruido = paso_bajo([rnd.uniform(-1, 1) for _ in range(m)], 2200)
        g = GOLPE_MAZO
        for i in range(m):
            if n0 + i < len(buf):
                buf[n0 + i] += ruido[i] * g * (1 - i / m)


def terminar(buf, pico_db):
    x = paso_bajo(buf, 3200)  # lo «tibio»
    x = [math.tanh(1.3 * v) / math.tanh(1.3) for v in x]
    n = len(x)
    fi, fo = int(0.003 * SR), int(0.015 * SR)
    for i in range(min(fi, n)):
        x[i] *= i / fi
    for i in range(min(fo, n)):
        x[n - 1 - i] *= i / fo
    m = max(abs(v) for v in x) or 1.0
    g = 10 ** (pico_db / 20) / m
    return [v * g for v in x]


def exp_curva(f0, f1, dur):
    return lambda t: f0 * (f1 / f0) ** min(1.0, t / dur)


def tembleque(base, hz=9.0, cents=15.0, apaga=0.15):
    def f(t):
        amp = cents * math.exp(-t / (apaga / 3))
        return base(t) * 2 ** (amp * math.sin(2 * math.pi * hz * t) / 1200)
    return f


def generar():
    rnd = random.Random(7)
    s = {}
    # Inicio: G3 y D4 (sube), vaivén que se acelera.
    b = ceros(0.90)
    nota(b, 0.0, G3, 0.90, desliza=-80, vaiven=(3, 7), rnd=rnd)
    nota(b, 0.11, D4, 0.79, desliza=-80, vaiven=(3, 7), rnd=rnd)
    s["alma-inicio"] = (terminar(b, -10), -10, False)
    # Fin: D4 y luego G3 (baja), vaivén que se frena.
    b = ceros(0.75)
    nota(b, 0.0, D4, 0.75, escala_tau=0.75 / 0.9, desliza=-80, vaiven=(7, 2.5), rnd=rnd)
    nota(b, 0.11, G3, 0.64, escala_tau=0.75 / 0.9, desliza=-80, vaiven=(7, 2.5), rnd=rnd)
    s["alma-fin"] = (terminar(b, -15), -15, False)
    # Isla (goma): se estira y tiembla como resorte; solo parciales 1 y 2 (redondo).
    redondo = dict(razones=(1, 3.93), amps=(1, 0.22), taus=(0.42, 0.11))
    b = ceros(0.28)
    nota(b, 0.0, tembleque(exp_curva(175, 235, 0.12)), 0.28, escala_tau=0.28 / 0.9, rnd=rnd, **redondo)
    s["alma-isla-abre"] = (terminar(b, -20), -20, True)
    b = ceros(0.22)
    nota(b, 0.0, tembleque(exp_curva(235, 165, 0.10)), 0.22, escala_tau=0.22 / 0.9, rnd=rnd, **redondo)
    s["alma-isla-cierra"] = (terminar(b, -22), -22, True)
    # Arriba (gota): barrido rápido y nota de madera.
    b = ceros(0.18)
    nota(b, 0.0, exp_curva(300, 520, 0.035), 0.18, escala_tau=0.18 / 0.9, rnd=rnd)
    s["alma-arriba-crece"] = (terminar(b, -25), -25, True)
    b = ceros(0.16)
    nota(b, 0.0, exp_curva(520, 290, 0.035), 0.16, escala_tau=0.16 / 0.9, rnd=rnd)
    s["alma-arriba-encoge"] = (terminar(b, -27), -27, True)
    # Abajo (vidrio cálido): dos golpecitos.
    vidrio = dict(razones=(1, 2.76, 5.40), amps=(1, 0.30, 0.08), taus=(0.07, 0.04, 0.02))
    b = ceros(0.22)
    nota(b, 0.0, E4, 0.22, rnd=rnd, **vidrio)
    nota(b, 0.06, A4, 0.16, rnd=rnd, **vidrio)
    s["alma-abajo-abre"] = (terminar(b, -26), -26, True)
    b = ceros(0.22)
    nota(b, 0.0, A4, 0.22, rnd=rnd, **vidrio)
    nota(b, 0.06, E4, 0.16, rnd=rnd, **vidrio)
    s["alma-abajo-cierra"] = (terminar(b, -26), -26, True)
    # Botón clave (piedra): golpe grave y campanita.
    b = ceros(0.28)
    nota(b, 0.0, 110, 0.28, razones=(1,), amps=(1,), taus=(0.05,), rnd=rnd)
    nota(b, 0.03, 660, 0.25, razones=(1, 2.4), amps=(0.5, 0.15), taus=(0.14, 0.07), mazo=False)
    s["alma-clave"] = (terminar(b, -25), -25, True)
    return s


def escribir(ruta, muestras):
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(round(v * 32767))))) for v in muestras))


def main(args):
    sonidos = generar()
    if "--revisar" in args:
        mal = []
        for nombre, (x, pico, barra) in sonidos.items():
            dur = len(x) / SR
            p = 20 * math.log10(max(abs(v) for v in x))
            print(f"{nombre:20s} {dur:5.2f} s  pico {p:6.1f} dBFS  {'barra' if barra else 'llamada'}")
            if barra and dur >= BARRA_MAX:
                mal.append(f"{nombre} dura {dur:.2f} s: un sonido de barra dura menos de {BARRA_MAX} s; acórtalo aquí")
            if p > pico + 0.5:
                mal.append(f"{nombre} pica en {p:.1f} dBFS (máximo {pico}): baja su pico aquí")
        if mal:
            print("\n".join(mal))
            sys.exit(1)
        print(f"OK: {len(sonidos)} sonidos")
        return
    destinos = [DESTINO]
    if "--solo" in args:   # --solo <carpeta>: escribe solo ahí (lo usa .github/sonidos-alma.js para comparar)
        destinos = [args[args.index("--solo") + 1]]
    if "--app" in args:
        if args.index("--app") + 1 >= len(args):
            sys.exit("--app necesita la carpeta de alma-app (p. ej. --app ../alma-app)")
        destinos.append(os.path.join(args[args.index("--app") + 1], "Alma", "Recursos", "Sonidos"))
    for d in destinos:
        os.makedirs(d, exist_ok=True)
        for nombre, (x, _, _) in sonidos.items():
            escribir(os.path.join(d, nombre + ".wav"), x)
        print(f"{len(sonidos)} sonidos en {os.path.normpath(d)}")


if __name__ == "__main__":
    main(sys.argv[1:])
