#!/usr/bin/env python3
"""Sonidos de Alma: genera los 9 WAV de la familia B · Cristal (más aire, más corta).

Hub specs/2026-12-18-sonidos-de-alma (Juan volvió a elegir en su banco el 30-dic-2026: B · Cristal; antes, C · Madera tibia).
La receta es la del banco, nota por nota (campana, goma, gota y golpe de Web Audio), pasada a Python.
Todo se sintetiza aquí (spec R-04): nada sale de un video ni de ElevenLabs.
Decisión 158 (docs/decisiones/158-sonidos-de-alma.md).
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
DOS_PI = 2 * math.pi
AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = os.path.join(AQUI, "..", "assets", "alma", "sonidos")
BARRA_MAX = 0.30   # spec R-02: los sonidos de barra duran menos de 0,3 s

MI5, SI5, MI6 = 659.26, 987.77, 1318.5
SI6, LA7, DO8 = 1975.5, 3520.0, 4186.0
R = 7   # la razón de la campana: el parcial 7 es el que la hace de cristal


def curva(v0, v1, dur, t):
    """exponentialRampToValueAtTime de Web Audio: de v0 a v1 en dur, y ahí se queda."""
    return v1 if t >= dur else v0 * (v1 / v0) ** (t / dur)


def sobre(t, a, g, dec):
    """El volumen de un golpe: sube derecho a g en a y cae hasta 0.0001 en dec."""
    if t < a:
        return 0.0001 + (g - 0.0001) * t / a
    return curva(g, 0.0001, dec, t - a)


def sumar(buf, t0, dur, muestra):
    n0 = int(round(t0 * SR))
    falta = n0 + int(round(dur * SR)) - len(buf)
    if falta > 0:
        buf.extend([0.0] * falta)
    for i in range(int(round(dur * SR))):
        buf[n0 + i] += muestra(i / SR)


def campana(buf, t0, f, i, dec, g, vaiven=None, a=0.004):
    """Campana FM: el brillo (i) se apaga antes que el volumen. vaiven: (de Hz, a Hz, en cuánto, qué tan hondo)."""
    fase = {"p": 0.0, "m": 0.0, "v": 0.0}
    hondo = f * i if f * R < SR / 2 else 0.0   # por encima de lo que cabe a 48 kHz el navegador calla la moduladora

    def muestra(t):
        s = math.sin(fase["p"]) * sobre(t, a, g, dec)
        if vaiven:
            s *= 1 - vaiven[3] + vaiven[3] * math.sin(fase["v"])
            fase["v"] += DOS_PI * curva(vaiven[0], vaiven[1], vaiven[2], t) / SR
        m = math.sin(fase["m"]) * curva(hondo, max(0.5, hondo * 0.03), dec * 0.45, t) if hondo else 0.0
        fase["p"] += DOS_PI * (f + m) / SR
        fase["m"] += DOS_PI * f * R / SR
        return s
    sumar(buf, t0, a + dec, muestra)


def gota(buf, f0, f1, dur, dec, g):
    """La gota: un seno que sube (o baja) de golpe."""
    fase = [0.0]

    def muestra(t):
        s = math.sin(fase[0]) * sobre(t, 0.003, g, dec)
        fase[0] += DOS_PI * curva(f0, f1, dur, t) / SR
        return s
    sumar(buf, 0.0, 0.003 + dec, muestra)


def filtro(tipo, fc, q):
    """El biquad de Web Audio: paso bajo (q en dB) o paso banda."""
    w = DOS_PI * fc / SR
    c, s = math.cos(w), math.sin(w)
    if tipo == "bajo":
        al = s / (2 * 10 ** (q / 20))
        b = ((1 - c) / 2, 1 - c, (1 - c) / 2)
    else:
        al = s / (2 * q)
        b = (al, 0.0, -al)
    a0, a1, a2 = 1 + al, -2 * c, 1 - al
    z = [0.0, 0.0, 0.0, 0.0]

    def pasa(x):
        y = (b[0] * x + b[1] * z[0] + b[2] * z[1] - a1 * z[2] - a2 * z[3]) / a0
        z[1], z[0], z[3], z[2] = z[0], x, z[2], y
        return y
    return pasa


def goma(buf, f, f1, temb, hz, dec, g, estira=0.09):
    """La goma: un tono redondo que se estira de f a f1 y tiembla como un resorte que se asienta."""
    fase, bajo = [0.0], filtro("bajo", f1 * 3, 0.7)

    def muestra(t):
        s = bajo(2 / math.pi * math.asin(math.sin(fase[0]))) * sobre(t, 0.006, g, dec)
        tiembla = curva(f1 * temb, 0.01, dec * 0.8, t) * math.sin(DOS_PI * hz * t)
        fase[0] += DOS_PI * (curva(f, f1, estira, t) + tiembla) / SR
        return s
    sumar(buf, 0.0, 0.006 + dec, muestra)


def golpe(buf, fc, dec, g, rnd, q=1.4):
    """El golpecito: un poco de ruido filtrado, cortísimo."""
    banda = filtro("banda", fc, q)
    sumar(buf, 0.0, 0.001 + dec, lambda t: banda(rnd.uniform(-1, 1)) * sobre(t, 0.001, g, dec))


def terminar(buf, pico_db):
    """Los últimos 5 ms hasta cero (sin clic) y su pico."""
    x, n, fo = list(buf), len(buf), int(0.005 * SR)
    for i in range(min(fo, n)):
        x[n - 1 - i] *= i / fo
    g = 10 ** (pico_db / 20) / (max(abs(v) for v in x) or 1.0)
    return [v * g for v in x]


def generar():
    rnd = random.Random(7)
    s = {}
    # Inicio: tres notitas de cristal que suben, casi sin vaivén.
    b = []
    campana(b, 0.0, MI5, 0.9, 0.7, 0.12, vaiven=(9, 18, 0.6, 0.12))
    campana(b, 0.075, SI5, 0.8, 0.7, 0.11, vaiven=(10, 19, 0.6, 0.12))
    campana(b, 0.15, MI6, 0.7, 0.9, 0.10, vaiven=(11, 20, 0.8, 0.12))
    s["alma-inicio"] = (terminar(b, -10), -10, False)
    # Fin: dos que bajan, y el vaivén se frena.
    b = []
    campana(b, 0.0, SI5, 0.8, 0.5, 0.10, vaiven=(16, 7, 0.5, 0.12))
    campana(b, 0.11, MI5, 0.7, 0.7, 0.11, vaiven=(14, 5, 0.7, 0.12))
    s["alma-fin"] = (terminar(b, -15), -15, False)
    # Isla (goma): se estira y tiembla como resorte.
    b = []
    goma(b, 262, 349, 0.04, 11, 0.20, 0.13)
    s["alma-isla-abre"] = (terminar(b, -20), -20, True)
    b = []
    goma(b, 330, 233, 0.03, 12, 0.15, 0.10)
    s["alma-isla-cierra"] = (terminar(b, -22), -22, True)
    # Arriba (gota): sube al crecer y baja al encoger.
    b = []
    gota(b, 900, 1500, 0.035, 0.09, 0.06)
    s["alma-arriba-crece"] = (terminar(b, -25), -25, True)
    b = []
    gota(b, 1400, 880, 0.04, 0.08, 0.05)
    s["alma-arriba-encoge"] = (terminar(b, -27), -27, True)
    # Abajo (vidrio): dos toquecitos finos.
    b = []
    campana(b, 0.0, LA7, 0.7, 0.07, 0.035)
    campana(b, 0.045, DO8, 0.6, 0.08, 0.025)
    s["alma-abajo-abre"] = (terminar(b, -26), -26, True)
    b = []
    campana(b, 0.0, DO8, 0.6, 0.06, 0.025)
    campana(b, 0.04, LA7, 0.7, 0.07, 0.03)
    s["alma-abajo-cierra"] = (terminar(b, -26), -26, True)
    # Botón clave (piedra): un golpecito y su campanita.
    b = []
    golpe(b, 2600, 0.01, 0.04, rnd)
    campana(b, 0.008, SI6, 0.6, 0.2, 0.04)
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
