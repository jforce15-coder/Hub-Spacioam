# Recibir: Clubs, la plataforma social (evaluar)

**Pedido tal cual:** «Clubs es una plataforma aparte enlazada a todos: lo social de Movement, clubes de negocio o profesión, y
eventos y conciertos con Moments. Falta evaluarla (cuentas para gente de afuera, servidor, moderación, reglas de Apple, costo al
mes) antes de construir» (Juan, 16-dic-2026, en la sesión; registro de proyectos). Llegó por Alma el 22-dic-2026 como
«Seguir» del proyecto (issue #2027).

**En una frase, con palabras del glosario:** decidir con evidencia cómo pasa **Clubs** del grupo de ejemplo (fase 1, ya en
alma-app) a **Grupos privados** de verdad: quién entra, dónde se guarda, cómo se cuida, qué pide Apple y cuánto cuesta al mes.

**Para quién es y qué le pasa hoy:** para Juan y para quienes él invite a un grupo. Hoy el **Grupo privado** se ve y se siente
completo, pero solo con el grupo de ejemplo que vive en el teléfono: nadie puede invitar ni entrar (`ClubsFallo.soloConServidor`
en alma-app `Clubs/ClubsServidor.swift`).

**Qué se sabe ya (hechos con su fuente):**
- La fase 1 está unida: T1 a T6, T12 (capa privada), notas de 30 s y la Carpeta del grupo (T18): alma-app #365, #368, #369,
  #370, #372, #373, #377, #379 y #384.
- La pantalla solo conoce la interfaz `ClubsServidor`; la red vivirá solo en `ClubsServidorNube` (Decisión 067).
- Tinta de Juan del 17-dic-2026 (registro): **P4** una persona sale por votación cuando los votos de «Sacar» pasan de la mitad
  del peso de todo el grupo, con 48 h para votar; **P5** voto secreto: se ve el peso de cada persona y la barra del total, nunca
  qué votó cada uno; **P7** la Carpeta del grupo va con cifrado de punta a punta y el **Resumen del grupo** lo arma cada teléfono (cifrar
  también las notas sale de ahí: si el resumen lo arma el teléfono, el servidor no lee las notas; esa extensión es elección de Claudio).
- «El tema de costos lo vemos después» (Juan, 16-dic-2026, Decisión 067).

**Qué no se sabe todavía:** quién puede estar en un grupo de verdad (solo cuentas de Alma o también gente de afuera), quién
responde los reportes y con qué textos legales; cómo avisa el teléfono.
