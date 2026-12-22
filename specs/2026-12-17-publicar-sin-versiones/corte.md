# Corte de noche: publicar el Hub sin versiones
Espera el sí de Juan (toca producción y copia las Propiedades del Hub). Antes, la prueba 2 tiene que salir bien
(investigacion.md). Unos 15 minutos con el Hub en pausa. Decisión 165 (docs/decisiones/165-publicar-sin-versiones.md).

**Ya hecho (dormido):** el Mudador sabe «subir»; «hub-vivo» está en traslado/proyectos.json con `sincronizar: false`;
`entrada-fija/hub/` está al día y lo cuida el check «Entrada fija del Hub al día».

## Antes del corte
- Comprobar que el Hub de hoy entrega sus Propiedades solo a alma@ y al Mudador (apps-script/traslado.js:
  `TRASLADO_DESTINO_`, `TRASLADO_MAX_DIA_`, el «aud» se fija en la primera entrega). `viejo` de «hub-vivo» es la /exec del Hub
  de hoy (la misma que usan las páginas).
- Lista de los activadores que hay hoy en el Hub (`traslado_activadores`): todo handler que esté ahí y no en
  `entrada-fija/hub/entrada.js` (uno creado a mano en el editor) se agrega antes o se borra.

## Pasos
1. **Mudador** (ya al unir el PR de esto): workflow «Traslado a Workspace», proyecto `mudador`. Aprende «subir».
2. **Crear el Código vivo:** workflow Traslado, proyecto `hub-vivo`, crear = true. Crea la biblioteca y sube el código,
   sin versión (en el resumen: `subido`, sin `version`). Anotar su scriptId en proyectos.json como `"biblioteca_id"`, correr
   `node traslado/entrada-fija.js` y subir los dos en un PR corto.
3. **Pausa y Propiedades:** `traslado_apagar` del Hub (apps-script/trasladocorte.js). Juan corre `trasladoTraer` en el
   editor del Código vivo (copia las Propiedades y toca Permitir una vez).
4. **PR del corte:** en proyectos.json, `"hub".carpeta = "entrada-fija/hub"` y `"hub-vivo".sincronizar = true`. Al unir,
   el Hub publica la Entrada fija (la última versión que gasta) y desde ahí cada cambio de apps-script/ sale con «subir».
5. **Probar:** el robot (POST dsBot), la voz, una página y que procesarCola y aprender corran (`traslado_activadores`).
   Luego `traslado_encender`.
6. **Volver atrás:** revertir el PR del corte (el Hub vuelve a publicar `apps-script/` en su proyecto) y, si urge, en el
   editor la implementación vuelve a la versión anterior. Un cambio malo del Código vivo se arregla subiendo lo anterior
   desde git (el Mudador guarda `sha_anterior`).

La Entrada fija solo se vuelve a publicar cuando cambia su lista (el check lo avisa en el PR).
