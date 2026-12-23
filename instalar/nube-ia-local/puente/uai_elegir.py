#!/usr/bin/env python3
# Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
"""Elige e instala el modelo creativo con uai, solo si su licencia permite uso comercial. Decisión 120.

    uai_elegir.py <clon de uai> <paquetes.json> <salida.json>

1. Pide a uai (desde su clon fijado, con su lista local) el mejor modelo de pocas negativas que cabe en esta máquina
   (pick) y los que le siguen (list), solo los que «caben» en la GPU.
2. Para cada uno, en orden, revisa en Hugging Face la licencia del repo GGUF y la de su modelo base: las dos tienen que
   estar en licencias_permitidas de paquetes.json. El primero que pasa se instala con «uai install <id> --yes --json»
   (descarga, contexto y prueba de velocidad de uai) y se copia en Ollama como «alma-creativo».
3. Escribe en <salida.json> qué quedó (el puente se lo dice al Hub). Nada de llaves.
Solo la biblioteca estándar.
"""
import json
import subprocess
import sys
import urllib.parse
import urllib.request

NOMBRE = "alma-creativo"


def uai(clon, *args, timeout=7200):
    r = subprocess.run([sys.executable, "-I", clon + "/uai.py"] + list(args), capture_output=True, text=True, timeout=timeout)
    try:
        return json.loads(r.stdout)
    except ValueError:
        raise SystemExit("uai %s no devolvió JSON: %s" % (args[0], (r.stderr or r.stdout)[-300:]))


def licencia(repo):
    """La licencia de un repo de Hugging Face y su modelo base (si lo declara)."""
    url = "https://huggingface.co/api/models/" + urllib.parse.quote(repo, safe="/")
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            j = json.loads(r.read())
    except Exception:
        return "", []
    card = j.get("cardData") or {}
    lic = str(card.get("license") or "").lower()
    if not lic:
        lic = next((t.split(":", 1)[1] for t in j.get("tags") or [] if str(t).startswith("license:")), "").lower()
    base = card.get("base_model") or []
    return lic, [base] if isinstance(base, str) else list(base)


def permitida(repo, permitidas, prof=0):
    lic, bases = licencia(repo)
    if lic not in permitidas:
        return False, "%s: %s" % (repo, lic or "sin licencia")
    if prof < 2:
        for b in bases[:2]:
            ok, por = permitida(b, permitidas, prof + 1)
            if not ok:
                return False, por
    return True, lic


def main():
    clon, paquetes, salida = sys.argv[1:4]
    pack = next(p for p in json.load(open(paquetes, encoding="utf-8"))["packs"] if p["id"] == "90")
    permitidas = set(pack["licencias_permitidas"])
    pick = uai(clon, "pick", "--kind", "uncensored", "--json")
    lista = uai(clon, "list", "--kind", "uncensored", "--json")
    cands, vistos = [], set()
    for e in [pick.get("pick")] + list(pick.get("backups") or []) + list(lista.get("models") or []):
        if e and e.get("label") == "fits" and e.get("id") not in vistos and e.get("hf_repo"):
            vistos.add(e["id"])
            cands.append(e)
    rechazados = []
    for e in cands:
        ok, por = permitida(e["hf_repo"], permitidas)
        if not ok:
            rechazados.append(por)
            continue
        r = uai(clon, "install", e["id"], "--yes", "--json")
        if not r.get("ok"):
            rechazados.append("%s: no se instaló (%s)" % (e["id"], str(r.get("error") or "")[:120]))
            continue
        subprocess.run(["ollama", "cp", "my-ai", NOMBRE], check=True, capture_output=True, timeout=300)
        quedo = {"ollama": NOMBRE, "id": r.get("id"), "nombre": r.get("name"), "ref": r.get("ref"), "quant": r.get("quant"),
                 "size_gb": r.get("size_gb"), "num_ctx": r.get("num_ctx"), "tokens_por_s": r.get("tokens_per_s"),
                 "licencia": por, "uso": "solo interno creativo y audiovisual (Decisión 120)", "rechazados": rechazados[:10]}
        with open(salida, "w", encoding="utf-8") as f:
            json.dump(quedo, f, ensure_ascii=False, indent=1)
        print(json.dumps(quedo, ensure_ascii=False))
        return
    raise SystemExit("Ningún modelo que cabe tiene licencia de uso comercial abierta: " + "; ".join(rechazados[:8]))


if __name__ == "__main__":
    main()
