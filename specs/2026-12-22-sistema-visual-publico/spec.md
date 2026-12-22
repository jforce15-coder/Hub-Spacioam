# Sistema del público · spec (kit construir)

Registro: Alma App › Mercadeo · Cierra #1965 · Decisión 153.

## Problema
Cocina y Jam Studio, las páginas que ve el Público de Alma, tenían cada una su paleta, sus botones y su manera de moverse:
no se sentían la misma app que el inicio. Faltaba también el Modo calma, que ya estaba en el glosario y en ninguna página.

## Solución
Una sola pieza hecha con el sistema del inicio: `ds/publico.css` + `js/sa-publico.js` (Decisión 153). La mezcla elegida en
la prueba A · B · C: la estructura, los botones llenos y las líneas de 1 px de A; la cabecera con el paso y sus segmentos y
el Aro cronómetro de B. Cocina (Historias y Ajustes del Joule) y Jam Studio la usan; una revisión impide otro sistema.

## Historias de usuario
1. Como persona que cocina, veo arriba en qué paso voy («Paso 3 de 6») y cuánto falta, en segmentos.
2. Como persona que cocina, toco el aro y empieza a correr el tiempo del paso; otro toque lo pausa y al final dice «Listo».
3. Como persona que se distrae, escondo todo con Modo calma y queda solo lo de ahora y la roca; se recuerda en mi aparato.
4. Como persona que usa Alma, Cocina y Jam Studio se sienten la misma app que el inicio: los mismos botones de vidrio, el
   mismo resorte al apretar y los mismos colores.

## Tickets (una rama, un PR)
- T1 · La pieza: `ds/publico.css` (cabecera, segmentos, botones, líneas, aro, Modo calma, tono de la noche) y `js/sa-publico.js`.
- T2 · Cocina: tokens en vez de su paleta, cabecera del Joule, Historias con cabecera + segmentos + aro + Modo calma.
- T3 · Jam Studio: la noche del sistema en su `:root`, teclas de vidrio, redondos, Modo calma (en el teléfono, junto al pedal).
- T4 · Reglas: `.github/sistema-publico.js` en `estandares.yml`, Decisión 153, glosario, mapa de funciones.

## Queda para después
El Navegador y lo cinematográfico del Recetario y del Libro (portadas y documental) con el mismo sistema.
