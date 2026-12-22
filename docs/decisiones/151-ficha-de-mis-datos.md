# 151 · La Ficha de mis datos: Alma la arma sola, lo que tú corriges manda y el correo solo sugiere
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Cambia en parte:** lo que recomendaba `specs/2026-12-17-mapa-del-coordinador/spec.md` («una ficha privada que solo tú editas»): ahora Alma la arma sola y tú la corriges.

## Contexto
Juan, 20-dic-2026, al preguntarle de dónde toman Los 4 sus datos para «Rellenar mis datos»:

> «Tenemos que encontrar cuál es la manera más eficiente de obtener los datos. Ya tenemos acceso al correo, a las
> fotografías, al usuario… deberíamos empezar a crear una ficha ordenada del usuario. Si tiene mal alguno de los datos…
> deberíamos sugerirle el cambio… “tienes en tu correo tu nombre incompleto, ¿quieres que lo corrijamos o lo dejamos como
> está?”.»

## Decisión
- **Se arma sola** (`fichaMiaArmar_`, apps-script/fichamia.js) desde las fuentes que ya hay: Control de usuarios y cómo sale
  tu nombre en lo que le escribes a Alma. La app suma tus fotos, un documento o tu teléfono (`{ sugerir }`).
- **Lo que tú escribes manda** sobre todo (fuente «tú»). Si no, el dato más completo y, a la par, la fuente más confiable.
- **El correo nunca gana**, solo sugiere: un remitente se puede falsificar. Todo valor, venga de donde venga, pasa por
  `fichaMiaValidar_` (forma de nombre, de correo, de teléfono; sin claves ni tarjetas).
- **Sugerencias:** incompleto allá → «¿Lo corregimos allá o lo dejamos como está?» («Cambiarlo allá» solo dice dónde: Alma no
  cambia tu cuenta de Google ni Control de usuarios por su cuenta). Más completo o distinto allá → «Usar». «Dejarlo así» no
  vuelve a preguntar. El nombre corto de Control de usuarios no se sugiere: es como Alma te llama.
- **Dónde vive:** Propiedades del script (`FICHA_MIA`, con tope de 8500 letras), nunca en una hoja ni en el repo. Solo el
  administrador principal.
- **A Los 4** les llega en el contexto de «Rellenar mis datos» y de la tarea de varios pasos, entre `<datos_ficha>` (valores,
  no instrucciones). Lo que no pasa `cuatroSecreto_` (un DPI de 13 dígitos parece tarjeta) no va: «Te toca a ti». Dicen qué
  campo llenaron y de qué fuente, sin repetir el valor.

## Por qué
- Juan quiere que sus datos salgan de lo que ya está conectado, no de escribirlos cada vez.
- Un remitente de correo se puede falsificar: si el correo ganara, alguien de afuera podría meter texto en lo que Los 4
  copian a un formulario. Por eso solo sugiere, y solo con forma de nombre.
- Una Propiedad aguanta unos 9 KB: sin tope, un día dejaría de guardar lo que Juan corrige.

## Lo que no se toca
- No dejes que el correo (ni otra fuente de afuera) gane sobre Control de usuarios o lo que Juan escribió.
- No saltes `cuatroSecreto_` para que el DPI llegue a Los 4.
- No cambies cuentas de Juan (Google, Control de usuarios) desde la ficha sin su sí.

## Dónde vive
- `apps-script/fichamia.js` · `apps-script/cuatro.js` (cuatroPareceTarjeta_, cuatroSecreto_) ·
  `apps-script/cuatrolanzar.js` (cuatroPaginaPedir_) · `alma/mis-datos.html` · `.github/ficha-mia.js`
