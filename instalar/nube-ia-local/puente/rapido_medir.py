#!/usr/bin/env python3
"""Decisión 193 (docs/decisiones/193-ia-local-mas-rapida.md).
IA local más rápida: mide si «alma-rapido» (Qwen3 4B con Qwen3 0.6B que adelanta) le gana a Qwen3 4B solo.

    rapido_medir.py medir ESTADO GRANDE RAPIDO MEJORA_MINIMA   mide los dos con los mismos textos de prueba y deja el estado
    rapido_medir.py --fallo MOTIVO ESTADO                       deja el estado «sin rápido» con su porqué

El estado (/mnt/ia/estado/modelo-rapido.json) lo lee el puente y se lo dice al Hub en «hola». Con "ollama": "alma-rapido"
el Hub le pide los textos a ese modelo; con "" sigue con Qwen3 4B. Los textos de prueba son fijos e inventados: nada de
huéspedes ni de datos reales. Solo la biblioteca estándar de Python; Ollama solo en 127.0.0.1.
"""
import json
import os
import sys
import time
import urllib.request

OLLAMA_URL = "http://127.0.0.1:11434"
RAPIDO = "alma-rapido"
PRUEBAS = [
    "Escribe un guion corto de 6 líneas para un video de un apartamento con terraza al atardecer.",
    "Explica en 5 pasos cómo preparar un apartamento para el siguiente huésped.",
    "Write an image prompt for a cozy bedroom with morning light, editorial style, 60 words.",
]
PALABRAS = 200


def decidir(base, rapido, mejora_minima):
    """Pura. base y rapido: tokens por segundo de cada prueba. Solo queda en uso si es al menos mejora_minima veces más
    rápido que el grande solo, en la mediana: un modelo chico que no acierta hace más lento al grande, y eso se ve aquí."""
    def mediana(xs):
        xs = sorted(x for x in xs if isinstance(x, (int, float)) and x > 0)
        if not xs:
            return 0.0
        n = len(xs)
        return xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2
    b, r = mediana(base), mediana(rapido)
    if not b or not r or len(base) != len(PRUEBAS) or len(rapido) != len(PRUEBAS):
        return {"activo": False, "base_tps": round(b, 1), "rapido_tps": round(r, 1), "veces": 0, "motivo": "no se pudo medir todo"}
    veces, pide = r / b, mejora_valida(mejora_minima)
    activo = veces >= pide
    return {"activo": activo, "base_tps": round(b, 1), "rapido_tps": round(r, 1), "veces": round(veces, 2),
            "motivo": "" if activo else "no le gana al grande solo (%.2f veces; pide %.2f)" % (veces, pide)}


def mejora_valida(m):
    """La mejora mínima nunca baja de 1,05: «más rápido» tiene que ser más rápido de verdad."""
    try:
        m = float(m)
    except (TypeError, ValueError):
        m = 1.15
    return max(1.05, m)


def tokens_por_s(modelo, texto):
    cuerpo = {"model": modelo, "prompt": texto, "stream": False, "options": {"num_predict": PALABRAS, "temperature": 0, "seed": 1}}
    req = urllib.request.Request(OLLAMA_URL + "/api/generate", json.dumps(cuerpo).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        j = json.load(r)
    n, d = int(j.get("eval_count") or 0), int(j.get("eval_duration") or 0)
    return n / (d / 1e9) if n and d else 0.0


def guardar(ruta, estado):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tmp = ruta + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False)
    os.replace(tmp, ruta)


def medir(ruta, grande, rapido, mejora_minima):
    medidas = {}
    for modelo in (grande, rapido):
        tokens_por_s(modelo, "hola")          # la primera vez carga el modelo: no cuenta
        medidas[modelo] = [tokens_por_s(modelo, t) for t in PRUEBAS]
    d = decidir(medidas[grande], medidas[rapido], mejora_minima)
    estado = {"ollama": RAPIDO if d["activo"] else "", "grande": grande, "chico": "qwen3:0.6b",
              "base_tps": d["base_tps"], "rapido_tps": d["rapido_tps"], "veces": d["veces"], "motivo": d["motivo"],
              "medido": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    guardar(ruta, estado)
    print(json.dumps(estado, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "--fallo":
        guardar(sys.argv[-1], {"ollama": "", "motivo": " ".join(sys.argv[2:-1])[:200],
                               "medido": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
    elif len(sys.argv) == 6 and sys.argv[1] == "medir":
        medir(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        sys.exit(__doc__)
