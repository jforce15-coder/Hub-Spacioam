#!/usr/bin/env python3
"""Claudio por API: el workflow «Claudio» (.github/workflows/claudio.yml) trabaja un pedido de Alma.

Juan, 6-dic-2026: los pedidos de Alma van siempre por la API de Anthropic (se paga por uso, sin el límite semanal del
plan), con tope de US$100 al mes que lleva el Hub (apps-script/claudioapi.js).
Decisión 011 (docs/decisiones/011-claudio-tres-modos.md).

Uso: claudio.py traer | trabajar | costo | fallo
Todo llega por variables de entorno: CL_ID, CL_HUB, CL_LLAVE (la llave compartida con el Hub), ANTHROPIC_API_KEY, GH_TOKEN.
El repo es público: nada del pedido, de la respuesta de Claude ni de las llaves se imprime en el registro.
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

DIR = os.path.join(os.environ.get('RUNNER_TEMP', '/tmp'), 'claudio')
PEDIDO = os.path.join(DIR, 'pedido.json')
SALIDA = os.path.join(DIR, 'salida.json')
MOTIVO = os.path.join(DIR, 'motivo.txt')
LIMITE = os.path.join(DIR, 'limite.txt')
COSTO = os.path.join(DIR, 'costo.txt')
AQUI = os.path.dirname(os.path.abspath(__file__))
MODELOS = {'claude-sonnet-5-5', 'claude-opus-5-5'}


def hub(cuerpo, espera=120):
    datos = json.dumps(cuerpo).encode('utf-8')
    req = urllib.request.Request(os.environ['CL_HUB'], data=datos, headers={'Content-Type': 'text/plain'})
    with urllib.request.urlopen(req, timeout=espera) as r:   # el 302 de Apps Script se sigue con GET (así responde)
        return json.loads(r.read().decode('utf-8') or '{}')


def hub_seguro(cuerpo, intentos=6, pausa=30):
    """Como hub(), pero insiste: el Hub a veces tiene el candado ocupado y responde sin ok. Del 10 al 13-dic cinco costos
    se perdieron así y sus reservas de US$3 llenaron el tope del mes. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md)"""
    r = {}
    for i in range(intentos):
        try:
            r = hub(cuerpo)
        except Exception as e:  # red, 5xx o un JSON roto: se reintenta igual
            r = {'ok': False, 'error': type(e).__name__}
        if r.get('ok') or r.get('error') in ('llave', 'llave incorrecta', 'id', 'el pedido ya no está'):
            return r
        if i < intentos - 1:
            time.sleep(pausa)
    return r


def motivo(texto):
    os.makedirs(DIR, exist_ok=True)
    with open(MOTIVO, 'w') as f:
        f.write(texto[:300])
    print('::error::' + texto[:300])
    sys.exit(1)


def limite_de(texto):
    """La API llegó al límite de uso de la cuenta → (motivo para Juan, fecha ISO en que vuelve o 'sin fecha'); si no, None.
    El Hub lo reconoce igual en apps-script/ia.js (iaLimiteLeer_)."""
    if not re.search(r'reached [^".]{0,40}usage limits?|regain access', texto, re.I):
        return None
    m = re.search(r'regain access on (\d{4}-\d{2}-\d{2})(?: at (\d{2}:\d{2}))?', texto, re.I)
    hora = (m.group(2) or '00:00') if m else ''
    return ('la API de Claude llegó a su límite de uso; ' + ('vuelve sola el %s a las %s UTC' % (m.group(1), hora) if m else 'no dice cuándo vuelve')
            + '. El límite se sube en platform.claude.com › Settings › Limits', '%sT%s:00Z' % (m.group(1), hora) if m else 'sin fecha')


def traer():
    os.makedirs(DIR, exist_ok=True)
    if not os.environ.get('ANTHROPIC_API_KEY'):
        motivo('falta la llave de la API de Anthropic en GitHub (secreto ANTHROPIC_API_KEY)')
    if not os.environ.get('GH_TOKEN'):
        motivo('falta la llave de GitHub de Claudio (secreto CLAUDIO_GH_TOKEN)')
    r = hub({'claudio': 'pedido', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID']})
    if not r.get('ok'):
        motivo('el Hub no entregó el pedido: ' + str(r.get('error', ''))[:120])
    with open(PEDIDO, 'w') as f:
        json.dump(r['pedido'], f, ensure_ascii=False)
    modelo = r.get('modelo') if r.get('modelo') in MODELOS else 'claude-opus-5-5'
    with open(os.path.join(DIR, 'modelo.txt'), 'w') as f:
        f.write(modelo)
    print('Pedido recibido; modelo: ' + modelo)


def trabajar():
    with open(os.path.join(AQUI, 'instrucciones.md')) as f:
        instrucciones = f.read()
    with open(PEDIDO) as f:
        pedido = f.read()
    with open(os.path.join(DIR, 'modelo.txt')) as f:
        modelo = f.read().strip()
    prompt = instrucciones + '\n\n<pedido>\n' + pedido + '\n</pedido>\n'
    with open(SALIDA, 'w') as out, open(os.path.join(DIR, 'errores.txt'), 'w') as err:
        r = subprocess.run(['claude', '-p', prompt, '--model', modelo, '--output-format', 'json',
                            '--dangerously-skip-permissions', '--max-turns', '400'],
                           stdout=out, stderr=err, timeout=110 * 60)
    try:
        with open(SALIDA) as f:
            j = json.load(f)
    except (ValueError, OSError):
        j = {}
    usd = float(j.get('total_cost_usd') or 0)
    with open(COSTO, 'w') as f:
        f.write('%.4f' % usd)
    print('Terminó: %s · US$%.2f · %s turnos' % (j.get('subtype', 'sin salida'), usd, j.get('num_turns', '?')))
    if r.returncode != 0 or j.get('is_error'):
        # Solo el tipo de error y, si es de la API, su mensaje corto (sin nada del pedido).
        texto = str(j.get('result') or '')
        lim = limite_de(texto)
        if lim:
            with open(LIMITE, 'w') as f:
                f.write(lim[1])
            motivo(lim[0])
        api = re.search(r'(credit balance[^.]*|rate limit[^.]*|overloaded[^.]*|invalid x-api-key[^.]*)', texto, re.I)
        motivo('Claude Code terminó con error (%s)%s' % (j.get('subtype', 'código %d' % r.returncode),
                                                         ': ' + api.group(1)[:120] if api else ''))


def costo():
    try:
        with open(COSTO) as f:
            usd = float(f.read().strip() or 0)
    except (ValueError, OSError):
        usd = 0.0
    r = hub_seguro({'claudio': 'costo', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID'], 'usd': usd})
    if not r.get('ok'):
        print('::warning::El Hub no aceptó el costo (US$%.2f): %s. Su reserva se cobra sola como estimado a las 3 h.' % (usd, str(r.get('error', ''))[:80]))
        return
    print('Costo reportado: US$%.2f · usado del mes: %s de %s' % (usd, r.get('usado'), r.get('tope')))


def fallo():
    try:
        with open(MOTIVO) as f:
            texto = f.read().strip()
    except OSError:
        texto = ''
    cuerpo = {'motivo': texto or 'el trabajo se cortó antes de terminar'}
    if os.path.exists(LIMITE):
        with open(LIMITE) as f:
            cuerpo['limite'] = f.read().strip()
    r = hub_seguro({'claudio': 'fallo', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID'], **cuerpo})
    print('Aviso de fallo al Hub: ' + ('lo sigue otro cerebro' if r.get('retomado') else 'dicho a Juan' if r.get('avisado') else 'Claude ya había respondido'))


if __name__ == '__main__':
    {'traer': traer, 'trabajar': trabajar, 'costo': costo, 'fallo': fallo}[sys.argv[1]]()
