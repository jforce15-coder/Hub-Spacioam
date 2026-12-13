# Plan: esfera-pestana

**Archivos:**
- js/sa-nav.js: el gesto (esferaGesto). En la piedra quieta del inicio, deslizar a un lado más de 18 px antes de LONG_MS (420 ms) le pasa el dedo a la página (cfg.alDeslizar). Además, SANav.resortes() da los resortes de la roca.
- js/sa-esfera.js (nuevo, AlmaEsfera):
  - la esfera nace de Alma, sigue al dedo, se pega al borde y vuelve a Alma;
  - oye mientras se sostiene (SAMicrofono.oir con soltar) y habla con SAPrueba.narrar;
  - la hoja de decisión y la mesa de trabajo B;
  - pide el estado con AlmaLatido.
- js/sa-pedal.js (nuevo, SAPedal): el pedal del Estudio como una sola pieza. Lo usan alma/musica-estudio.html y la mesa.
- js/sa-microfono.js: soltar() (el dedo que se levanta entrega lo último) y los pedazos mientras hablas (parciales en la app).
- alma/inicio.html: carga sa-pedal y sa-esfera, le pasa alDeslizar a SANav.mount y monta AlmaEsfera.
- apps-script/esfera.js (nuevo): acción «esfera»:
  - ops estado, lanzar, elegir, seguir, quitar y nota;
  - robot esfera_estado y esfera_seco (simulacro).
- apps-script/cuatrolanzar.js: la herramienta terminar del Coordinador trae opciones; el cierre llama a esferaCierre_.
- apps-script/Código.js: las rutas.
- .github/esfera.js y .github/pedal-unico.js (nuevos), con sus pasos en estandares.yml.
- alma-app: PruebaGuiada entiende «soltar» y manda «oyendo» (los pedazos) cuando el escuchar pide parciales.

**Datos:**
- Propiedad del script ESFERA_ESTADO, una lista de hasta 8 esferas: id, pedido, objetivo, título, lado, opciones, elegida, gasto, hecho, necesito, creado y cerrada.
- ESFERA_SECO guarda lo mismo para el simulacro.
- No hay hoja nueva. Cada esfera es un pedido de Los 4 (CUATRO_ESTADO), con el tope por pedido de hoy.

**Contra la constitución:**
1. Lo de Juan es tinta (aclaraciones.md); lo demás son hechos del código.
2. El glosario suma «Esfera de encargo» y «Mesa de trabajo».
4. Juan eligió mirando el banco pv:1pP2Oy3bGd3y0gvGnUzrClkQOa_-hKBsp.
5. Cada tarea toca pantalla, Apps Script y estado, y se prueba sola en el simulacro.
6. Pirámide:
   - el pedal es una pieza, y un check impide copiarlo;
   - el gasto nunca pasa el tope, porque el motor se detiene en el tope y solo un sí lanza otro pedido.
8. No hay datos de huéspedes. Los textos de ejemplo son genéricos.
9. Registro pjmxl6imvq545.

**Riesgos y cómo se cuidan:**
- El gesto choca con la rueda o con terminar: solo cuenta antes de 420 ms, más de lado que de arriba abajo, y fuera de llamada y chat.
- Gastar sin querer:
  - soltar sin hablar no lanza nada;
  - con 3 esferas vivas, el Hub se niega;
  - el tope por pedido lo hace cumplir el motor (cuatroTopes_);
  - seguir gastando pide el sí.
- Probar sin gastar: el simulacro (?esfera=simulacro y el robot esfera_seco).
- La otra sesión cambia el Navegador y la ventana «Te toca a ti»: aquí solo se lee sesiones (op ver) y se usa op listo, que ya existían.
