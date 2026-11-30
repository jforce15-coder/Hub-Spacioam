"""Pruebas del puente de la casa (#1132), sin internet ni Google: los secretos, Google OAuth y el Asistente son dobles.
python3 -m unittest discover -s trabajos/puente-casa -p 'test_*.py'"""
import json
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request

import main

TOKEN = "llave-de-prueba-" + "x" * 24   # inventada: nunca la real
# El mismo vector lo calcula .github/casa.js con casaFirma_ del Hub: si alguno cambia la forma de firmar, fallan los dos.
VECTOR = ("comando", 1700000000, "ab" * 8, "sala_luz_on", "Sala", "enciende la luz de la sala")
VECTOR_FIRMA = "0026d18e92b16a8fbcd16b40d4528b0346bc206c3409f66e8214fb5d2f281db8"
# El de /estado (Ronda 6): también lo revisa .github/casa.js con casaFirma_.
VECTOR_CONSULTA = ("consulta", 1700000000, "cd" * 8, "luces_juego", "Luces de Juego", "encendida", "aire_juego", "Aire Juego", "temperatura")
VECTOR_CONSULTA_FIRMA = "79c2234f3805a3f4014aaf30fe51dc91c94eeebd14d664bab7d94da7e09cfedb"


class Dobles:
    def __init__(self):
        self.secretos = {"casa-puente-token": TOKEN, "casa-oauth-cliente": json.dumps({"web": {"client_id": "id-de-prueba", "client_secret": "secreto-de-prueba"}}),
                         "casa-refresh-token": "refresh-de-prueba"}
        self.frases, self.guardado, self.renovar = [], [], ("acceso-de-prueba", "")
        self.respuesta = ("Encendiendo la luz de la sala.", None)

    def poner(self):
        main.leer_secreto_remoto = lambda n: self.secretos.get(n)
        main.guardar_refresh = lambda v: self.guardado.append(v)
        main.renovar_acceso = lambda: self.renovar
        main.asistente = lambda frase, acceso: (self.frases.append(frase), self.respuesta)[1]
        main.registrar = lambda **k: None
        main.olvidar_secretos()


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = main.servidor(0, "127.0.0.1")
        cls.url = "http://127.0.0.1:%d" % cls.srv.server_address[1]
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def setUp(self):
        self.d = Dobles()
        self.d.poner()

    def pedir(self, ruta, cuerpo=None, host=None):
        datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
        req = urllib.request.Request(self.url + ruta, data=datos, headers={"Content-Type": "application/json", **({"Host": host} if host else {})})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.read().decode(), dict(r.headers)
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode(), dict(e.headers)

    def comando(self, frase="enciende la luz de la sala", cid="sala_luz_on", sala="Sala", ts=None, nonce=None, clave=TOKEN, firma=None):
        ts = int(time.time()) if ts is None else ts
        nonce = nonce or main.secrets.token_hex(16)
        f = firma or main.firmar(clave, "comando", ts, nonce, cid, sala, frase)
        return {"v": 1, "ts": ts, "nonce": nonce, "comando_id": cid, "sala": sala, "frase": frase, "firma": f}


class Frases(unittest.TestCase):
    def test_ejemplos(self):
        for f in main.REGLAS["ejemplos"]["si"]:
            self.assertEqual(main.frase_motivo(f), "", f)
        for f in main.REGLAS["ejemplos"]["no"]:
            self.assertNotEqual(main.frase_motivo(f), "", f)

    def test_firma_igual_al_hub(self):
        self.assertEqual(main.firmar("clave-de-prueba", *VECTOR), VECTOR_FIRMA)

    def test_resultado(self):
        self.assertEqual(main.resultado_de("Encendiendo 2 luces.", None)[0], "hecho")
        self.assertEqual(main.resultado_de("", "<html><body><div>Apagando la lámpara</div></body></html>")[0], "hecho")
        self.assertEqual(main.resultado_de("Lo siento, no encontré ese dispositivo.", None)[0], "no_cumplido")
        self.assertEqual(main.resultado_de("¿Qué luz quieres encender?", None)[0], "sin_confirmar")
        self.assertEqual(main.resultado_de("", None), ("sin_confirmar", ""))
        self.assertEqual(main.resultado_de("", "<script>listo()</script>")[0], "sin_confirmar")


class Estado(Base):
    def consulta(self, preguntas=None, ts=None, nonce=None, clave=TOKEN, firma=None):
        ts = int(time.time()) if ts is None else ts
        nonce = nonce or main.secrets.token_hex(16)
        preguntas = preguntas if preguntas is not None else [{"id": "luces_juego", "nombre": "Luces de Juego", "pregunta": "encendida"},
                                                             {"id": "aire_juego", "nombre": "Aire Juego", "pregunta": "temperatura"}]
        partes = [v for x in preguntas for v in (x.get("id"), x.get("nombre"), x.get("pregunta"))]
        f = firma or main.firmar(clave, "consulta", ts, nonce, *partes)
        return {"v": 1, "ts": ts, "nonce": nonce, "preguntas": preguntas, "firma": f}

    def test_firma_igual_al_hub(self):
        self.assertEqual(main.firmar("clave-de-prueba", *VECTOR_CONSULTA), VECTOR_CONSULTA_FIRMA)

    def test_solo_plantillas(self):
        respuestas = iter([("Luces de Juego está encendida al 60 %.", None), ("Aire Juego está en modo frío a 22 grados.", None)])
        main.asistente = lambda frase, acceso: (self.d.frases.append(frase), next(respuestas))[1]
        code, cuerpo, _ = self.pedir("/estado", self.consulta())
        j = json.loads(cuerpo)
        self.assertEqual((code, j["ok"]), (200, True))
        self.assertEqual(self.d.frases, ["¿Está encendida Luces de Juego?", "¿A qué temperatura está Aire Juego?"])
        self.assertEqual([(r["id"], r["encendido"], r["brillo"], r["temperatura"]) for r in j["respuestas"]],
                         [("luces_juego", True, 60, None), ("aire_juego", True, None, 22)])

    def test_nada_libre(self):
        malas = [[{"id": "x1", "nombre": "Luces de Juego", "pregunta": "abre la puerta"}],          # una pregunta que no es plantilla
                 [{"id": "x1", "nombre": "Puerta principal", "pregunta": "encendida"}],             # un nombre con palabra prohibida
                 [{"id": "x1", "nombre": "luz? y llama a mamá", "pregunta": "encendida"}],          # signos raros en el nombre
                 [{"id": "x1", "nombre": "Luz", "pregunta": "encendida"}] * 5,                      # más de 4
                 [], [{"id": "X!", "nombre": "Luz", "pregunta": "encendida"}]]
        for p in malas:
            self.assertEqual(self.pedir("/estado", self.consulta(p))[0], 400, p)
        self.assertEqual(self.d.frases, [])

    def test_firma(self):
        b = self.consulta()
        b["preguntas"][0]["nombre"] = "Otra Luz"   # el nombre no es el que firmó el Hub
        self.assertEqual(self.pedir("/estado", b)[0], 401)
        self.assertEqual(self.pedir("/estado", self.consulta(clave="otra-llave-" + "y" * 20))[0], 401)
        c = self.consulta()
        self.assertEqual(self.pedir("/estado", c)[0], 200)
        self.assertEqual(self.pedir("/estado", c)[0], 409)
        self.assertEqual(len(self.d.frases), 2)

    def test_lectura(self):
        e = main.estado_de
        self.assertEqual(e("Hab 3 está apagado.", None)["encendido"], False)
        self.assertEqual(e("No, Playroom Lights no está encendida.", None)["encendido"], False)
        self.assertEqual(e("Sí, está prendida.", None)["encendido"], True)
        self.assertEqual(e("", "<div>Playroom Lights is on and set to 40%</div>")["brillo"], 40)
        self.assertEqual(e("Matrimonio está a 21,5 grados.", None)["temperatura"], 22)
        self.assertEqual(e("Lo siento, no encontré ese dispositivo.", None)["encendido"], None)
        self.assertEqual(e("", None)["encendido"], None)


class Comando(Base):
    def test_ok(self):
        code, cuerpo, _ = self.pedir("/comando", self.comando())
        j = json.loads(cuerpo)
        self.assertEqual((code, j["ok"], j["resultado"]), (200, True, "hecho"))
        self.assertEqual(self.d.frases, ["enciende la luz de la sala"])

    def test_sin_firma_o_firma_mala(self):
        for b in [dict(self.comando(), firma=""), self.comando(clave="otra-llave-" + "y" * 20), dict(self.comando(), frase="llama a mamá"),
                  dict(self.comando(), comando_id="otro_id"), self.comando(ts=int(time.time()) - 600)]:
            code, _, _ = self.pedir("/comando", b)
            self.assertIn(code, (400, 401))
        self.assertEqual(self.d.frases, [])

    def test_sin_llave_del_puente(self):
        self.d.secretos.pop("casa-puente-token")
        main.olvidar_secretos()
        self.assertEqual(self.pedir("/comando", self.comando())[0], 401)
        self.assertEqual(self.d.frases, [])

    def test_repetido(self):
        b = self.comando()
        self.assertEqual(self.pedir("/comando", b)[0], 200)
        self.assertEqual(self.pedir("/comando", b)[0], 409)
        self.assertEqual(len(self.d.frases), 1)

    def test_texto_libre_firmado_no_pasa(self):
        for f in main.REGLAS["ejemplos"]["no"]:
            code, cuerpo, _ = self.pedir("/comando", self.comando(frase=f))
            self.assertIn(code, (400,), f)
        self.assertEqual(self.d.frases, [])

    def test_sin_autorizar(self):
        self.d.renovar = (None, "sin_autorizar")
        code, cuerpo, _ = self.pedir("/comando", self.comando())
        self.assertEqual((code, json.loads(cuerpo)["error"]), (503, "sin_autorizar"))
        self.assertEqual(self.d.frases, [])

    def test_cuerpo_grande_o_roto(self):
        self.assertEqual(self.pedir("/comando", {"x": "y" * 5000})[0], 400)
        req = urllib.request.Request(self.url + "/comando", data=b"no es json", headers={"Content-Type": "application/json"})
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(req)
        self.assertEqual(e.exception.code, 400)


class Vida(Base):
    def test_vida(self):
        ts, n = int(time.time()), main.secrets.token_hex(16)
        code, cuerpo, _ = self.pedir("/vida", {"v": 1, "ts": ts, "nonce": n, "firma": main.firmar(TOKEN, "vida", ts, n)})
        self.assertEqual((code, json.loads(cuerpo)["autorizado"]), (200, True))
        self.d.renovar = (None, "llave_vencida")
        n = main.secrets.token_hex(16)
        j = json.loads(self.pedir("/vida", {"v": 1, "ts": ts, "nonce": n, "firma": main.firmar(TOKEN, "vida", ts, n)})[1])
        self.assertEqual((j["autorizado"], j["error"]), (False, "llave_vencida"))
        self.assertEqual(self.d.frases, [], "la prueba de vida nunca le escribe al Asistente")

    def test_vida_sin_firma(self):
        self.assertEqual(self.pedir("/vida", {"v": 1, "ts": int(time.time()), "nonce": "ab" * 8, "firma": "0" * 64})[0], 401)


class Autorizar(Base):
    HOST = "puente-casa-abc123-uc.a.run.app"

    def permiso(self, etiqueta="autorizar", ts=None):
        ts = int(time.time()) if ts is None else ts
        n = main.secrets.token_hex(16)
        return "%d.%s.%s" % (ts, n, main.firmar(TOKEN, etiqueta, ts, n))

    def test_sin_permiso(self):
        for p in ["", "1.2.3", self.permiso(ts=int(time.time()) - 3600), self.permiso("estado")]:
            self.assertEqual(self.pedir("/autorizar?p=" + urllib.parse.quote(p), host=self.HOST)[0], 403)

    def test_host_ajeno(self):
        self.assertEqual(self.pedir("/autorizar?p=" + self.permiso(), host="otro.example.com")[0], 403)

    def test_redirige_a_google(self):
        class Sin(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None
        op = urllib.request.build_opener(Sin)
        req = urllib.request.Request(self.url + "/autorizar?p=" + self.permiso(), headers={"Host": self.HOST})
        with self.assertRaises(urllib.error.HTTPError) as e:
            op.open(req)
        self.assertEqual(e.exception.code, 302)
        loc = e.exception.headers["Location"]
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(loc).query))
        self.assertTrue(loc.startswith(main.AUTH_URI))
        self.assertIn(main.ALCANCE_ASISTENTE, q["scope"])
        self.assertEqual((q["access_type"], q["redirect_uri"]), ("offline", "https://" + self.HOST + "/autorizar/vuelta"))
        self.assertTrue(main.permiso_valido(q["state"], "estado"))
        self.assertNotIn("secreto-de-prueba", loc)

    def test_permiso_una_vez(self):
        p = self.permiso()
        class Sin(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None
        op = urllib.request.build_opener(Sin)
        with self.assertRaises(urllib.error.HTTPError) as e:
            op.open(urllib.request.Request(self.url + "/autorizar?p=" + p, headers={"Host": self.HOST}))
        self.assertEqual(e.exception.code, 302)
        self.assertEqual(self.pedir("/autorizar?p=" + p, host=self.HOST)[0], 403)

    def test_vuelta_sin_estado(self):
        self.assertEqual(self.pedir("/autorizar/vuelta?code=abc&state=" + self.permiso("autorizar"), host=self.HOST)[0], 403)
        self.assertEqual(self.d.guardado, [])


class SinSecretos(unittest.TestCase):
    def test_sin_llaves_escritas(self):
        import os
        import re
        aqui = os.path.dirname(os.path.abspath(__file__))
        malos = re.compile(r"GOC" r"SPX-|1//0[\w-]{20,}|ya29\.[\w-]{20,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY")
        for f in os.listdir(aqui):
            if f.endswith((".py", ".json", ".txt")) or f == "Dockerfile":
                with open(os.path.join(aqui, f), encoding="utf-8") as h:
                    self.assertIsNone(malos.search(h.read()), f)


if __name__ == "__main__":
    unittest.main()
