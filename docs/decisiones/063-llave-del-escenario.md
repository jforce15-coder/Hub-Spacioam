# 063 · La llave del escenario: en la Sala solo es escenario quien trae la llave de esa sala
**Estado:** vigente
**Enmienda:** la 061, solo cómo se reconoce al escenario desde inicio
**Fecha:** 16-dic-2026 · **Quién decidió:** el coordinador de la sesión (arreglo de seguridad); el cómo, Claude (técnica)

## Contexto
Con la 061, la dirección propia del escenario en el iPhone llevaba «yo=escenario»: un valor fijo. Cualquiera que tuviera
esa dirección (o la escribiera) entraba como escenario, y además el papel lo declaraba cada aparato por su cuenta: el faro
y los demás lo creían sin revisar.

## Decisión
- **La llave**: quien abre la sala crea una llave aleatoria de 128 bits (32 hex, `crypto.getRandomValues`). Vive en su
  almacenamiento (`sala-llave-<sala>`) y, en el iPhone, en su propia dirección (`&llave=…`), que es la que se guarda en
  inicio. El enlace que se comparte (`enlace()`) nunca la lleva. Las salas de antes (con la marca vieja `sala-anf-`)
  reciben una llave nueva la primera vez.
- **El faro la registra**: la llave solo viaja al faro (`alFaro`), nunca a los lazos. El faro guarda la huella
  (SHA-256) de la primera llave que llega para ese `?s=` y solo da el papel de escenario a quien trae una llave con esa
  huella; si no coincide, lo deja como invitado y se lo avisa (`{t:'rol'}`), y ese aparato pierde el papel también en su
  pantalla. El censo lleva la huella registrada (nunca la llave), así el faro que sigue la conoce.
- **El papel lo da el faro**: el censo del faro manda el papel de cada uno; lo que dice un par por su lazo nunca sube a
  nadie a escenario (`LLAVE.rolDePar`).

## Por qué
Un valor fijo en la dirección no es un secreto. Una llave por sala, que solo tiene quien la abrió, sí; y si nadie la
revisa no sirve, por eso la revisa el faro y los demás obedecen su censo.

## Lo que no se toca
- No pongas la llave en `enlace()`, en el censo ni en lo que va a los lazos: solo en `alFaro()` y en la propia dirección.
- No vuelvas a dar el papel de escenario por algo que diga el aparato o la dirección sin pasar por el faro.
- No cambies cómo funciona la llamada (PeerJS, la grabación, la isla) para esto.
- Un aparato con el código cambiado que llega a ser faro puede mentir: esto cuida a quien solo tiene el enlace, no a
  quien reescribe la página.

## Dónde vive
- `sala/index.html` (bloque LLAVE, miLlave, prepararHuella, miLlaveVale, perderEscenario, alFaro, faroYo, publicarCenso,
  aplicarCenso, recibir y direccionPropia)
- `.github/sala-llave.js`
