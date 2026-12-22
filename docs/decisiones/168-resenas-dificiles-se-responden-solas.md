# 168 · Las reseñas difíciles se responden solas: agradecen, dicen que ya tomamos medidas y nunca se disculpan
**Estado:** vigente
**Cambia en parte:** la 113 (la respuesta pública ya no espera un «publícala»)
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan («deberíamos de contestar en automático, y si necesita del usuario, entonces sí hacemos
una respuesta puntual… siempre contestamos… nunca disculpándonos, sino agradeciendo mucho el feedback y mencionando que estamos tomando
ya medidas») · Claude (técnica: la revisión del texto y qué es delicado)

## Contexto
La 113 dejaba un borrador a los 10 días y esperaba el «publícala». En la práctica varias se quedaron sin respuesta.

## Decisión
- A los 10 días (como en la 113), `resenasResponder_` redacta y **publica sola** la respuesta de toda reseña de 3 ★ o menos, y se lo cuenta
  a Juan como aviso, con el texto. Las que esperaban un «publícala» también salen, si siguen en plazo (25 días).
- **Nada sale sin pasar `resenaTextoMal_`:** agradece, no se disculpa, sin números, contactos, dinero ni ofertas. Si falla, se corrige una vez.
- **La IA que escribe lo público no ve la reseña:** solo el idioma, las estrellas y el primer nombre. Así no puede repetir la queja, admitirla ni
  obedecer algo escrito en ella. Quien lee la reseña es el clasificador, que solo contesta si es delicada y en qué idioma está.
- **Una sola puerta publica** (`resenaPublicar_`): con candado y la lista de lo ya publicado; un fallo pasajero se reintenta la hora siguiente.
- **Le pregunta a Juan** (Publicar esta respuesta · Prepárame otra versión · No responder en público, o su propia versión) solo si la reseña
  toca seguridad, salud, un delito, lo legal o discriminación (`resenaDelicada_` y `resenaClasificar_`, que ante la duda pregunta), si el texto no pasó dos veces o si no se pudo publicar.
- `RESENAS_AUTO = no` (Propiedades del script) apaga lo automático: todas esperan a Juan.
- El análisis y el plan de acción del mismo día siguen igual (Decisión 113): ahí se ataca el problema de fondo.

## Por qué
Una reseña sin respuesta pesa más que una respuesta general. El riesgo (admitir culpa o dar un dato) se cierra en código, no en el prompt.

## Lo que no se toca
- La respuesta pública es lo único que sale solo. El socio, un proveedor o el huésped por mensaje siguen esperando el sí de Juan.
- No quites ni suavices `resenaTextoMal_` ni `resenaDelicada_`. Lo prueba `.github/resenas.js` con frases que sí y que no.

## Dónde vive
`apps-script/resenas.js`, `apps-script/pendientes.js` (la respuesta en la tarjeta), `.github/resenas.js`.
