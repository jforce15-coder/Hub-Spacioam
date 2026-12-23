# Plan: nube-ia-local
**Archivos:** instalar/nube-ia-local/ (kit), docs/infra/nube-ia-setup.sh, .github/workflows/nube-ia-local.yml, apps-script/nubeia.js, Código.js, llaves.js, gasto.js, generador.js, motion.js (solo la conexión), .github/nube-ia-local.js, estandares.yml, Decisión 120, glosario, mapa de funciones.
**Datos:** Propiedades del script: NUBE_IA_LLAVE, NUBE_IA_ENCENDIDO, NUBE_IA_TOPE, NUBE_IA_TARIFA_HORA, NUBE_IA_DISCOS_MES, NUBE_IA_UBICACION, NUBE_IA_MES, NUBE_IA_SESION, NUBE_IA_MAQUINA, NUBE_COLA, NUBE_T_*, NUBE_R_*. IA_USO con la ruta «local».
**Contra la constitución:** repo público sin llaves ni ids (la dirección del Hub y el proyecto van por metadato); una sola puerta (nubeia.js y generador.js); la pirámide (revisión con dobles).
**Riesgos y cómo se cuidan:** máquina prendida sin trabajo → vigía + puente + Hub; gasto → tope duro; puertos → red sin entradas; descargas → huellas; modelo de pocas negativas → nubeModeloTexto_.
