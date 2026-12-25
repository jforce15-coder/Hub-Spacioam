"""Buscador en paralelo · la caja. Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
Quien abre páginas de otros (Chromium y Obscura) corre encerrado en un contenedor sin red, sin permisos y sin dónde escribir. Lo único
que tiene de afuera es el portero, que vive en otro contenedor, por un socket. El pedido entra por la entrada del programa y lo leído
sale por su salida: no hay ninguna carpeta donde la caja pueda dejar algo. Nada de aquí tiene la llave del Hub.
  preparar  baja la imagen (por su digest), lo que se instala (con huellas) y Obscura (con huella); no abre ninguna página
  leer      enciende el portero y la caja, guarda lo leído y los apaga
  cerrar    los apaga otra vez y comprueba que no quede ninguno; si no puede, el paso falla y «Entregar» no corre"""
import hashlib
import io
import json
import os
import select
import stat
import subprocess
import sys
import tarfile
import threading
import time
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
IMAGEN = 'mcr.microsoft.com/playwright/python:v1.66.1-noble@sha256:1d5f6a9023d01cfbde83df74ac04bd7993bdde2ca3533ae78d1d06db8a2bc9f2'
OBSCURA_URL = 'https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.9/obscura-x86_64-linux.tar.gz'
OBSCURA_SHA = 'c96b3997f6a9993b113d3f680d4c0799583dace51bc6329803b34d9ec9c71b25'
MARCA = 'buscador-paralelo'
TOPE, PLAZO_S = 8000000, 100
LETRAS, ENLACES, TITULO, ROTULO, DIRECCION = 40000, 60, 200, 120, 2000
ESTADOS = ('leida', 'niega', 'robots', 'falta', 'fallo')


def carpeta():
    d = os.path.join(os.environ['RUNNER_TEMP'], 'bq')
    os.makedirs(d, exist_ok=True)
    return d


# ── Cómo se enciende cada contenedor ──
def base(nombre, usuario, memoria, procesos):
    return ['docker', 'run', '--rm', '--init', '--pull', 'never', '--name', MARCA + '-' + nombre, '--label', MARCA, '--log-driver', 'none',
            '--user', '%d:%d' % (usuario, usuario), '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--read-only',
            '--tmpfs', '/tmp:rw,nosuid,nodev,noexec,size=512m,mode=1777', '--env', 'HOME=/tmp',
            '--memory', memoria, '--memory-swap', memoria, '--pids-limit', str(procesos)]


def orden_portero(d):
    """El único con red. Corre solo portero.py y solo él escribe en la carpeta del socket."""
    return base('portero', 10001, '256m', 64) + ['--network', 'bridge', '--volume', AQUI + ':/codigo:ro', '--volume', os.path.join(d, 'puerta') + ':/puerta:rw',
                                                 IMAGEN, 'python3', '-I', '/codigo/portero.py', '/puerta/portero.sock']


def orden_lector(d, programa=('python3', '/codigo/buscador.py', 'leer')):
    """El que abre páginas: sin red y con todo lo de afuera en solo lectura."""
    return base('lector', 10002, '3g', 512) + ['--interactive', '--network', 'none', '--shm-size', '512m', '--env', 'PYTHONPATH=/biblioteca', '--env', 'PYTHONDONTWRITEBYTECODE=1',
                                               '--volume', AQUI + ':/codigo:ro', '--volume', os.path.join(d, 'biblioteca') + ':/biblioteca:ro', '--volume', os.path.join(d, 'obscura') + ':/obscura:ro',
                                               '--volume', os.path.join(d, 'puerta') + ':/puerta:ro', IMAGEN, *programa]


def orden_instalar(d):
    return ['docker', 'run', '--rm', '--pull', 'never', '--label', MARCA, '--log-driver', 'none', '--user', '%d:%d' % (os.getuid(), os.getgid()), '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
            '--read-only', '--tmpfs', '/tmp', '--env', 'HOME=/tmp', '--volume', os.path.join(d, 'biblioteca') + ':/biblioteca:rw', '--volume', AQUI + '/requisitos.txt:/requisitos.txt:ro',
            IMAGEN, 'pip', 'install', '-q', '--no-cache-dir', '--require-hashes', '--only-binary', ':all:', '--target', '/biblioteca', '-r', '/requisitos.txt']


# ── Preparar: antes de «Pedir», sin llaves y sin abrir páginas ──
def traer_obscura(d):
    with urllib.request.urlopen(OBSCURA_URL, timeout=25) as r:
        datos = r.read(200000000)
    if hashlib.sha256(datos).hexdigest() != OBSCURA_SHA:
        raise RuntimeError('la huella de Obscura no cuadra')
    with tarfile.open(fileobj=io.BytesIO(datos)) as t:
        t.extractall(d, filter='data')


def preparar(obscura=traer_obscura):
    d = carpeta()
    for n in ('biblioteca', 'obscura', 'puerta'):
        os.makedirs(os.path.join(d, n), exist_ok=True)
        os.chmod(os.path.join(d, n), 0o755)
    os.chmod(os.path.join(d, 'puerta'), 0o777)   # el portero corre con otro usuario; la caja la ve en solo lectura
    callado = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    subprocess.run(['docker', 'pull', '-q', IMAGEN], timeout=150, **callado)
    subprocess.run(orden_instalar(d), timeout=90, **callado)
    try:
        obscura(os.path.join(d, 'obscura'))
        print('Lista la caja.')
    except Exception as e:   # sin Obscura solo se pierde el segundo intento
        print('Lista la caja, sin segundo intento (%s).' % type(e).__name__)


# ── Leer ──
def abrir_portero(d):
    subprocess.Popen(orden_portero(d), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        if os.path.exists(os.path.join(d, 'puerta', 'portero.sock')):
            return
        time.sleep(0.1)
    raise RuntimeError('el portero no abrió')


def correr(orden, entrada, tope=TOPE, plazo=PLAZO_S):
    """Lo que la caja escribió en su salida, con tope de tamaño y de tiempo."""
    p = subprocess.Popen(orden, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)

    def dar():
        try:
            p.stdin.write(entrada)
            p.stdin.close()
        except OSError:
            pass
    threading.Thread(target=dar, daemon=True).start()
    datos, fin = b'', time.monotonic() + plazo
    try:
        while True:
            queda = fin - time.monotonic()
            if queda <= 0 or not select.select([p.stdout], [], [], queda)[0]:
                raise RuntimeError('la caja no terminó a tiempo')
            b = os.read(p.stdout.fileno(), 65536)
            if not b:
                break
            datos += b
            if len(datos) > tope:
                raise RuntimeError('la caja escribió de más')
        if p.wait(10) != 0:
            raise RuntimeError('la caja falló')
        return datos
    finally:
        if p.poll() is None:
            p.kill()


def leer():
    d = carpeta()
    with open(os.path.join(d, 'pedido.json'), 'rb') as f:
        pedido = f.read()
    try:
        abrir_portero(d)
        datos = correr(orden_lector(d), pedido)
    finally:
        cerrar()
    paginas = revisar(datos, len(json.loads(pedido)))
    with open(os.path.join(d, 'leido.json'), 'wb') as f:
        f.write(datos)
    print('Leídas: %d de %d (%d en el segundo intento)' % (sum(x['estado'] == 'leida' for x in paginas), len(paginas), sum(x.get('otro', False) for x in paginas)))


def cerrar():
    """Apaga todo lo de este trabajo y no sigue hasta comprobar que no queda nada."""
    lista = ['docker', 'ps', '--all', '--quiet', '--filter', 'label=' + MARCA]
    vivos = lambda: subprocess.run(lista, capture_output=True, text=True, timeout=20, check=True).stdout.split()
    for _ in range(10):
        ids = vivos()
        if not ids:
            return
        subprocess.run(['docker', 'rm', '--force', *ids], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30)
        time.sleep(0.3)
    if vivos():
        raise RuntimeError('quedó algo encendido')


# ── Lo leído es un dato de afuera: se revisa entero antes de usarlo ──
def texto(x, n):
    return isinstance(x, str) and len(x) <= n


def revisar(datos, cuantas):
    """Las páginas, o un error si algo no tiene exactamente la forma esperada."""
    if len(datos) > TOPE:
        raise ValueError('tamaño')
    paginas = json.loads(datos.decode('utf-8'))
    if not isinstance(paginas, list) or len(paginas) != cuantas:
        raise ValueError('cuántas')
    for i, p in enumerate(paginas):
        if not isinstance(p, dict) or type(p.get('n')) is not int or p['n'] != i or p.get('estado') not in ESTADOS:
            raise ValueError('página')
        if p['estado'] != 'leida':
            if set(p) != {'n', 'estado'}:
                raise ValueError('de más')
            continue
        if set(p) - {'otro'} != {'n', 'estado', 'titulo', 'texto', 'enlaces'} or type(p.get('otro', True)) is not bool:
            raise ValueError('partes')
        if not texto(p['titulo'], TITULO) or not texto(p['texto'], LETRAS) or not isinstance(p['enlaces'], list) or len(p['enlaces']) > ENLACES:
            raise ValueError('medidas')
        for e in p['enlaces']:
            if not isinstance(e, dict) or set(e) != {'t', 'u'} or not texto(e['t'], ROTULO) or not texto(e['u'], DIRECCION) or not e['u'].startswith(('http://', 'https://')):
                raise ValueError('enlace')
    return paginas


def abrir_leido(ruta, cuantas):
    """Solo un archivo normal, nunca un enlace a otro, y sin pasarse del tope."""
    fd = os.open(ruta, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as f:
        s = os.fstat(f.fileno())
        if not stat.S_ISREG(s.st_mode) or s.st_size > TOPE:
            raise ValueError('archivo')
        return revisar(f.read(TOPE + 1), cuantas)


def main():
    try:
        {'preparar': preparar, 'leer': leer, 'cerrar': cerrar}[sys.argv[1]]()
    except BaseException as e:   # el mensaje de un error puede llevar una dirección: solo su tipo
        print('::error::No salió el paso «%s» (%s).' % (sys.argv[1], type(e).__name__))
        sys.stdout.flush()
        os._exit(1)


if __name__ == '__main__':
    main()
