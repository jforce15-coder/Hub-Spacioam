#!/bin/sh
# Name: Instalar tablero Spacio v2
# Author: Spacio AM
# Copia el tablero (bin/tablero.sh), pantalla.sh y el menú de KUAL a extensions/pantalla-spacio y enciende el tablero.
# Lo arma kindle/extension/armar-instalador.js: no lo edites a mano. No lleva llaves.
OUT=/mnt/us/instalar-tablero.txt
EXT=/mnt/us/extensions/pantalla-spacio
{
  echo "== Instalar tablero Spacio =="
  if [ ! -d "$EXT" ]; then
    echo "NO: falta la carpeta extensions/pantalla-spacio (instala primero Pantalla Spacio)"
  else
    mkdir -p "$EXT/bin"
    cat > "$EXT/bin/tablero.sh.nuevo" <<'FIN_TABLERO_SPACIO'
#!/bin/sh
# Tablero Spacio (Juan, 29-nov-2026): mientras el Kindle CARGA no se duerme y rota el Tablero (TABLERO_MIN) y el Arte
# (ARTE_MIN); al desconectar el cargador lo deja como siempre (al dormirse, pantalla.sh pinta la pantalla de bloqueo:
# elige «Reposo» en Ajustes → Kindle). Con batería este script no hace nada.
# Shell POSIX para el sh de busybox del Kindle. Usa lo mismo que pantalla.sh (curl, eips, lipc) y, para el Arte, FBInk
# (lo trae KOReader: /mnt/us/koreader/fbink) porque eips no pinta JPG.
# La llave vive solo en config/pantalla.conf y viaja solo en el encabezado X-Kindle-Llave hacia el Worker; la obra se
# baja DIRECTO del museo, sin llave.
#   tablero.sh encender | apagar | probar | estado | arranque_si | arranque_no | actualizar | instalar
#   tablero.sh vigilar   (lo corre «encender» en segundo plano)
# Ronda 5 (Juan, 29-nov: «KOReader como pantalla por defecto»): con config/koreader.auto (lo pone el complemento de
# KOReader «Tablero Spacio» o su instalador) este vigilante ABRE KOReader al prender el Kindle (arranque_si: upstart) y
# cada vez que se conecta el cargador, y ya no pinta la rotación él mismo: la hace el complemento. Mientras KOReader está
# abierto, este script no pinta nada nunca (ni sin koreader.auto). Sin koreader.auto y sin KOReader, todo como antes.
# Actualización automática (Juan, 29-nov: «actualizar los archivos del Kindle sin que yo haga la conexión y mande el
# archivo»): al prender, al conectar el cargador y cada hora el vigilante baja de hub.spacioam.com/kindle/ota/ el
# aviso de versión firmado y, si hay una más nueva, la instala (ota_*, más abajo).
# Ronda 7 · Sistema (Juan, 29-nov: «cuando está abierto el tablero y conecto a la computadora no lo reconoce»): mientras
# KOReader corre, su koreader.sh detiene volumd (no puede prestarle /mnt/us a la computadora: KOReader vive ahí). Este
# vigilante escucha com.lab126.hal (usbPlugIn / usbConfigured: una COMPUTADORA; un cargador no los manda) y mira el USB
# del Kindle (/sys/class/udc/*/state = configured); lo anota en /var/tmp (en la memoria: /mnt/us se presta). El
# complemento de KOReader ve la marca, guarda el libro y cierra KOReader limpio; el Kindle entra a su modo USB. Mientras
# está la computadora aquí no se toca nada de /mnt/us, y al desconectar se abre otra vez el tablero. Con la computadora
# conectada tampoco se abre KOReader «al cargar». El cargador sigue igual que siempre.
# Lo marcado «# PROBAR EN EL KINDLE» no está confirmado en un Paperwhite 2 con 5.12.

# Cuando lo llama KOReader (Buscar actualización, Ajustes…) hereda sus librerías (LD_LIBRARY_PATH de koreader/libs) y el
# curl del Kindle falla con código 000 (Juan, 30-nov: «no se pudo bajar el aviso de versión (código 000)»): siempre limpio.
# Decisión 001 (docs/decisiones/001-kindle-libreria-limpia.md)
unset LD_LIBRARY_PATH LD_PRELOAD
DIR=$(cd "$(dirname "$0")/.." && pwd)
RAIZ=$(cd "$DIR/../.." && pwd)
CONF="$DIR/config/pantalla.conf"
CACHE="$DIR/cache"
TAB="$CACHE/tablero.png"
PIE="$CACHE/arte-pie.png"
ARTE="$CACHE/arte.jpg"
TMP="$CACHE/tablero-nuevo"
CAB="$CACHE/tablero-cabeceras.txt"
REG="$CACHE/registro.txt"
PIDF="$CACHE/tablero.pid"
ACTIVO="$CACHE/tablero.activo"
UPSTART=/etc/upstart/tablero-spacio.conf
AUTO="$DIR/config/koreader.auto"
KOREADER=/mnt/us/koreader/koreader.sh
# La computadora (Ronda 7): en /var/tmp (tmpfs), no en /mnt/us. TABLERO_TMP y TABLERO_UDC solo los cambian las pruebas.
USB_DIR=${TABLERO_TMP:-/var/tmp}
# Las fuentes de energía del núcleo (enchufado). TABLERO_FUENTES solo lo cambian las pruebas.
FUENTES=${TABLERO_FUENTES:-/sys/class/power_supply}
USB_UDC=${TABLERO_UDC:-/sys/class/udc}
USB_ESTADO="$USB_DIR/tablero-usb"
USB_CERRO="$USB_DIR/tablero-usb-cerro"
USB_OIDO="$USB_DIR/tablero-usb-oido.pid"
mkdir -p "$CACHE" 2>/dev/null

# ── Configuración: se LEE línea por línea (nunca se ejecuta el archivo) ──
leer() {
	[ -f "$CONF" ] || return 0
	sed -n "s/^$1=//p" "$CONF" | tail -n 1 | tr -d '\r"'"'"' '
}
numero() { case "$1" in ''|*[!0-9]*) echo "$2" ;; *) echo "$1" ;; esac; }
cargar() {
	PUENTE=$(leer PUENTE)
	LLAVE=$(leer LLAVE)
	ANCHO=$(numero "$(leer ANCHO)" 758)
	ALTO=$(numero "$(leer ALTO)" 1024)
	TABLERO_MIN=$(numero "$(leer TABLERO_MIN)" 3)
	ARTE_MIN=$(numero "$(leer ARTE_MIN)" 5)
	ESPERA_WIFI=$(numero "$(leer ESPERA_WIFI)" 40)
	ESPERA_ARRANQUE=$(numero "$(leer ESPERA_ARRANQUE)" 25)
	elegir_ca
	FBINK=""
	for f in "$(leer FBINK)" /var/local/kmc/bin/fbink /mnt/us/koreader/fbink /mnt/us/libkh/bin/fbink /usr/bin/fbink; do
		[ -n "$f" ] && [ -x "$f" ] && { FBINK="$f"; break; }
	done
}

# ── Certificados (Kindle viejo, 2-dic-2026): el firmware 5.6.1.1 trae raíces viejas y su curl no confía en el Worker
# ni en el Hub. Se usa un paquete de certificados al día: el de CA= (si el archivo existe), el de KOReader o el
# config/cacert.pem que trae el paquete del Kindle viejo. Nunca -k ni --insecure.
# Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
# La raíz que le faltaba al Kindle viejo (Juan, 4-dic-2026: «no actualiza, código 000»). El Hub y el Worker (Cloudflare,
# Google Trust Services) mandan su cadena hasta «GTS Root R1 firmada por GlobalSign Root CA». El curl de un Kindle viejo
# (OpenSSL sin «alternative chains») sigue esa cadena y necesita GlobalSign Root CA, que ya no está en los paquetes de
# Mozilla de hoy (ni en el de KOReader ni en cacert.pem): no confía y curl da 000. Se agrega solo esta raíz pública, tal
# cual, al paquete elegido. SHA-256 EB:D4:10:40:E4:BB:3E:C7:42:C9:E3:81:D3:1E:F2:A4:1A:48:B6:68:5C:96:E7:CE:F3:C1:DF:6C:D4:33:1C:99,
# vence el 28-ene-2028. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
raiz_globalsign() {
	cat <<'PEM'
-----BEGIN CERTIFICATE-----
MIIDdTCCAl2gAwIBAgILBAAAAAABFUtaw5QwDQYJKoZIhvcNAQEFBQAwVzELMAkG
A1UEBhMCQkUxGTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2ExEDAOBgNVBAsTB1Jv
b3QgQ0ExGzAZBgNVBAMTEkdsb2JhbFNpZ24gUm9vdCBDQTAeFw05ODA5MDExMjAw
MDBaFw0yODAxMjgxMjAwMDBaMFcxCzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9i
YWxTaWduIG52LXNhMRAwDgYDVQQLEwdSb290IENBMRswGQYDVQQDExJHbG9iYWxT
aWduIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDaDuaZ
jc6j40+Kfvvxi4Mla+pIH/EqsLmVEQS98GPR4mdmzxzdzxtIK+6NiY6arymAZavp
xy0Sy6scTHAHoT0KMM0VjU/43dSMUBUc71DuxC73/OlS8pF94G3VNTCOXkNz8kHp
1Wrjsok6Vjk4bwY8iGlbKk3Fp1S4bInMm/k8yuX9ifUSPJJ4ltbcdG6TRGHRjcdG
snUOhugZitVtbNV4FpWi6cgKOOvyJBNPc1STE4U6G7weNLWLBYy5d4ux2x8gkasJ
U26Qzns3dLlwR5EiUWMWea6xrkEmCMgZK9FGqkjWZCrXgzT/LCrBbBlDSgeF59N8
9iFo7+ryUp9/k5DPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8E
BTADAQH/MB0GA1UdDgQWBBRge2YaRQ2XyolQL30EzTSo//z9SzANBgkqhkiG9w0B
AQUFAAOCAQEA1nPnfE920I2/7LqivjTFKDK1fPxsnCwrvQmeU79rXqoRSLblCKOz
yj1hTdNGCbM+w6DjY1Ub8rrvrTnhQ7k4o+YviiY776BQVvnGCv04zcQLcFGUl5gE
38NflNUVyRRBnMRddWQVDf9VMOyGj/8N7yy5Y0b2qvzfvGn9LhJIZJrglfCm7ymP
AbEVtQwdpf5pLGkkeB6zpxxxYu7KyJesF12KwvhHhm4qxFYxldBniYUr+WymXUad
DKqC5JlR3XC321Y9YeRq4VzW9v493kHMB65jUr9TU/Qr6cf9tveCX4XSQRjbgbME
HMUfpIBvFSDJ3gyICh3WZlXi/EjJKSZp4A==
-----END CERTIFICATE-----
PEM
}
elegir_ca() {
	CA=""; CA_ORIGEN=""
	for c in "$(leer CA)" "$RAIZ/koreader/data/ca-bundle.crt" "$DIR/config/cacert.pem"; do
		[ -n "$c" ] && [ -s "$c" ] && { CA_ORIGEN="$c"; break; }
	done
	[ -n "$CA_ORIGEN" ] || return 0   # sin paquete: el del sistema (que todavía trae GlobalSign Root CA)
	CA="$CA_ORIGEN"
	# cache/ca-spacio.pem = el paquete elegido + raiz_globalsign; se rehace si falta o si cambió el paquete o este archivo.
	J="$DIR/cache/ca-spacio.pem"
	if [ ! -s "$J" ] || [ "$CA_ORIGEN" -nt "$J" ] || [ "$DIR/bin/tablero.sh" -nt "$J" ]; then
		mkdir -p "$DIR/cache" 2>/dev/null
		{ cat "$CA_ORIGEN"; echo; raiz_globalsign; } > "$J.tmp" 2>/dev/null && mv "$J.tmp" "$J"
	fi
	grep -q "BEGIN CERTIFICATE" "$J" 2>/dev/null && CA="$J"
}
# Por qué no se pudo bajar, en palabras: con -w '%{http_code}' curl dice 000 en toda falla de red, que no dice nada.
# $1 = lo que devolvió curl, $2 = el código HTTP. Con un error de certificado, si el año del Kindle es de antes de 2026,
# la causa es la fecha (un certificado «todavía no vale»). Nunca dice «código 000» (Juan, 5-dic-2026: lo veía en los dos
# Kindle y no dice nada): dice la causa y, entre paréntesis, el número del error de curl para el registro.
porque() {
	case "$1" in
		0) echo "código $2" ;;
		6) echo "no se encuentra el servidor: revisa el wifi (error 6 de curl)" ;;
		7) echo "no se pudo conectar con el servidor (error 7 de curl)" ;;
		28) echo "el servidor tardó demasiado (error 28 de curl)" ;;
		35) echo "falló la conexión segura (error 35 de curl)" ;;
		51|58|60|77)
			if [ "$(date +%Y)" -lt 2026 ] 2>/dev/null; then echo "la fecha del Kindle está mal ($(date +%Y-%m-%d)): corrígela y prueba otra vez (error $1 de curl)"
			else echo "el Kindle no confía en el certificado del servidor (error $1 de curl)"; fi ;;
		*) if [ "${2:-000}" = "000" ]; then echo "no hubo respuesta del servidor (error $1 de curl)"; else echo "código $2, error $1 de curl"; fi ;;
	esac
}
# Toda bajada por https pasa por aquí (con el paquete de certificados, si hay).
traer() {
	if [ -n "$CA" ]; then curl --cacert "$CA" "$@"; else curl "$@"; fi
}

anotar() {
	echo "$(date '+%Y-%m-%d %H:%M:%S') tablero: $*" >> "$REG"
	if [ "$(wc -c < "$REG")" -gt 100000 ]; then tail -n 200 "$REG" > "$REG.tmp" && mv "$REG.tmp" "$REG"; fi
}
# SILENCIO=1 (lo usa el complemento de KOReader): solo al registro, sin escribir con eips encima de KOReader.
aviso() { if [ -z "$SILENCIO" ]; then eips 1 37 "                                                  " >/dev/null 2>&1; eips 1 37 "$1" >/dev/null 2>&1; fi; anotar "$1"; }

# ── KOReader como pantalla por defecto ──
koreader_corre() { pidof reader.lua >/dev/null 2>&1; }
auto_koreader() { [ -f "$AUTO" ] && [ -x "$KOREADER" ]; }
# Como el botón «Start KOReader» de su extensión de KUAL (platform/kindle/extensions/koreader/menu.json).
# PROBAR EN EL KINDLE: que arranque bien lanzado desde aquí (en segundo plano, con el sistema del Kindle prendido).
lanzar_koreader() {
	anotar "abro KOReader"
	ota_lanzado
	( cd /mnt/us/koreader && nohup "$KOREADER" --kual >/dev/null 2>&1 & )
}

llave_ok() { echo "$LLAVE" | grep -Eq '^kdl_[a-f0-9]{64}$'; }
estado_powerd() { lipc-get-prop com.lab126.powerd status 2>/dev/null; }
# El cargador puesto (Juan, 2-dic-2026: «aunque esté conectado… se bloquea la pantalla»): cargando («Charging: Yes» de
# powerd) o lleno con el cable todavía puesto (lleno, powerd dice «Charging: No» y el Kindle se dormía). Lo segundo lo
# dice el núcleo: un cargador USB o de pared «online», o la batería en Charging, Full o «Not charging»; lo mismo que mira
# Comun.enchufado() del complemento de KOReader. Es la única que pregunta por el cargador (hay un check).
# PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno.
enchufado() {
	estado_powerd | grep -q "Charging: Yes" && return 0
	for ENCH_F in "$FUENTES"/*; do
		[ -d "$ENCH_F" ] || continue
		case "$(cat "$ENCH_F/status" 2>/dev/null)" in Charging|Full|"Not charging") return 0 ;; esac
		case "$(cat "$ENCH_F/type" 2>/dev/null)" in USB*|Mains) [ "$(cat "$ENCH_F/online" 2>/dev/null)" = "1" ] && return 0 ;; esac
	done
	return 1
}
# La versión OTA instalada del complemento (Juan, 2-dic-2026: el Hub comprueba que cada cambio llegó a los dos Kindle);
# solo dígitos, vacía si no hay (entonces no va el encabezado X-Kindle-Version).
version_tablero() { sed -n 's/.*version *= *\([0-9][0-9]*\).*/\1/p' "$RAIZ/koreader/plugins/tablero.koplugin/tablero_version.lua" 2>/dev/null | head -n 1; }
bateria() { numero "$(lipc-get-prop com.lab126.powerd battLevel 2>/dev/null)" ""; }
# ¿Hay red? (Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que no tiene internet»). Con KOReader
# abierto, lo que dice el sistema del Kindle (cmState) no siempre es lo que ve KOReader, que mira la tarjeta de red. Basta
# una de tres: cmState CONNECTED, KOReader dice que está conectado (OTA_KO_RED=1, lo pone «Buscar actualización») o el
# núcleo tiene una ruta por defecto (/proc/net/route). Igual nunca se decide «sin wifi» sin probar: ver ota_buscar.
wifi_listo() {
	lipc-get-prop com.lab126.wifid cmState 2>/dev/null | grep -q CONNECTED && return 0
	[ "$OTA_KO_RED" = "1" ] && return 0
	ruta_red
}
ruta_red() { awk 'NR > 1 && $2 == "00000000" { si = 1 } END { exit !si }' "${TABLERO_RUTAS:-/proc/net/route}" 2>/dev/null; }
# Cómo ve la red este Kindle, en una línea corta: va al registro y, por el complemento, al Hub (cache/ota/red.txt).
red_estado() {
	RED_CM=$(lipc-get-prop com.lab126.wifid cmState 2>/dev/null | tr 'A-Z' 'a-z' | tr -cd 'a-z_' | cut -c1-12)
	RED_KO=no; [ "$OTA_KO_RED" = "1" ] && RED_KO=si
	RED_RUTA=no; ruta_red && RED_RUTA=si
	echo "cm=${RED_CM:-nada} ko=$RED_KO ruta=$RED_RUTA"
}
# Espera el wifi sin prenderlo ni apagarlo (enchufado, el Kindle lo deja prendido).
esperar_wifi() {
	n=0
	while [ "$n" -lt "$ESPERA_WIFI" ]; do wifi_listo && return 0; sleep 1; n=$((n + 1)); done
	return 1
}
es_png() { [ "$(head -c 8 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "89504e470d0a1a0a" ]; }
es_jpg() { [ "$(head -c 3 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "ffd8ff" ]; }
# Un encabezado de la respuesta (sin mirar mayúsculas: por HTTP/2 llegan en minúsculas).
cabecera() { grep -i "^x-$1:" "$CAB" 2>/dev/null | tail -n 1 | sed 's/^[^:]*: *//' | tr -d '\r'; }
# Los minutos que manda el Hub (Ajustes) mandan sobre los del archivo.
minutos_del_hub() {
	t=$(numero "$(cabecera Rotar-Tablero | tr -d ' ')" ""); a=$(numero "$(cabecera Rotar-Arte | tr -d ' ')" "")
	[ -n "$t" ] && [ "$t" -ge 1 ] && TABLERO_MIN=$t
	[ -n "$a" ] && [ "$a" -ge 1 ] && ARTE_MIN=$a
}

# ── ¿El cable es de una computadora o de un cargador? (Ronda 7) ──
# El USB del Kindle reconocido por una computadora. PROBAR EN EL KINDLE: que el Paperwhite 2 (kernel 3.0) tenga esta carpeta.
usb_udc() {
	for f in "$USB_UDC"/*/state; do
		[ -r "$f" ] && grep -qi '^configured' "$f" 2>/dev/null && return 0
	done
	return 1
}
usb_pc() { [ -f "$USB_ESTADO" ] || usb_udc; }
# En segundo plano: lo que dice el sistema del Kindle de su USB. PROBAR EN EL KINDLE: los nombres de los eventos de
# com.lab126.hal (KOReader los llama «plugged in to host»; usbConfigured puede no existir: entonces nunca llega).
usb_oir() {
	while :; do
		lipc-wait-event -m -s 0 com.lab126.hal usbPlugIn,usbPlugOut,usbConfigured,usbUnconfigured 2>/dev/null | while read -r ev resto; do
			case "$ev" in
				usbPlugIn|usbConfigured) echo "pc $(date +%s) $ev" > "$USB_ESTADO" ;;
				usbPlugOut|usbUnconfigured) rm -f "$USB_ESTADO" ;;
			esac
		done
		sleep 10
	done
}
usb_parar() {
	[ -f "$USB_OIDO" ] && kill "$(cat "$USB_OIDO")" 2>/dev/null
	rm -f "$USB_OIDO"
	pkill -f 'lipc-wait-event -m -s 0 com.lab126.hal' >/dev/null 2>&1
}
usb_empezar() {
	usb_parar
	usb_oir &
	echo $! > "$USB_OIDO"
}
# Una vuelta del vigilante ($1 = 1 si carga). Devuelve 1 si en esta vuelta no se hace nada más:
# · con la computadora conectada (KOReader lo cierra el complemento; aquí no se toca /mnt/us, que está prestado);
# · al desconectarla, si KOReader se cerró por ella: se abre otra vez el tablero.
USB_DIJO=""
usb_turno() {
	[ "$1" = "0" ] && [ "$CARGA_ANTES" = "1" ] && rm -f "$USB_ESTADO"   # se desenchufó: ya no hay computadora
	if usb_pc; then
		if [ -z "$USB_DIJO" ]; then USB_DIJO=$(date +%s); anotar "usb: computadora conectada ($(cut -c1-40 "$USB_ESTADO" 2>/dev/null || echo udc))"; fi
		# KOReader se cerró y el Kindle no entró solo a su modo USB (/mnt/us sigue aquí): que Juan vuelva a conectar el cable.
		# PROBAR EN EL KINDLE: si al soltar volumd el Kindle entra solo al modo USB (entonces esto no sale nunca).
		if [ -f "$USB_CERRO" ] && ! koreader_corre && [ -d "$DIR/config" ] && [ $(( $(date +%s) - USB_DIJO )) -ge 25 ] && [ "$USB_DIJO" != "dicho" ]; then
			aviso "Para pasar archivos: desconecta el cable y vuelve a conectarlo."
			USB_DIJO="dicho"
		fi
		PRIMERA=0; CARGA_ANTES=$1
		return 1
	fi
	USB_DIJO=""
	if [ -f "$USB_CERRO" ]; then
		[ -d "$DIR/config" ] || { PRIMERA=0; CARGA_ANTES=$1; return 1; }   # /mnt/us todavía no vuelve
		rm -f "$USB_CERRO"
		anotar "usb: se desconectó la computadora; abro otra vez el tablero"
		koreader_corre || lanzar_koreader
		PRIMERA=0; CARGA_ANTES=$1
		return 1
	fi
	return 0
}

# ── Mientras carga: no dormirse (y avisarle a pantalla.sh que no pinte encima) ──
no_dormir() {
	lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1
	echo $$ > "$ACTIVO"
}
dejar_dormir() {
	lipc-set-prop com.lab126.powerd preventScreenSaver 0 >/dev/null 2>&1
	rm -f "$ACTIVO"
}

# ── Bajar del Worker. La llave va SOLO en el encabezado. ──
pedir() {   # $1 = ruta del Worker («» o «arte»), $2 = archivo de salida, $3 = vista (opcional)
	if [ -z "$PUENTE" ] || ! llave_ok; then anotar "falta PUENTE o LLAVE en config/pantalla.conf"; return 2; fi
	rm -f "$TMP" "$CAB"
	set -- "$1" "$2" "$3" -s -m 110 --connect-timeout 30 -o "$TMP" -D "$CAB" -w '%{http_code}' -H "X-Kindle-Llave: $LLAVE" -H "X-Kindle-Bateria: $(bateria)" -H "X-Kindle-Cargando: 1"
	RUTA=$1; SALIDA=$2; VISTA=$3; shift 3
	[ -n "$VISTA" ] && set -- "$@" -H "X-Kindle-Vista: $VISTA"
	VER=$(version_tablero); [ -n "$VER" ] && set -- "$@" -H "X-Kindle-Version: $VER"
	CODIGO=$(traer "$@" "${PUENTE}${RUTA}?ancho=${ANCHO}&alto=${ALTO}" 2>>"$REG"); RC=$?
	case "$CODIGO" in
		200) es_png "$TMP" || { anotar "lo que bajó de ${RUTA:-tablero} no es un PNG"; return 1; }
			mv "$TMP" "$SALIDA"; minutos_del_hub; return 0 ;;
		204) minutos_del_hub; anotar "${RUTA:-tablero}: nada que mostrar todavía"; return 3 ;;
		401) anotar "la llave no sirve (revocada o mal copiada): crea otra en Ajustes → Kindle"; return 2 ;;
		*) anotar "${RUTA:-tablero}: no se pudo bajar ($(porque "$RC" "$CODIGO"))"; return 1 ;;
	esac
}
mostrar_tablero() {
	koreader_corre && return 1   # KOReader manda: no se pinta encima
	pedir "" "$TAB" tablero || [ -f "$TAB" ] || return 1
	eips -f -g "$TAB" >/dev/null 2>&1
}
# La obra: el pie (PNG del Hub) a pantalla completa y encima la imagen del museo, centrada a la derecha del pie.
mostrar_arte() {
	koreader_corre && return 1
	pedir "arte" "$PIE" || return 1
	URL=$(cabecera Arte-Url | tr -d ' '); RESPALDO=$(cabecera Arte-Respaldo | tr -d ' ')
	# 29-nov: el museo le niega la obra al Kindle (403, «IIIF allowlist»). La obra ya viene lista desde el Hub: girada, en
	# 16 grises con tramado y con su pie, a pantalla completa (hub.spacioam.com/arte/<id>.png). Sin llave y sin FBInk.
	case "$URL" in https://hub.spacioam.com/arte/*.png)
		rm -f "$ARTE.png"
		traer -s -L -m 90 --connect-timeout 30 -o "$ARTE.png" "$URL" 2>>"$REG"
		es_png "$ARTE.png" || { anotar "no se pudo bajar la obra del Hub"; return 1; }
		eips -f -g "$ARTE.png" >/dev/null 2>&1
		anotar "arte: $(cabecera Arte-Titulo | cut -c1-80)"
		return 0 ;;
	esac
	[ -n "$FBINK" ] || { anotar "sin FBInk no hay Arte (instala KOReader o pon FBINK= en pantalla.conf)"; return 1; }
	case "$URL" in https://www.artic.edu/iiif/2/*) ;; *) anotar "la dirección de la obra no es del museo"; return 1 ;; esac
	rm -f "$ARTE"
	# Sin llave: al museo no va ningún encabezado nuestro.
	traer -s -L -m 60 --connect-timeout 20 -o "$ARTE" "$URL" 2>>"$REG"
	if ! es_jpg "$ARTE"; then
		anotar "el museo no dio la obra en gris; pruebo el respaldo"   # PROBAR EN EL KINDLE: que AIC acepte /90/gray.jpg
		case "$RESPALDO" in https://www.artic.edu/iiif/2/*) traer -s -L -m 60 --connect-timeout 20 -o "$ARTE" "$RESPALDO" 2>>"$REG" ;; esac
		es_jpg "$ARTE" || { anotar "no se pudo bajar la obra"; return 1; }
	fi
	eips -f -g "$PIE" >/dev/null 2>&1
	# PROBAR EN EL KINDLE: opciones de FBInk -g (file, halign, valign, x, dither) y -f (refresco completo).
	"$FBINK" -q -f -g file="$ARTE",halign=CENTER,valign=CENTER,x=26,dither >/dev/null 2>&1 \
		|| "$FBINK" -q -f -g file="$ARTE",halign=CENTER,valign=CENTER,x=26 >/dev/null 2>&1
	anotar "arte: $(cabecera Arte-Titulo | cut -c1-80)"
	return 0
}
# Espera $1 segundos o hasta que desconecten el cargador. Si el Kindle igual se va a suspender, programa su reloj
# interno para despertar a tiempo (como pantalla.sh).
esperar_enchufado() {
	fin=$(( $(date +%s) + $1 ))
	while [ "$(date +%s)" -lt "$fin" ]; do
		enchufado || return 1
		koreader_corre && return 1
		quedan=$(( fin - $(date +%s) )); [ "$quedan" -gt 15 ] && quedan=15
		[ "$quedan" -lt 1 ] && quedan=1
		EV=$(lipc-wait-event -s "$quedan" com.lab126.powerd readyToSuspend 2>/dev/null)
		case "$EV" in
			readyToSuspend*)
				r=$(( fin - $(date +%s) )); [ "$r" -lt 10 ] && r=10
				lipc-set-prop -i com.lab126.powerd rtcWakeup "$r" >/dev/null 2>&1 ;;
		esac
	done
	return 0
}
vigilar() {
	cargar
	echo $$ > "$PIDF"
	trap 'dejar_dormir; usb_parar; rm -f "$PIDF"; exit 0' TERM INT
	anotar "vigilando (tablero $TABLERO_MIN min, arte $ARTE_MIN min, FBInk: ${FBINK:-no})"
	ACT=0
	PRIMERA=1
	CARGA_ANTES=0
	mkdir -p "$OTA"; rm -f "$OTA/releer"   # este vigilante ya corre el tablero.sh de ahora
	usb_empezar
	if [ -n "$DESDE_OTA" ]; then   # vuelve a arrancar tras una actualización: no es un encendido ni un cargador nuevo
		PRIMERA=0; OTA_PRENDIDO=0; enchufado && { CARGA_ANTES=1; OTA_CARGA=1; }
	fi
	while :; do
		C=0; enchufado && C=1
		usb_turno "$C" || { sleep 5; continue; }
		ota_turno "$C"
		if koreader_corre; then
			# KOReader abierto: el complemento hace la rotación y no deja dormir mientras carga. Aquí nada.
			[ "$ACT" = "1" ] && { rm -f "$ACTIVO"; ACT=0; }
			PRIMERA=0; CARGA_ANTES=$C
			sleep 30
			continue
		fi
		if auto_koreader; then
			# Al prender el Kindle (la primera vuelta) y al conectar el cargador (de no cargar a cargar): abre KOReader.
			# Si Juan sale de KOReader a propósito, no se vuelve a abrir hasta el próximo cargador o encendido.
			if [ "$PRIMERA" = "1" ] || { [ "$C" = "1" ] && [ "$CARGA_ANTES" = "0" ]; }; then
				[ "$PRIMERA" = "1" ] && sleep "$ESPERA_ARRANQUE"
				# Un cable recién conectado: la computadora tarda en reconocer al Kindle. Si es una computadora, no se abre
				# KOReader (el Kindle tiene que poder prestarle /mnt/us).
				if [ "$PRIMERA" = "0" ]; then sleep 8; usb_pc && { anotar "usb: es una computadora, no abro KOReader"; CARGA_ANTES=$C; continue; }; fi
				[ "$ACT" = "1" ] && { dejar_dormir; ACT=0; }
				koreader_corre || lanzar_koreader
				PRIMERA=0; CARGA_ANTES=$C
				sleep 60
				continue
			fi
			PRIMERA=0; CARGA_ANTES=$C
			sleep 30
			continue
		fi
		PRIMERA=0; CARGA_ANTES=$C
		if enchufado; then
			if [ "$ACT" = "0" ]; then no_dormir; ACT=1; anotar "enchufado: no se duerme"; fi
			esperar_wifi || anotar "sin wifi: se queda lo último"
			mostrar_tablero
			esperar_enchufado $(( TABLERO_MIN * 60 )) || continue
			if mostrar_arte; then esperar_enchufado $(( ARTE_MIN * 60 )) || continue; fi
		else
			if [ "$ACT" = "1" ]; then dejar_dormir; ACT=0; anotar "con batería: vuelve lo de siempre"; fi
			# PROBAR EN EL KINDLE: no hay evento confirmado de «cargador conectado»; se mira cada 30 s (dormido no corre).
			sleep 30
		fi
	done
}
# ── Actualización automática (Kindle) ──
# Quien revisa la firma (RSA-3072 con la llave pública del complemento), que la versión sea MAYOR que cualquiera ya
# instalada, el sha256 de cada archivo y que cada ruta sea de la lista, hace el respaldo e instala es tablero_ota.lua en el
# LuaJIT de KOReader: el de la versión que YA está instalada, nunca el que recién bajó. Al Hub no va ninguna llave.
# La versión nueva queda «pendiente» hasta que el complemento confirma que arrancó; si no, vuelve sola a la anterior.
KO_DIR="$RAIZ/koreader"
PLUG="$KO_DIR/plugins/tablero.koplugin"
OTA="$CACHE/ota"
OTA_BASE="https://hub.spacioam.com/kindle/ota/"
OTA_ESTADO="$DIR/config/ota.estado"
OTA_CADA=3600        # cada hora (Juan, 30-nov: «¿las actualizaciones no pueden ser automáticas?»; antes una vez al día)
OTA_PRUEBA=180       # segundos que tiene un KOReader nuevo para confirmar la versión nueva
OTA_PRENDIDO=1
OTA_CARGA=0
OTA_DESDE=""
OTA_LANZO=""

# $1 = la carpeta del tablero_ota.lua que se corre (la instalada o la del respaldo); lo demás, NOMBRE=valor para el Lua.
# PROBAR EN EL KINDLE: que el luajit de KOReader corra así, fuera de KOReader (koreader.sh lo usa igual: ./reader.lua).
ota_lua() {
	d=$1; shift
	if [ ! -x "$KO_DIR/luajit" ] || [ ! -f "$d/tablero_ota.lua" ]; then echo "error falta KOReader o su complemento"; return 1; fi
	( cd "$KO_DIR" && env OTA_RAIZ="$RAIZ" "$@" ./luajit -e "package.path='$d/?.lua;'..package.path; os.exit(require('tablero_ota').cli())" ) 2>>"$REG"
}
ota_dato() { sed -n "s/^$1=//p" "$OTA_ESTADO" 2>/dev/null | tail -n 1 | tr -cd '0-9'; }
ota_resultado() {
	echo "$*" > "$OTA/resultado.nuevo" && mv "$OTA/resultado.nuevo" "$OTA/resultado"
	anotar "actualización: $*"
}
# Una búsqueda a la vez (el vigilante y el botón). Un candado de más de 15 min es de una búsqueda que se cortó.
ota_candado() {
	mkdir -p "$OTA"
	mkdir "$OTA/candado" 2>/dev/null && return 0
	t=$(date -r "$OTA/candado" +%s 2>/dev/null || echo 0)
	if [ $(( $(date +%s) - t )) -gt 900 ]; then rmdir "$OTA/candado" 2>/dev/null; mkdir "$OTA/candado" 2>/dev/null && return 0; fi
	return 1
}
# Lo que bajó el complemento de KOReader para esta búsqueda (Ota.prebajar, con LuaSec: la misma red que trae el tablero).
# Si es de hace menos de 15 min se usa antes que curl: en los dos Kindle de la casa curl fallaba y KOReader no (Juan,
# 5-dic-2026). Igual pasa por la firma, el sha256 y la versión (tablero_ota.lua): bajado por quien sea, se revisa igual.
OTA_KO="$OTA/ko"
ko_fresco() {
	[ -s "$OTA_KO/$1" ] || return 1
	t=$(date -r "$OTA_KO/$1" +%s 2>/dev/null || echo 0)
	[ $(( $(date +%s) - t )) -le 900 ]
}
ota_bajar() {   # $1 = archivo del Hub, $2 = destino, $3 = tamaño máximo
	rm -f "$2"; RC=0; CODIGO=""
	n=${1%%\?*}
	if ko_fresco "$n" && [ "$(wc -c < "$OTA_KO/$n")" -le "$3" ] && cp "$OTA_KO/$n" "$2" 2>/dev/null; then OTA_POR=ko; return 0; fi
	OTA_POR=curl
	CODIGO=$(traer -s -L -m 300 --connect-timeout 30 --max-filesize "$3" -o "$2" -w '%{http_code}' "${OTA_BASE}$1" 2>>"$REG"); RC=$?
	[ "$CODIGO" = "200" ] && [ -f "$2" ] && [ "$(wc -c < "$2")" -le "$3" ]
}
# La red en esta búsqueda, para el Hub (el complemento la manda en X-Kindle-Diag): cmState, KOReader, ruta y curl.
ota_red() { echo "$(red_estado) por=${OTA_POR:-nada} curl=${RC:-0}" > "$OTA/red.txt" 2>/dev/null; }
ota_buscar() {
	date +%s > "$OTA/ultima"
	SIN_WIFI=""
	if ! ko_fresco tablero.txt && ! esperar_wifi; then SIN_WIFI=1; anotar "actualización: no veo el wifi ($(red_estado)); pruebo igual"; fi
	if ! ota_bajar "tablero.txt?t=$(date +%s)" "$OTA/tablero.txt" 65536; then
		ota_red
		# «sin wifi» solo si de verdad no hay red: no se ve el wifi Y curl no encontró ni alcanzó el servidor.
		if [ -n "$SIN_WIFI" ] && { [ "$RC" = "6" ] || [ "$RC" = "7" ]; }; then ota_resultado "error sin wifi"
		else ota_resultado "error no se pudo bajar el aviso de versión ($(porque "$RC" "$CODIGO"))"; fi
		return 1
	fi
	R=$(ota_lua "$PLUG" OTA_ORDEN=revisar OTA_MANIFIESTO="$OTA/tablero.txt")
	case "$R" in
		"nueva "*) ;;
		"igual "*) ota_red; ota_resultado "$R"; return 0 ;;
		*) ota_red; ota_resultado "${R:-error no se pudo revisar el aviso}"; return 1 ;;
	esac
	set -- $R
	V=$2; PAQ=$3; TAM=$4
	case "$PAQ" in tablero-[0-9]*.paq) ;; *) ota_resultado "error nombre de paquete raro"; return 1 ;; esac
	case "$TAM" in ''|*[!0-9]*) ota_resultado "error tamaño raro"; return 1 ;; esac
	ota_bajar "$PAQ" "$OTA/paquete" "$TAM" || { ota_red; rm -f "$OTA/paquete"; ota_resultado "error no se pudo bajar la versión $V ($(porque "$RC" "$CODIGO"))"; return 1; }
	ota_red
	KP=$(pidof reader.lua 2>/dev/null | cut -d' ' -f1)
	R=$(ota_lua "$PLUG" OTA_ORDEN=instalar OTA_MANIFIESTO="$OTA/tablero.txt" OTA_PAQUETE="$OTA/paquete" OTA_KO_PID="$KP")
	rm -f "$OTA/paquete"
	case "$R" in "instalada "*) ;; *) ota_resultado "${R:-error no se pudo instalar}"; return 1 ;; esac
	# El tablero.sh nuevo tiene que arrancar; si no, se vuelve atrás ya (con el código del respaldo).
	if [ "$(SILENCIO=1 sh "$DIR/bin/tablero.sh" ota_salud 2>/dev/null)" != "salud ok" ]; then
		ota_volver "el tablero.sh de la versión $V no arranca"
		ota_resultado "error la versión $V no arrancó: volví a la anterior"; return 1
	fi
	rm -f "$OTA/lanzadas"
	echo "$V" > "$OTA/reiniciar"   # el complemento reinicia KOReader (si está abierto) cuando no hay un libro abierto
	echo 1 > "$OTA/releer"         # el vigilante vuelve a arrancar con el tablero.sh nuevo
	reiniciar_pantalla
	ota_resultado "instalada $V"
	return 0
}
ota_actualizar() {
	ota_candado || { anotar "actualización: ya hay una búsqueda en curso"; return 3; }
	ota_buscar; rc=$?
	rmdir "$OTA/candado" 2>/dev/null
	return $rc
}
# Vuelve a la versión anterior con el tablero_ota.lua DEL RESPALDO (el que sí arrancaba).
ota_volver() {
	R=$(ota_lua "$OTA/respaldo/tablero.koplugin" OTA_ORDEN=volver OTA_MOTIVO="$1")
	anotar "vuelta atrás ($1): $R"
	rm -f "$OTA/lanzadas" "$OTA/reiniciar"
	echo 1 > "$OTA/releer"
	OTA_DESDE=""; OTA_LANZO=""
	case "$R" in "vuelta "*) return 0 ;; esac
	sed -i '/^pendiente=/d' "$OTA_ESTADO" 2>/dev/null   # no hay a qué volver: se deja de esperar la confirmación
	return 1
}
# pantalla.sh nuevo: su vigilante se vuelve a lanzar (si lo maneja upstart, upstart lo relanza solo).
reiniciar_pantalla() {
	P="$CACHE/vigilar.pid"
	if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then
		kill "$(cat "$P")" 2>/dev/null; rm -f "$P"
		[ -f /etc/upstart/pantalla-spacio.conf ] || nohup "$DIR/bin/pantalla.sh" vigilar >/dev/null 2>&1 &
	fi
}
ota_lanzado() {
	[ -n "$(ota_dato pendiente)" ] || return 0
	echo $(( $(cat "$OTA/lanzadas" 2>/dev/null || echo 0) + 1 )) > "$OTA/lanzadas"
	OTA_LANZO=$(date +%s)
}
# La versión pendiente se confirma cuando el complemento arranca. Si un KOReader nuevo (no el que estaba abierto al
# instalar) lleva OTA_PRUEBA segundos sin confirmar, o KOReader no se queda abierto dos veces, vuelve a la anterior.
ota_cuidar() {
	if [ ! -f "$PLUG/tablero_ota.lua" ] && [ -f "$OTA/respaldo/tablero.koplugin/tablero_ota.lua" ]; then ota_volver "faltaba el complemento"; return 0; fi
	P=$(ota_dato pendiente)
	[ -n "$P" ] || { OTA_DESDE=""; return 0; }
	KP=$(pidof reader.lua 2>/dev/null | cut -d' ' -f1)
	if [ -n "$KP" ] && [ "$KP" != "$(ota_dato ko_pid)" ]; then
		[ -n "$OTA_DESDE" ] || OTA_DESDE=$(date +%s)
		[ $(( $(date +%s) - OTA_DESDE )) -ge "$OTA_PRUEBA" ] || return 0
		# El KOReader abierto tiene la versión mala: se cierra y se abre con la anterior. PROBAR EN EL KINDLE
		if ota_volver "KOReader no confirmó la versión $P"; then killall -TERM reader.lua 2>/dev/null; sleep 10; lanzar_koreader; fi
	elif [ -z "$KP" ] && [ -n "$OTA_LANZO" ] && [ $(( $(date +%s) - OTA_LANZO )) -ge 90 ]; then
		if [ "$(cat "$OTA/lanzadas" 2>/dev/null || echo 0)" -ge 2 ]; then
			ota_volver "KOReader no se queda abierto con la versión $P" && auto_koreader && lanzar_koreader
		else
			lanzar_koreader   # una vez más
		fi
	fi
	return 0
}
# En cada vuelta del vigilante: ¿toca buscar? Al prender (la vuelta después de abrir KOReader), al conectar el
# cargador y cada hora.
ota_turno() {
	if [ -f "$OTA/releer" ]; then
		rm -f "$OTA/releer"; anotar "vuelvo a arrancar con el tablero.sh de ahora"
		[ "$ACT" = "1" ] && dejar_dormir   # el que arranca decide de nuevo si carga
		export DESDE_OTA=1
		exec "$DIR/bin/tablero.sh" vigilar
	fi
	ota_cuidar
	[ "$PRIMERA" = "1" ] && return 0
	ahora=$(date +%s); ultima=$(cat "$OTA/ultima" 2>/dev/null | tr -cd '0-9'); [ -n "$ultima" ] || ultima=0
	toca=""
	[ "$OTA_PRENDIDO" = "1" ] && [ $(( ahora - ultima )) -ge 600 ] && toca="al prender"
	[ "$1" = "1" ] && [ "$OTA_CARGA" = "0" ] && toca="al cargar"
	[ $(( ahora - ultima )) -ge "$OTA_CADA" ] && toca="cada hora"
	OTA_PRENDIDO=0; OTA_CARGA=$1
	[ -n "$toca" ] || return 0
	anotar "busco actualización ($toca)"
	ota_actualizar >/dev/null 2>&1
	return 0
}

vivo() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

cargar
case "$1" in
	vigilar) vigilar ;;
	encender)
		# Sin llave también arranca si KOReader se abre solo (#1170 T2): ahí el tablero muestra el código para aprobar este
		# Kindle y guarda su llave; el vigilante abre KOReader y busca actualizaciones sin llave.
		if ! llave_ok && ! auto_koreader; then aviso "Falta la llave en config/pantalla.conf (README)."; exit 1; fi
		if vivo; then aviso "Tablero ya estaba encendido."; else
			nohup "$0" vigilar >/dev/null 2>&1 &
			aviso "Tablero encendido: se ve mientras el Kindle carga."
		fi ;;
	apagar)
		if vivo; then kill "$(cat "$PIDF")" 2>/dev/null; fi
		dejar_dormir; rm -f "$PIDF"; aviso "Tablero apagado." ;;
	actualizar)
		aviso "Buscando actualización del tablero…"
		ota_actualizar
		R=$(cat "$OTA/resultado" 2>/dev/null)
		case "$R" in
			"instalada "*) aviso "Tablero actualizado a la versión ${R#instalada }." ;;
			"igual "*) aviso "El tablero ya está al día (versión $(ota_dato version))." ;;
			*) aviso "No se pudo actualizar: ${R#error }" ;;
		esac ;;
	ota_salud) echo "salud ok" ;;
	ca)   # qué paquete de certificados usa (para las pruebas y para ver el problema del Kindle viejo)
		echo "ca ${CA_ORIGEN:-sistema}" ;;
	ca_usado)   # el archivo de certificados que de verdad se usa (el paquete + la raíz de GlobalSign)
		echo "ca_usado ${CA:-sistema}" ;;
	porque)   # para las pruebas: el texto de una falla de curl
		porque "$2" "$3" ;;
	red)   # para las pruebas y el registro: cómo ve la red este Kindle y si hay wifi para bajar
		W=no; wifi_listo && W=si
		echo "$(red_estado) wifi=$W" ;;
	instalar)
		# KUAL › Pantalla Spacio › Instalar el Tablero (Kindle viejo, firmware 5.6.1.1: ahí un .sh en documents no se ve
		# como libro). Corre el mismo libro «Instalar el Tablero» y dice en la pantalla cómo salió.
		LIBRO=""
		for l in "$RAIZ/documents/instalar-el-tablero.sh" "$DIR/instalar-el-tablero.sh"; do [ -f "$l" ] && { LIBRO="$l"; break; }; done
		if [ -z "$LIBRO" ]; then aviso "Falta documents/instalar-el-tablero.sh: cópialo del paquete."; exit 1; fi
		aviso "Instalando el Tablero (1 minuto)..."
		SALIDA=$(sh "$LIBRO" 2>&1)
		if echo "$SALIDA" | grep -q "^LISTO"; then
			aviso "Tablero instalado. KOReader se abre solo y muestra un código."
		else
			aviso "No se pudo: $(echo "$SALIDA" | grep -m 1 "^NO" | cut -c5-60)"
			[ -z "$SILENCIO" ] && eips 1 38 "$(echo "$SALIDA" | grep -m 1 -E "^(Copia|Escribe)" | cut -c1-50)" >/dev/null 2>&1
			exit 1
		fi ;;
	usb)   # para las pruebas y para ver qué cable hay: «computadora» o «cargador o nada»
		if usb_pc; then echo "computadora"; else echo "cargador o nada"; fi ;;
	usb_vuelta)   # una vuelta del vigilante con $2 = 1 si carga (las pruebas, con lipc de mentira)
		CARGA_ANTES=${3:-0}; PRIMERA=0
		if usb_turno "${2:-0}"; then echo "sigue"; else echo "espera"; fi ;;
	probar)
		aviso "Bajando el tablero…"
		if esperar_wifi && mostrar_tablero; then
			sleep 10
			if mostrar_arte; then sleep 15; fi
			aviso "Listo. Toca la pantalla para volver."
		else aviso "No se pudo: revisa el wifi y la llave (Estado)."; fi ;;
	estado)
		V="apagado"; vivo && V="encendido"
		C="no"; enchufado && C="sí"
		eips 1 33 "Tablero: $V · cargador: $C · batería $(bateria) %" >/dev/null 2>&1
		eips 1 34 "Tablero $TABLERO_MIN min · arte $ARTE_MIN min · FBInk: ${FBINK:-no}" >/dev/null 2>&1
		eips 1 35 "$(grep 'tablero:' "$REG" 2>/dev/null | tail -n 1 | cut -c1-60)" >/dev/null 2>&1
		eips 1 36 "Versión $(ota_dato version) · $(cut -c1-40 "$OTA/resultado" 2>/dev/null)" >/dev/null 2>&1
		U="cargador o nada"; usb_pc && U="computadora"
		eips 1 32 "Cable USB: $U" >/dev/null 2>&1 ;;
	arranque_si)
		mntroot rw && printf 'start on started lab126_gui\nstop on stopping lab126_gui\nrespawn\nexec %s vigilar\n' "$DIR/bin/tablero.sh" > "$UPSTART"; mntroot ro
		aviso "El tablero arrancará solo al prender el Kindle." ;;
	arranque_no)
		mntroot rw && rm -f "$UPSTART"; mntroot ro
		aviso "El tablero ya no arranca solo." ;;
	koreader_si)
		echo 1 > "$AUTO"; aviso "KOReader se abrirá al prender y al cargar." ;;
	koreader_no)
		rm -f "$AUTO"; aviso "KOReader ya no se abre solo." ;;
	*) echo "uso: tablero.sh encender|apagar|probar|estado|actualizar|instalar|arranque_si|arranque_no|koreader_si|koreader_no|vigilar" ;;
esac
FIN_TABLERO_SPACIO
    chmod +x "$EXT/bin/tablero.sh.nuevo"
    mv "$EXT/bin/tablero.sh.nuevo" "$EXT/bin/tablero.sh"
    cat > "$EXT/bin/pantalla.sh.nuevo" <<'FIN_PANTALLA_SPACIO'
#!/bin/sh
# Pantalla Spacio: pone en el Kindle dormido la pantalla de bloqueo que arma el Hub de Spacio AM (Mosaico, Familia o
# Solo fecha). Shell POSIX para el sh de busybox del Kindle (firmware 5.12), sin nada que instalar aparte: curl, eips y
# lipc ya vienen en el Kindle. La llave vive solo en config/pantalla.conf (en el Kindle, nunca en el repo) y viaja solo
# en el encabezado X-Kindle-Llave, nunca en la URL.
#   pantalla.sh encender | apagar | probar | modo <mosaico|familia|fecha|portada|apagado> | estado | arranque_si | arranque_no
#   pantalla.sh vigilar   (lo corre «encender» en segundo plano: espera a que el Kindle se duerma y renueva la imagen)

DIR=$(cd "$(dirname "$0")/.." && pwd)
RAIZ=$(cd "$DIR/../.." && pwd)
CONF="$DIR/config/pantalla.conf"
CACHE="$DIR/cache"
IMG="$CACHE/pantalla.png"
TMP="$CACHE/nueva.png"
CAB="$CACHE/cabeceras.txt"
REG="$CACHE/registro.txt"
PIDF="$CACHE/vigilar.pid"
LINKSS=/mnt/us/linkss/screensavers
UPSTART=/etc/upstart/pantalla-spacio.conf
# Las fuentes de energía del núcleo (enchufado). TABLERO_FUENTES solo lo cambian las pruebas.
FUENTES=${TABLERO_FUENTES:-/sys/class/power_supply}
mkdir -p "$CACHE"

# ── Configuración: se LEE línea por línea (nunca se ejecuta el archivo) ──
leer() {
	[ -f "$CONF" ] || return 0
	sed -n "s/^$1=//p" "$CONF" | tail -n 1 | tr -d '\r"'"'"' '
}
numero() { case "$1" in ''|*[!0-9]*) echo "$2" ;; *) echo "$1" ;; esac; }
cargar() {
	PUENTE=$(leer PUENTE)
	LLAVE=$(leer LLAVE)
	ANCHO=$(numero "$(leer ANCHO)" 758)
	ALTO=$(numero "$(leer ALTO)" 1024)
	CADA_BAT=$(numero "$(leer RENOVAR_BATERIA_MIN)" 30)
	CADA_CARGA=$(numero "$(leer RENOVAR_CARGANDO_MIN)" 1)
	ESPERA_WIFI=$(numero "$(leer ESPERA_WIFI)" 40)
	CAMINO=$(leer CAMINO); [ "$CAMINO" = "koreader" ] || CAMINO=kual
	elegir_ca
}
# Certificados (Kindle viejo, 2-dic-2026): los mismos que tablero.sh (CA= si existe, el de KOReader o config/cacert.pem).
# Nunca -k ni --insecure. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
# La raíz que le faltaba al Kindle viejo (Juan, 4-dic-2026: «no actualiza, código 000»). El Hub y el Worker (Cloudflare,
# Google Trust Services) mandan su cadena hasta «GTS Root R1 firmada por GlobalSign Root CA». El curl de un Kindle viejo
# (OpenSSL sin «alternative chains») sigue esa cadena y necesita GlobalSign Root CA, que ya no está en los paquetes de
# Mozilla de hoy (ni en el de KOReader ni en cacert.pem): no confía y curl da 000. Se agrega solo esta raíz pública, tal
# cual, al paquete elegido. SHA-256 EB:D4:10:40:E4:BB:3E:C7:42:C9:E3:81:D3:1E:F2:A4:1A:48:B6:68:5C:96:E7:CE:F3:C1:DF:6C:D4:33:1C:99,
# vence el 28-ene-2028. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
raiz_globalsign() {
	cat <<'PEM'
-----BEGIN CERTIFICATE-----
MIIDdTCCAl2gAwIBAgILBAAAAAABFUtaw5QwDQYJKoZIhvcNAQEFBQAwVzELMAkG
A1UEBhMCQkUxGTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2ExEDAOBgNVBAsTB1Jv
b3QgQ0ExGzAZBgNVBAMTEkdsb2JhbFNpZ24gUm9vdCBDQTAeFw05ODA5MDExMjAw
MDBaFw0yODAxMjgxMjAwMDBaMFcxCzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9i
YWxTaWduIG52LXNhMRAwDgYDVQQLEwdSb290IENBMRswGQYDVQQDExJHbG9iYWxT
aWduIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDaDuaZ
jc6j40+Kfvvxi4Mla+pIH/EqsLmVEQS98GPR4mdmzxzdzxtIK+6NiY6arymAZavp
xy0Sy6scTHAHoT0KMM0VjU/43dSMUBUc71DuxC73/OlS8pF94G3VNTCOXkNz8kHp
1Wrjsok6Vjk4bwY8iGlbKk3Fp1S4bInMm/k8yuX9ifUSPJJ4ltbcdG6TRGHRjcdG
snUOhugZitVtbNV4FpWi6cgKOOvyJBNPc1STE4U6G7weNLWLBYy5d4ux2x8gkasJ
U26Qzns3dLlwR5EiUWMWea6xrkEmCMgZK9FGqkjWZCrXgzT/LCrBbBlDSgeF59N8
9iFo7+ryUp9/k5DPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8E
BTADAQH/MB0GA1UdDgQWBBRge2YaRQ2XyolQL30EzTSo//z9SzANBgkqhkiG9w0B
AQUFAAOCAQEA1nPnfE920I2/7LqivjTFKDK1fPxsnCwrvQmeU79rXqoRSLblCKOz
yj1hTdNGCbM+w6DjY1Ub8rrvrTnhQ7k4o+YviiY776BQVvnGCv04zcQLcFGUl5gE
38NflNUVyRRBnMRddWQVDf9VMOyGj/8N7yy5Y0b2qvzfvGn9LhJIZJrglfCm7ymP
AbEVtQwdpf5pLGkkeB6zpxxxYu7KyJesF12KwvhHhm4qxFYxldBniYUr+WymXUad
DKqC5JlR3XC321Y9YeRq4VzW9v493kHMB65jUr9TU/Qr6cf9tveCX4XSQRjbgbME
HMUfpIBvFSDJ3gyICh3WZlXi/EjJKSZp4A==
-----END CERTIFICATE-----
PEM
}
elegir_ca() {
	CA=""; CA_ORIGEN=""
	for c in "$(leer CA)" "$RAIZ/koreader/data/ca-bundle.crt" "$DIR/config/cacert.pem"; do
		[ -n "$c" ] && [ -s "$c" ] && { CA_ORIGEN="$c"; break; }
	done
	[ -n "$CA_ORIGEN" ] || return 0   # sin paquete: el del sistema (que todavía trae GlobalSign Root CA)
	CA="$CA_ORIGEN"
	# cache/ca-spacio.pem = el paquete elegido + raiz_globalsign; se rehace si falta o si cambió el paquete o este archivo.
	J="$DIR/cache/ca-spacio.pem"
	if [ ! -s "$J" ] || [ "$CA_ORIGEN" -nt "$J" ] || [ "$DIR/bin/pantalla.sh" -nt "$J" ]; then
		mkdir -p "$DIR/cache" 2>/dev/null
		{ cat "$CA_ORIGEN"; echo; raiz_globalsign; } > "$J.tmp" 2>/dev/null && mv "$J.tmp" "$J"
	fi
	grep -q "BEGIN CERTIFICATE" "$J" 2>/dev/null && CA="$J"
}
# Por qué no se pudo bajar, en palabras: con -w '%{http_code}' curl dice 000 en toda falla de red, que no dice nada.
# $1 = lo que devolvió curl, $2 = el código HTTP. Con un error de certificado, si el año del Kindle es de antes de 2026,
# la causa es la fecha (un certificado «todavía no vale»).
porque() {
	case "$1" in
		0) echo "código $2" ;;
		6) echo "no se encuentra el servidor: revisa el wifi (error 6 de curl)" ;;
		7) echo "no se pudo conectar con el servidor (error 7 de curl)" ;;
		28) echo "el servidor tardó demasiado (error 28 de curl)" ;;
		35) echo "falló la conexión segura (error 35 de curl)" ;;
		51|58|60|77)
			if [ "$(date +%Y)" -lt 2026 ] 2>/dev/null; then echo "la fecha del Kindle está mal ($(date +%Y-%m-%d)): corrígela y prueba otra vez (error $1 de curl)"
			else echo "el Kindle no confía en el certificado del servidor (error $1 de curl)"; fi ;;
		*) if [ "${2:-000}" = "000" ]; then echo "no hubo respuesta del servidor (error $1 de curl)"; else echo "código $2, error $1 de curl"; fi ;;
	esac
}
traer() {
	if [ -n "$CA" ]; then curl --cacert "$CA" "$@"; else curl "$@"; fi
}

anotar() {
	echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$REG"
	if [ "$(wc -c < "$REG")" -gt 100000 ]; then tail -n 200 "$REG" > "$REG.tmp" && mv "$REG.tmp" "$REG"; fi
}
# Un aviso abajo en la pantalla (para lo que se toca desde KUAL).
aviso() { eips 1 37 "                                                  " >/dev/null 2>&1; eips 1 37 "$1" >/dev/null 2>&1; anotar "$1"; }

llave_ok() { echo "$LLAVE" | grep -Eq '^kdl_[a-f0-9]{64}$'; }
estado_powerd() { lipc-get-prop com.lab126.powerd status 2>/dev/null; }
en_reposo() { estado_powerd | grep -q -e "Screen Saver" -e "Ready"; }
# El cargador puesto (Juan, 2-dic-2026: «aunque esté conectado… se bloquea la pantalla»): cargando («Charging: Yes» de
# powerd) o lleno con el cable todavía puesto (lleno, powerd dice «Charging: No» y el Kindle se dormía). Lo segundo lo
# dice el núcleo: un cargador USB o de pared «online», o la batería en Charging, Full o «Not charging»; lo mismo que mira
# Comun.enchufado() del complemento de KOReader. Es la única que pregunta por el cargador (hay un check).
# PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno.
enchufado() {
	estado_powerd | grep -q "Charging: Yes" && return 0
	for ENCH_F in "$FUENTES"/*; do
		[ -d "$ENCH_F" ] || continue
		case "$(cat "$ENCH_F/status" 2>/dev/null)" in Charging|Full|"Not charging") return 0 ;; esac
		case "$(cat "$ENCH_F/type" 2>/dev/null)" in USB*|Mains) [ "$(cat "$ENCH_F/online" 2>/dev/null)" = "1" ] && return 0 ;; esac
	done
	return 1
}
# La versión OTA instalada del complemento (Juan, 2-dic-2026: el Hub comprueba que cada cambio llegó a los dos Kindle);
# solo dígitos, vacía si no hay (entonces no va el encabezado X-Kindle-Version).
version_tablero() { sed -n 's/.*version *= *\([0-9][0-9]*\).*/\1/p' "$RAIZ/koreader/plugins/tablero.koplugin/tablero_version.lua" 2>/dev/null | head -n 1; }
bateria() { numero "$(lipc-get-prop com.lab126.powerd battLevel 2>/dev/null)" ""; }
modo_actual() { if [ -f "$CACHE/modo" ]; then cat "$CACHE/modo"; else echo mosaico; fi; }
con_imagen() { case "$(modo_actual)" in mosaico|familia|fecha) return 0 ;; *) return 1 ;; esac; }

# ── El wifi: lo prende si estaba apagado y avisa si hay que apagarlo después ──
WIFI_PRENDIDO_AQUI=0
wifi_listo() { lipc-get-prop com.lab126.wifid cmState 2>/dev/null | grep -q CONNECTED; }
wifi_prender() {
	WIFI_PRENDIDO_AQUI=0
	if [ "$(lipc-get-prop com.lab126.cmd wirelessEnable 2>/dev/null)" = "0" ]; then
		lipc-set-prop com.lab126.cmd wirelessEnable 1 >/dev/null 2>&1
		WIFI_PRENDIDO_AQUI=1
	fi
	n=0
	while [ "$n" -lt "$ESPERA_WIFI" ]; do
		wifi_listo && return 0
		sleep 1; n=$((n + 1))
	done
	return 1
}
wifi_devolver() { [ "$WIFI_PRENDIDO_AQUI" = "1" ] && lipc-set-prop com.lab126.cmd wirelessEnable 0 >/dev/null 2>&1; WIFI_PRENDIDO_AQUI=0; }

# ── Bajar la imagen del Worker. La llave va SOLO en el encabezado. ──
bajar() {
	if [ -z "$PUENTE" ] || ! llave_ok; then anotar "falta PUENTE o LLAVE en config/pantalla.conf"; return 2; fi
	BAT=$(bateria); CARGA=0; enchufado && CARGA=1
	PEDIDO=""; [ -f "$CACHE/modo_pedido" ] && PEDIDO=$(cat "$CACHE/modo_pedido")
	rm -f "$TMP" "$CAB"
	set -- -s -m 45 --connect-timeout 20 -o "$TMP" -D "$CAB" -w '%{http_code}' -H "X-Kindle-Llave: $LLAVE" -H "X-Kindle-Bateria: $BAT" -H "X-Kindle-Cargando: $CARGA"
	[ -n "$PEDIDO" ] && set -- "$@" -H "X-Kindle-Modo: $PEDIDO"
	VER=$(version_tablero); [ -n "$VER" ] && set -- "$@" -H "X-Kindle-Version: $VER"
	CODIGO=$(traer "$@" "${PUENTE}?ancho=${ANCHO}&alto=${ALTO}" 2>>"$REG"); RC=$?
	MODO=$(sed -n 's/^[Xx]-[Mm]odo: *//p' "$CAB" 2>/dev/null | tr -d '\r ' | tail -n 1)
	case "$CODIGO" in
		200)
			if [ "$(head -c 8 "$TMP" | od -An -tx1 | tr -d ' \n')" != "89504e470d0a1a0a" ]; then anotar "lo que bajó no es un PNG"; return 1; fi
			mv "$TMP" "$IMG"
			[ -n "$MODO" ] && echo "$MODO" > "$CACHE/modo"
			rm -f "$CACHE/modo_pedido"
			# Con linkss (el truco de pantallas), el Kindle la usa también como su propia pantalla de descanso.
			[ -d "$LINKSS" ] && cp "$IMG" "$LINKSS/bg_ss00.png" 2>/dev/null
			anotar "imagen nueva ($MODO)"; return 0 ;;
		204)
			[ -n "$MODO" ] && echo "$MODO" > "$CACHE/modo"
			rm -f "$CACHE/modo_pedido"
			anotar "modo $MODO: sin imagen"; return 0 ;;
		401) anotar "la llave no sirve (revocada o mal copiada): crea otra en Ajustes → Kindle"; return 2 ;;
		*) anotar "no se pudo bajar ($(porque "$RC" "$CODIGO"))"; return 1 ;;
	esac
}
# Mientras carga con el tablero encendido (tablero.sh), el tablero manda: no se pinta encima. Con batería, nada cambia.
tablero_manda() { [ -f "$CACHE/tablero.activo" ] && kill -0 "$(cat "$CACHE/tablero.activo")" 2>/dev/null && enchufado; }
mostrar() {
	[ "$CAMINO" = "kual" ] || return 0
	con_imagen || return 0
	tablero_manda && return 0
	[ -f "$IMG" ] && eips -f -g "$IMG" >/dev/null 2>&1
}
# Renueva (con wifi) y la pinta si el Kindle sigue dormido. Sin wifi, se queda la última imagen.
renovar() {
	date +%s > "$CACHE/ultimo_intento"
	if wifi_prender; then bajar; else anotar "sin wifi: se queda la última imagen"; fi
	wifi_devolver
	en_reposo && mostrar
}
minutos_turno() {
	if ! con_imagen; then echo 360; elif enchufado; then echo "$CADA_CARGA"; else echo "$CADA_BAT"; fi
}
toca() {
	ult=$(numero "$(cat "$CACHE/ultimo_intento" 2>/dev/null)" 0)
	[ $(( $(date +%s) - ult )) -ge $(( $(minutos_turno) * 60 - 20 )) ]
}
# Espera $1 segundos. Si el Kindle se va a suspender, programa su reloj interno (rtcWakeup) para despertar a tiempo.
esperar() {
	fin=$(( $(date +%s) + $1 ))
	while [ "$(date +%s)" -lt "$fin" ]; do
		quedan=$(( fin - $(date +%s) ))
		EV=$(lipc-wait-event -s "$quedan" com.lab126.powerd readyToSuspend,wakeupFromSuspend,resuming,outOfScreenSaver 2>/dev/null)
		case "$EV" in
			readyToSuspend*)
				quedan=$(( fin - $(date +%s) )); [ "$quedan" -lt 10 ] && quedan=10
				lipc-set-prop -i com.lab126.powerd rtcWakeup "$quedan" >/dev/null 2>&1 ;;
			wakeupFromSuspend*|resuming*) return 0 ;;
			outOfScreenSaver*) return 0 ;;
		esac
	done
}
vigilar() {
	cargar
	echo $$ > "$PIDF"
	anotar "vigilando (camino $CAMINO)"
	while :; do
		if en_reposo; then
			toca && renovar
			en_reposo && esperar $(( $(minutos_turno) * 60 ))
		else
			# Despierto: espera a que se duerma; deja que el Kindle pinte lo suyo y pone la imagen encima.
			EV=$(lipc-wait-event -s 3600 com.lab126.powerd goingToScreenSaver 2>/dev/null)
			case "$EV" in goingToScreenSaver*) sleep 2; mostrar ;; esac
		fi
	done
}
vivo() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

cargar
case "$1" in
	vigilar) vigilar ;;
	encender)
		if ! llave_ok; then aviso "Falta la llave en config/pantalla.conf (README)."; exit 1; fi
		if vivo; then aviso "Pantalla Spacio ya estaba encendida."; else
			nohup "$0" vigilar >/dev/null 2>&1 &
			aviso "Pantalla Spacio encendida. Se ve al dormir el Kindle."
		fi
		( renovar ) >/dev/null 2>&1 & ;;
	apagar)
		if vivo; then kill "$(cat "$PIDF")" 2>/dev/null; fi
		rm -f "$PIDF"; aviso "Pantalla Spacio apagada." ;;
	probar)
		aviso "Bajando la imagen…"
		if wifi_prender && bajar; then
			wifi_devolver
			if con_imagen && [ -f "$IMG" ]; then eips -f -g "$IMG" >/dev/null 2>&1; sleep 10; aviso "Listo. Toca la pantalla para volver."; else aviso "Modo $(modo_actual): no lleva imagen."; fi
		else wifi_devolver; aviso "No se pudo: revisa el wifi y la llave (Estado)."; fi ;;
	modo)
		case "$2" in mosaico|familia|fecha|portada|apagado) ;; *) aviso "Ese modo no existe."; exit 1 ;; esac
		echo "$2" > "$CACHE/modo_pedido"; echo "$2" > "$CACHE/modo"
		if wifi_prender && bajar; then aviso "Modo $2 guardado en el Hub."; else aviso "Modo $2: se avisa al Hub cuando haya wifi."; fi
		wifi_devolver ;;
	estado)
		L="no"; llave_ok && L="sí"
		V="apagada"; vivo && V="encendida"
		eips 1 33 "Pantalla Spacio: $V · modo $(modo_actual) · camino $CAMINO" >/dev/null 2>&1
		eips 1 34 "Llave en pantalla.conf: $L · batería $(bateria) %" >/dev/null 2>&1
		eips 1 35 "Última imagen: $(date -r "$IMG" '+%d/%m %H:%M' 2>/dev/null || echo ninguna)" >/dev/null 2>&1
		eips 1 36 "$(tail -n 1 "$REG" 2>/dev/null | cut -c1-60)" >/dev/null 2>&1 ;;
	arranque_si)
		mntroot rw && printf 'start on started lab126_gui\nstop on stopping lab126_gui\nrespawn\nexec %s vigilar\n' "$DIR/bin/pantalla.sh" > "$UPSTART"; mntroot ro
		aviso "Arrancará sola al prender el Kindle." ;;
	arranque_no)
		mntroot rw && rm -f "$UPSTART"; mntroot ro
		aviso "Ya no arranca sola." ;;
	*) echo "uso: pantalla.sh encender|apagar|probar|modo <modo>|estado|arranque_si|arranque_no|vigilar" ;;
esac
FIN_PANTALLA_SPACIO
    chmod +x "$EXT/bin/pantalla.sh.nuevo"
    mv "$EXT/bin/pantalla.sh.nuevo" "$EXT/bin/pantalla.sh"
    cat > "$EXT/menu.json.nuevo" <<'FIN_MENU_SPACIO'
{
	"items": [
		{"name": "Pantalla Spacio", "priority": 0, "items": [
			{"name": "Instalar el Tablero", "priority": 0, "action": "bin/tablero.sh", "params": "instalar", "exitmenu": false},
			{"name": "Encender", "priority": 1, "action": "bin/pantalla.sh", "params": "encender", "exitmenu": false},
			{"name": "Probar ahora (10 segundos)", "priority": 2, "action": "bin/pantalla.sh", "params": "probar", "exitmenu": false},
			{"name": "Modo", "priority": 3, "items": [
				{"name": "Mosaico", "priority": 1, "action": "bin/pantalla.sh", "params": "modo mosaico", "exitmenu": false},
				{"name": "Familia", "priority": 2, "action": "bin/pantalla.sh", "params": "modo familia", "exitmenu": false},
				{"name": "Solo fecha", "priority": 3, "action": "bin/pantalla.sh", "params": "modo fecha", "exitmenu": false},
				{"name": "Portada del libro", "priority": 4, "action": "bin/pantalla.sh", "params": "modo portada", "exitmenu": false},
				{"name": "Apagado", "priority": 5, "action": "bin/pantalla.sh", "params": "modo apagado", "exitmenu": false}
			]},
			{"name": "Estado", "priority": 4, "action": "bin/pantalla.sh", "params": "estado", "exitmenu": false},
			{"name": "Apagar", "priority": 5, "action": "bin/pantalla.sh", "params": "apagar", "exitmenu": false},
			{"name": "Arrancar sola al prender el Kindle", "priority": 6, "action": "bin/pantalla.sh", "params": "arranque_si", "exitmenu": false, "if": "\"/etc/upstart/pantalla-spacio.conf\" -f !"},
			{"name": "No arrancar sola", "priority": 7, "action": "bin/pantalla.sh", "params": "arranque_no", "exitmenu": false, "if": "\"/etc/upstart/pantalla-spacio.conf\" -f"},
			{"name": "Tablero al cargar", "priority": 8, "items": [
				{"name": "Encender", "priority": 1, "action": "bin/tablero.sh", "params": "encender", "exitmenu": false},
				{"name": "Probar ahora (tablero y arte)", "priority": 2, "action": "bin/tablero.sh", "params": "probar", "exitmenu": false},
				{"name": "Estado", "priority": 3, "action": "bin/tablero.sh", "params": "estado", "exitmenu": false},
				{"name": "Apagar", "priority": 4, "action": "bin/tablero.sh", "params": "apagar", "exitmenu": false},
				{"name": "Arrancar solo al prender el Kindle", "priority": 5, "action": "bin/tablero.sh", "params": "arranque_si", "exitmenu": false, "if": "\"/etc/upstart/tablero-spacio.conf\" -f !"},
				{"name": "No arrancar solo", "priority": 6, "action": "bin/tablero.sh", "params": "arranque_no", "exitmenu": false, "if": "\"/etc/upstart/tablero-spacio.conf\" -f"}
			]},
			{"name": "Buscar actualización del tablero", "priority": 10, "action": "bin/tablero.sh", "params": "actualizar", "exitmenu": false},
			{"name": "KOReader al prender y al cargar", "priority": 9, "items": [
				{"name": "Sí: abrir KOReader solo", "priority": 1, "action": "bin/tablero.sh", "params": "koreader_si", "exitmenu": false},
				{"name": "No: volver al sistema del Kindle", "priority": 2, "action": "bin/tablero.sh", "params": "koreader_no", "exitmenu": false}
			]}
		]}
	]
}
FIN_MENU_SPACIO
    mv "$EXT/menu.json.nuevo" "$EXT/menu.json"
    P="$EXT/cache/vigilar.pid"
    if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then "$EXT/bin/pantalla.sh" apagar; "$EXT/bin/pantalla.sh" encender; echo "Pantalla Spacio reiniciada."; fi
    if grep -q "^LLAVE=kdl_" "$EXT/config/pantalla.conf" 2>/dev/null; then
      "$EXT/bin/tablero.sh" apagar >/dev/null 2>&1   # el que ya corría sigue con el código viejo: se apaga y se prende el nuevo
      "$EXT/bin/tablero.sh" encender
      echo "tablero.sh: $(wc -c < "$EXT/bin/tablero.sh") bytes (versión nueva)"
      echo "LISTO: tablero instalado y encendido. Conecta el cargador para verlo."
      echo "En KUAL: Pantalla Spacio > Tablero al cargar > Probar ahora"
    else
      echo "Instalado, pero falta la llave: abre antes el libro Instalar llave de la pantalla."
    fi
  fi
  echo "Carpeta bin:"; ls "$EXT/bin" 2>&1
} > "$OUT" 2>&1
cat "$OUT"
