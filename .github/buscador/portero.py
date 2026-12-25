"""Buscador en paralelo · el portero. Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
Un proxy por donde sale TODO lo que abren los lectores (Chromium, Obscura y robots.txt). Resuelve el nombre, se niega
si alguna de sus direcciones no es de internet público y se conecta a esa misma dirección ya revisada. Así tampoco pasa una
redirección, un marco, un script de la página ni un nombre que cambia de dirección entre la revisión y la conexión.
  portero.py <socket>   corre en su propio contenedor y la caja de los lectores, que no tiene red, solo lo alcanza por ese socket (caja.py)"""
import asyncio
import ipaddress
import os
import re
import socket
import sys
from urllib.parse import urlsplit

PUERTOS = {80, 443}
# Lo que ipaddress da por público y no lo es: el servicio interno de Azure (donde corren las máquinas de GitHub) y los
# prefijos de IPv6 que llevan adentro una dirección IPv4.
NEGADAS = [ipaddress.ip_network(x) for x in ('168.63.129.16/32', '64:ff9b::/96', '64:ff9b:1::/48', '2002::/16', '2001::/32')]


def publica(ip):
    try:
        a = ipaddress.ip_address(str(ip).split('%')[0])
    except ValueError:
        return False
    if getattr(a, 'ipv4_mapped', None):
        a = a.ipv4_mapped
    if not a.is_global or a.is_multicast or a.is_reserved:
        return False
    return not any(a.version == r.version and a in r for r in NEGADAS)


async def resolver(host, puerto):
    r = await asyncio.get_running_loop().getaddrinfo(host, puerto, type=socket.SOCK_STREAM)
    return [x[4][0] for x in r]


class Portero:
    def __init__(self, resolver=resolver, conectar=asyncio.open_connection):
        self.resolver, self.conectar, self.negados, self.puerto = resolver, conectar, set(), 0

    async def abrir(self, ruta=None):
        """En un socket de archivo (ruta) o, para probarlo, en un puerto de esta máquina."""
        if ruta:
            self.srv = await asyncio.start_unix_server(self.atender, ruta, limit=65536)
            os.chmod(ruta, 0o666)
            return self
        self.srv = await asyncio.start_server(self.atender, '127.0.0.1', 0, limit=65536)
        self.puerto = self.srv.sockets[0].getsockname()[1]
        return self

    def cerrar(self):
        self.srv.close()

    async def _a_donde(self, host, puerto):
        """La dirección pública a la que se conecta, o None."""
        if puerto not in PUERTOS:
            return None
        try:
            ips = await self.resolver(host, puerto)
        except Exception:
            return None
        if not ips or not all(publica(i) for i in ips):
            self.negados.add(host)
            return None
        return ips[0]

    async def atender(self, lee, escribe):
        sube = None
        try:
            cabeza = await asyncio.wait_for(lee.readuntil(b'\r\n\r\n'), 20)
            linea, resto = cabeza.split(b'\r\n', 1)
            metodo, destino, _ = linea.decode('latin-1').split(' ', 2)
            if metodo == 'CONNECT':
                host, _, p = destino.rpartition(':')
                host, puerto, primero = host.strip('[]'), int(p), b''
            else:
                u = urlsplit(destino)
                if u.scheme != 'http' or not u.hostname:
                    raise ValueError('solo http')
                host, puerto = u.hostname, u.port or 80
                otras = re.sub(rb'(?im)^(proxy-[^\r\n]*|connection:[^\r\n]*)\r\n', b'', resto)
                primero = ('%s %s HTTP/1.1\r\nConnection: close\r\n' % (metodo, (u.path or '/') + ('?' + u.query if u.query else ''))).encode('latin-1') + otras
            ip = await self._a_donde(host, puerto)
            if ip is None:
                escribe.write(b'HTTP/1.1 403 Negado\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
                await escribe.drain()
                return
            arriba, sube = await asyncio.wait_for(self.conectar(ip, puerto), 10)
            if metodo == 'CONNECT':
                escribe.write(b'HTTP/1.1 200 OK\r\n\r\n')
            else:
                sube.write(primero)
            await asyncio.gather(self._pasar(lee, sube), self._pasar(arriba, escribe))
        except Exception:
            pass
        finally:
            for w in (sube, escribe):
                if w:
                    w.close()

    @staticmethod
    async def _pasar(de, a):
        try:
            while True:
                b = await de.read(65536)
                if not b:
                    break
                a.write(b)
                await a.drain()
        except Exception:
            pass
        finally:
            try:
                a.close()
            except Exception:
                pass


async def servir(ruta):
    p = await Portero().abrir(ruta)
    await p.srv.serve_forever()


if __name__ == '__main__':
    asyncio.run(servir(sys.argv[1]))
