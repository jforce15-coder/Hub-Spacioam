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
