# Spec: Clubs › Grupo privado

Pedido de Juan (16-dic-2026). Kit: construir. Decisiones 065 (enmendada) y 067. Banco de prueba aprobado: el v2 (diseño A
con sus cinco cambios). Versión corta para el repo: sin el pedido entero ni datos de personas.

## Problema
Juan, 16-dic-2026: «esos grupos, por ejemplo en WhatsApp, se llenan tanto de texto, tanta información, que a veces es
difícil seguir el tracking.» Hoy no hay ningún lugar en el Ecosistema de Alma donde un grupo de personas hable entre sí.

## Solución
El módulo **Clubs** en alma-app (`Clubs/`), con su primera pantalla: el **Grupo privado** como el banco v2. En el centro
suenan las **historias del grupo** (el video de quien habla, o su foto con su voz, y su nombre) con el brillo y la reacción
de la roca; alrededor, las tres **órbitas**; grabar con cámara y el botón como Moments, con tope de 10 s; arriba, Resumen y
Últimas 10; la tarjeta de la **Reunión del grupo** con la Guía de camino y el calendario.

- **Fase 1 (ya):** todo lo que se ve y se siente, con un grupo de ejemplo que vive en el teléfono (personas dibujadas,
  nombres inventados), detrás de la interfaz `ClubsServidor`.
- **Fase 2 (espera las preguntas de Juan):** el servidor de verdad, grupos reales con invitación, avisos y el resumen con Alma.

## Historias de usuario
1. Como miembro de un grupo privado, puedo abrir Clubs desde el menú de Alma y ver mis grupos con cuántas notas nuevas tiene
   cada uno.
2. Como miembro, al entrar veo el círculo grande al centro con «N nuevas» y alrededor a las personas en tres órbitas, más
   cerca y más grandes las que hablaron hace poco.
3. Como miembro, toco el centro y escucho lo nuevo en orden: el video de quien habla (o su foto si mandó solo voz) con su
   nombre, y el círculo brilla y se mueve con su voz como la roca.
4. Como miembro, puedo pedir «Últimas 10» y escuchar las últimas diez notas seguidas.
5. Como miembro, puedo pedir «Resumen» y leer en pocas líneas lo que se habló desde mi última visita.
6. Como miembro, mantengo el botón y hablo con la cámara; al soltar se manda. O lo toco una vez, hablo y lo toco otra vez.
   El aro se llena y corta solo a los 10 s; si deslizo hacia arriba, se cancela.
7. Como miembro, puedo pasar a «Solo audio», mandar una foto o, como última opción, escribir un texto corto.
8. Como miembro, cuando mando una nota mi círculo viaja a la 1ª órbita y el último de la 1ª baja a la 2ª.
9. Como miembro, veo junto a cada persona el circulito de sus Moments y al tocarlo los miro sin que se corte la nota que suena.
10. Como miembro, puedo compartir al grupo un Moment desde Moments («Compartir en un grupo», la Puerta a Clubs).
11. Como miembro, cuando el grupo acuerda una reunión veo una tarjeta con «Guíame con el Mapa» y «Agregar a mi calendario».
12. Como miembro, puedo borrar una nota mía y salir del grupo.
13. Como anfitrión del grupo, puedo crear un grupo, ponerle nombre y foto, e invitar con un enlace.
14. Como anfitrión, puedo borrar cualquier nota y sacar a una persona.
15. Como persona invitada, abro el enlace, veo el grupo y quién me invitó, y entro con un toque («Nuevo» en la 1ª órbita).
16. Como miembro, el teléfono me avisa de lo nuevo según la regla que Juan elija.
17. Como miembro, durante una llamada con Alma las notas no suenan; con «Reducir movimiento» todo queda quieto.

## Tickets (una sola rama por repo: claude/clubs-grupo-privado)
| Fase | Ticket | Qué | Estado |
|---|---|---|---|
| 1 | H1 | Hub: la 065 al día (Clubs se desarrolla, «… by Alma», Body Skills), la 067, el glosario, «Clubs» en el menú (solo si la app avisa clubs) y este rastro | este PR |
| 1 | T1 | App: el armazón del módulo (`Clubs/`: modelo, Ventanilla, interfaz del servidor, grupo de ejemplo, lista de grupos, pantalla del grupo con huecos), la entrada desde Alma, «Probar Clubs» y los cascarones de T2 a T6 | PR de alma-app |
| 1 | T2 | El centro con la roca y las tres órbitas | sigue |
| 1 | T3 | Grabar: cámara con voz, solo audio, foto y texto | sigue |
| 1 | T4 | Escuchar: lo nuevo, Últimas 10 y quién habla | sigue |
| 1 | T5 | Moments en el grupo y la Puerta a Clubs | sigue |
| 1 | T6 | La Reunión del grupo: Guía de camino y calendario | sigue |
| 2 | T7 a T10 | El servidor, grupos de verdad, avisos y el resumen con Alma | espera las preguntas |
| 3 | T11 | Clubs como app aparte («Clubs by Alma») | espera a Juan |

## Preguntas para Juan (una a la vez; fase 2)
1. ¿Dónde guardamos las notas, fotos y videos de los grupos? (recomendada: un espacio aparte en Cloudflare, donde ya vive
   hub.spacioam.com; las otras: el Drive de Alma o el iCloud de cada persona).
2. ¿Quién puede estar en un grupo privado al principio? (recomendada: solo quienes ya entran a la app de Alma).
3. ¿Cómo avisa el teléfono? (recomendada: un solo aviso por grupo que se va juntando y nada de 22:00 a 8:00).

## Supuestos (cada uno se cambia en una línea)
- Una persona nueva se queda en la 1ª órbita 48 horas o hasta que hablen 5 personas más; la 2ª y la 3ª se ordenan por
  cuántas notas mandó cada quien en los últimos 14 días.
- Los Moments vigentes en el grupo son los de las últimas 24 horas.
- Cada quien borra sus notas; el anfitrión borra cualquiera y saca personas.
- La nota se transcribe en el teléfono de quien la manda y viaja con su texto y su envolvente de volumen.
- Durante una llamada con Alma, las notas no suenan.
