# 239 · Páginas que te guían: una pregunta a la vez, y nadie empieza dos veces

**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué y cómo se ve, mirando el prototipo: «Impleméntalos, me gustan») · Claude (técnica: cómo)

## Contexto
«Nuestras landing pages deberían ser… como si fuera la pantalla de inicio de Alma. Algo estático, solo que dependiendo del objetivo, van saliendo
diferentes opciones» · «cuando una persona se va y vuelve a regresar, ya no empieza desde el principio, sino que empieza desde donde se quedó» ·
«así me gustaría que fuera el sistema de onboarding también para Alma» · «cuando se le pida una página a Alma… que subieran varias pantallas y
hasta que encuentra la página correcta».

## Decisión
- **Una sola página para todos los caminos:** `alma/guia.html`, sin bajar. Un camino nuevo es una lista en `js/paginas-caminos.js`, nunca otra página.
- **Cada camino termina en algo real:** las gafas, en su probador con el color elegido; una estancia y ser socio, en un correo ya escrito que manda
  la persona; Conocer Alma, en el inicio.
- **Lo elegido vive en ese aparato** (`alma_guia`) y no sale de él. «Empezar de nuevo» lo borra.
- **Conocer Alma dice solo lo que hay:** las fotos y los archivos los cuenta la app (números, nunca nombres) y los correos, el Hub, solo al
  principal. Sin sesión, ofrece entrar. Si algo no se puede ver, lo dice.
- **Pedir una página:** en la página y en el chat del inicio. En el chat solo cuenta la orden limpia («abre los chats»); con una palabra más, le
  toca a Alma, que entiende el resto.

## Por qué
Juan lo eligió mirando. Una lista por camino se cambia en minutos; una página por camino serían cuatro que cuidar. Y un ejemplo inventado en
«Conocer Alma» le quitaría la confianza a la persona el primer día.

## Lo que no se toca
- No cargues aquí `js/sa-nav.js`: la abre gente de fuera y traería el menú del Hub.
- La sesión se lee solo al entrar en Conocer Alma. Los otros caminos no saben quién eres ni le hablan al Hub.
- No pongas teléfonos ni precios en los caminos. Lo revisa `.github/paginas-guia.js`.

## Dónde vive
- `alma/guia.html`
- `js/alma-paginas.js`
- `js/paginas-caminos.js`
- `js/paginas-guia.js`
- `js/paginas-muro.js`
- `js/sa-nav.js`
- `alma/inicio.html`
