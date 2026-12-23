# Recibir: foto-que-habla
**Pedido tal cual:** «En clubs, tanto para moments como para clubs, como para el de música y el de body skills, tenemos que
importar la foto del usuario de sus redes sociales, ya sea de su Instagram o de su Facebook. Esa es la foto que vamos a poner.
El usuario la puede cambiar si quiere otra foto, y debería poder poner una foto en música, otra en body skills, otra para
negocios, etcétera: diferentes fotos de perfil dependiendo el escenario. Tenemos que agarrar cuáles son los 20 estereotipos de
fotografías de perfil de una persona (su cara, una foto artística, de lado, de frente; algunos no ponen foto sino una imagen).
Si tiene rostro, tenemos que identificar si tiene rostro, alguna figura humana, manos, boca, ojos. En una reunión, un meeting o
en clubs, con las notas de voz: si la persona no subió un video y simplemente habló, me gustaría que su foto de perfil mueva sus
labios, que animemos esas fotos estáticas para que hable lo que la persona está diciendo. Los circulitos van a tener las fotos
de la persona o videos cuando pongan moments, pero si puso solo un audio, ponemos su foto de perfil animada. No lo vamos a
poder hacer con fotos abstractas o que sean imágenes: ahí usamos una por defecto, tal vez solo 2 ojos como Alma hablando, que
se expresen como se expresa Alma.» (Juan, 17-dic-2026, por chat; él mismo dijo «esto es un poquito loco»).

**En una frase, con palabras del glosario:** cada persona tiene una **Foto por escenario** (una para **Clubs**, otra para su
**Perfil de oficio** de Música, de **Body Skills**, de negocio…), que puede venir de Facebook o del carrete; el teléfono la
**lee** (¿hay cara, boca, ojos, manos, una figura?) y, cuando esa persona manda una **Nota del grupo** de «Solo audio» o habla
sin cámara en una **Sala de Alma**, su círculo muestra su **Foto que habla**; si la foto no tiene una cara que se pueda mover,
salen los **ojos de Alma** hablando con la **Expresión de Alma**.

**Para quién es y qué le pasa hoy:** para quien usa Clubs, Moments, Jam Studio o Body Skills. Hoy, en el Grupo privado, una
nota de solo voz muestra la cara quieta de quien habla (o sus iniciales), y en el grupo de ejemplo esa cara es un dibujo
(alma-app `Clubs/ClubsCaraVista.swift`: «La foto de perfil propia llega con los grupos de verdad (T8)»). Nada se mueve con la
voz salvo el halo del centro.

**Qué se sabe ya (hechos con su fuente):**
- La Nota del grupo ya viaja con su texto (transcrito en el teléfono) y su envolvente de volumen a 20 por segundo, con tope de
  10 s (glosario «Nota del grupo»; alma-app `Clubs/ClubsModelo.swift`, `envolventePorSegundo = 20`). Con eso se puede mover una
  boca sin mandar el audio a nadie.
- El centro del Grupo privado ya muestra «su cara quieta si mandó solo voz» y reacciona a la envolvente con un solo bucle
  (alma-app `Clubs/ClubsCentroVista.swift`, `ClubsCentroQuienHabla`).
- El Perfil de oficio guarda **Tu estilo** por persona y por módulo (cocina · musica · bodyskills) en la propiedad
  `PERFIL_ESTILO:<correo>` (`apps-script/perfiloficio.js`, Decisión 088). La Foto por escenario puede guardarse igual.
- Los ojos de Alma y su Expresión ya existen y tienen reglas (glosario «Expresión de Alma», «Logo de Alma»; las fuertes nunca
  salen solas).
- Los trabajos de IA que cuestan van con **Créditos**: el primero lo paga Spacio AM y después el saldo del usuario (Juan,
  17-dic-2026; specs/2026-12-17-videos-artista). Para video con IA se eligió Wan 2.2 y Juan quiere poder hacerlo con IA local
  (Kit de la Mac de IA local, specs/2026-12-17-mac-ia-local).
- Clubs se construye por fases; servidor, cuentas de afuera y moderación siguen siendo de Juan (Decisión 067).

**Qué no se sabe todavía:** cómo se ve la foto al hablar (banco «Foto que habla»: A · B · C); con qué motor se mueve (en el
teléfono o con IA de pago); de dónde se trae la foto (Instagram ya no deja a las apps leer cuentas personales). Todo en
aclaraciones.md.
