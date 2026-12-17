# Spec: Alma en el teclado (iPad)
Sale de la evaluación de esta carpeta (decision.md). Se construye cuando Juan elige el camino en la prueba «Alma en el
teclado». Lo de abajo es el camino recomendado (A); B y C están como tickets sueltos (T5, T6).

## Problema
Con el iPad y su teclado, Alma solo ayuda dentro de su app. Juan quiere escribir en cualquier app y que Alma mejore, responda,
dicte, busque y envíe, como en el video de la Mac.

## Solución
- **Teclado de Alma**: una extensión de teclado de alma-app. Con el teclado físico puesto se ve como una **barrita** (sin
  teclas) con cinco botones: Responde · Dicta · Mejora · Pide · Envía. Sin teclado físico, la misma barrita va encima de un
  teclado de letras simple (Apple pide que un teclado escriba; regla 4.4.1).
- **Mejora** y **Responde**: la barrita lee lo escrito alrededor del cursor (y, en Responde, lo que Juan copió), lo manda al
  Hub y cambia el texto ahí mismo. Un toque a «Deshacer» de la barrita lo devuelve.
- **Dicta**: Alma se abre un segundo para tomar el micrófono (la extensión no puede) y vuelve; lo dicho entra limpio al campo
  por el contenedor compartido. La sesión de micrófono se cierra sola a los 5 min sin uso.
- **Pide**: en otras apps, Alma solo abre lo que la app ofrece (su búsqueda por URL o Atajos); si no, lo dice: «Esto lo hago
  en mi navegador o con la Mac». Dentro del Navegador de Alma usa la **Navegación por voz** que ya existe.
- **Envía y llévame**: Alma no toca «Enviar» de otra app: deja el texto listo y Juan da el último toque (⌘↩). «Llévame a…»
  abre la página o la app pedida. Dentro de Alma, enviar sigue pidiendo el sí de Juan para ese texto.
- **Hub**: una acción nueva `tecladoAlma` (solo el principal, con su sesión): recibe { comando, texto, contexto } y devuelve
  el texto nuevo, en el tono de Juan, con el modelo rápido y un tope por hora. Pasa por `secretosTexto_` (Decisión 081) y no
  guarda el texto (solo cuenta en la traza: comando, largo, tiempo).

## Historias de usuario
1. Como administrador, en cualquier app con campo de texto, puedo elegir el teclado de Alma con el globo y ver su barrita sobre
   el teclado físico.
2. Como administrador, puedo tocar **Mejora** y ver mi texto corregido en mi tono, en el mismo campo, en menos de 5 s.
3. Como administrador, puedo deshacer lo que hizo Alma con un toque.
4. Como administrador, puedo copiar un mensaje, tocar **Responde** y ver una respuesta escrita en el campo, sin que se envíe.
5. Como administrador, puedo tocar **Dicta**, hablar y ver lo dicho limpio en el campo; Alma se abre y vuelve sola.
6. Como administrador, puedo decir «llévame a…» y Alma abre esa página o app.
7. Como administrador, sé que el teclado de Alma no manda nada si no toco un botón, y que en contraseñas no aparece.
8. Como administrador, si la app no deja que Alma haga algo (Pide, Envía), Alma me lo dice en una frase y qué puedo hacer.

## Fuera
Tocar botones o navegar dentro de otras apps en el iPad (con la Mac: T7). El iPhone (después de probarlo en el iPad).
