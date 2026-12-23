# Spec: antialgoritmo
**Problema:** las ideas, nombres y logos de Alma salen del promedio: lo primero que cualquiera diría.
**Solución:** una sola pieza (`apps-script/antialgoritmo.js`) detecta el pedido creativo y suma al prompt de ese turno el método, una semilla que no repite y las últimas jugadas; la jugada vuelve en una etiqueta que el sistema quita y guarda.

## Historias de usuario
1. Como administrador principal, pido «10 nombres para un café» y recibo opciones distintas en especie, con una recomendada y su porqué.
2. Como administrador principal, digo «piensa fuera de la caja» o «eso es muy genérico» y Alma cambia de jugada.
3. Como administrador principal, pido arreglar algo, un commit o un mensaje a un huésped y nada cambia.
4. Como administrador principal, pido «la versión normal» y me la da.
5. Como sesión de Claude, uso la misma semilla y el registro de jugadas con la skill `antialgoritmo`.
