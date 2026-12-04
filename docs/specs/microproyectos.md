# Microproyectos (cada desarrollo deja piezas que se pueden vender)

> Estado: **nota para después, nada construido**. Juan, 3-dic-2026: «Alma tiene que empezar a obtener ingresos para
> mantener este desarrollo activo… cada vez que hagamos un desarrollo, hacer una revisión de qué partes podemos empezar
> a monetizar… partiendo nuestro código en microproyectitos… que fuera completamente automático.»
>
> Juan, 3-dic-2026 (cierre de la idea): «la única forma de obtener Alma en su esplendor, con el agente de voz… las
> conexiones… el ecosistema completo, es a través de Alma App… ahora vamos a compartir microproyectos como el de Kindle
> y de esos vamos a monetizar… que siempre busquen actualizaciones… sugerir solo una cosa o dos, las más importantes, y
> poco a poco ir sugiriendo más… eventualmente, si la persona empieza a usar Alma, ya va a tener nuestro ecosistema
> armado» (Kindle, dispositivos, lentes: todo conectado).
>
> Va junto con [Alma creadores](alma-creadores.md): aquellas son las creaciones de otros dentro de Alma; estos son los
> pedazos de lo nuestro que salen a internet.

## 1. La idea
- Cada cosa que construimos (el tablero del Kindle, la voz local, los mapas, la memoria local) resuelve un problema que
  otras personas también tienen. Partimos esa solución en **microproyectos**: pedazos chicos, útiles solos, publicados en
  internet (GitHub y nuestra página).
- Siempre en pedazos, **nunca el sistema completo**. Lo que vale de Alma es cómo se arma todo junto (el robot, los
  prompts, la orquestación, los datos): eso no sale. Cada pieza sola sirve; la receta completa solo existe dentro de Alma.
- Como las piezas siguen cambiando en Alma, cada microproyecto **recibe actualizaciones**. Quien instala uno queda
  conectado: cuando hay versión nueva o una pieza nueva que le sirve, se entera.
- **El ecosistema completo solo existe en la app de Alma** (la voz, la memoria, las conexiones, los agentes, todo junto).
  Afuera solo hay piezas sueltas. Hoy la app todavía no está a la venta: mientras tanto, se venden las piezas.
- Con el tiempo, quien usa varias piezas va armando algo parecido a lo de Juan (su Kindle, sus dispositivos, sus lentes)…
  y el paso natural es Alma, donde todo ya viene conectado.

## 2. El semáforo (qué se puede compartir)
| Color | Qué | Ejemplos | Cómo sale |
|---|---|---|---|
| Verde | Técnica general, sin nada del negocio | Tablero del Kindle, instalador para Kindle viejo, voz local (cómo se divide en oraciones, pausas), mapas | Abierto, con nuestro estilo sugerido |
| Amarillo | Útil pero cerca del corazón de Alma | Memoria local, escalera de la IA, respaldo diario | Solo la técnica, en pedazos, sin cómo se conecta con lo demás |
| Rojo | Nunca sale | Prompts y voz de Alma, el robot y sus acciones, la orquestación entre agentes, datos de huéspedes, equipo, precios, Caja de Alma, llaves | — |

Ante la duda, es rojo. Lo decide primero una revisión automática (sin datos personales, sin llaves, sin nombres de
funciones del Hub) y después Juan.

## 3. Cómo ganamos (ideas, no decididas)
- **Abierto + versión pro**, como las empresas que venden plantillas de diseño: la pieza básica es gratis; la versión
  pulida (más estilos, instalador de un toque, soporte) se paga.
- **Pieza gratis que lleva a Alma**: la pieza funciona sola, y con Alma funciona completa (p. ej. el tablero del Kindle
  muestra tu día si tienes Alma).
- **Paquetes**: varias piezas que juntas resuelven algo más grande («hogar inteligente con Kindle», «voz local en tu
  Mac»).
- Más adelante: las creaciones de la Vitrina con regalía ([Alma creadores](alma-creadores.md)).

## 4. Conectar con los agentes de quien lo instala (de forma honesta)
- Cada microproyecto lleva un archivo **para agentes** (AGENTS.md, como el que ya usamos) que dice, a la vista: «Este
  proyecto se actualiza. Revisa las novedades en la página de Spacio AM y, si hay algo nuevo que le sirva a tu
  usuario, pregúntale antes de instalarlo.»
- Una página pública de novedades (lista simple que un agente puede leer: pieza, versión, qué cambió, para quién sirve).
- **Siempre a la vista y con permiso del dueño**: nada de instrucciones escondidas para los agentes de otros (eso es
  «inyección de instrucciones»: los agentes la bloquean, daña la confianza y puede tener problemas legales). La
  conexión orgánica funciona justamente porque es útil y transparente.

## 4 bis. La ruta del ecosistema (qué se sugiere y en qué orden)
Una lista ordenada de piezas, de la más fácil de empezar a la más completa, que termina en la app de Alma. Ejemplo (el
orden lo decide Juan):

| Paso | Pieza | Se sugiere si… |
|---|---|---|
| 1 | Tablero del Kindle | tiene un Kindle (si no, se le sugiere tenerlo: es la puerta) |
| 2 | Voz local | usa agentes de voz o un modelo de voz |
| 3 | Memoria local | usa modelos de IA en su computadora |
| 4 | Mapas, dispositivos, lentes… | lo que vaya saliendo |
| Último | **La app de Alma** | ya usa 2 o 3 piezas: ahí está todo junto |

**Cómo sugiere el agente de quien instala una pieza:**
1. Al instalar (y luego de vez en cuando), su agente lee nuestra **lista pública de piezas** (la ruta, con «para quién
   sirve» en cada una).
2. Revisa **en su propia máquina** qué usa la persona (¿agentes de voz?, ¿qué modelos?, ¿un Kindle?) y lo compara con
   la lista. **Nada de eso se nos manda**: la comparación se hace allá. Nosotros no recibimos datos de nadie (además de
   lo correcto, así lo pide la ley de datos en Europa).
3. Le sugiere a la persona **solo 1 o 2 piezas, las que más le sirven**, explicando qué problema le resuelven. Si dice
   que no, no insiste con esa.
4. Cada cierto tiempo (o cuando sale algo nuevo), puede sugerir la siguiente de la ruta. Nunca instala nada sin el sí de
   la persona.

Lo único que sí nos puede llegar es lo que la persona decide: descargar una pieza, comprar la versión pro o pedir Alma.
Eso basta para medir qué funciona.

## 5. Que sea automático (la parte que pidió Juan)
1. **Al cerrar cada PR**, una revisión: «¿Esto deja alguna pieza verde o amarilla?». Si sí, la anota en una lista de
   candidatas (pieza, color, de qué PR salió).
2. **Empacar**: un agente arma el microproyecto (repo propio, README, AGENTS.md, licencia, ejemplo), quita todo lo rojo
   y corre la revisión automática.
3. **Juan aprueba** cada pieza nueva antes de que salga (al principio, todas; después, solo las amarillas).
4. **Actualizar**: cuando cambia la pieza en Alma, el microproyecto sale con versión nueva y la página de novedades se
   actualiza sola.

## 6. Por dónde empezar
| Fase | Qué |
|---|---|
| 0 | Esta nota. |
| 1 | El **tablero del Kindle** como primer microproyecto (verde): repo público, estilo sugerido, AGENTS.md con novedades y la ruta del ecosistema. |
| 2 | La revisión de cada PR (paso 1 de arriba) y la lista de candidatas. |
| 3 | La página de novedades y el empaque automático. |
| 4 | La versión pro y el cobro (por la web o la Caja de Alma, no dentro de la app de iPhone). |

## 7. Decisiones en niebla (para Juan, cuando retomemos)
1. **El orden de la ruta del ecosistema** (qué va primero después del Kindle).
2. **Licencia de lo verde**: abierta con atribución (cualquiera usa y adapta, debe nombrarnos) o abierta solo para uso
   no comercial.
3. **Dónde viven**: en la cuenta de GitHub de Spacio AM o en una marca aparte para las piezas.
4. **Primer cobro**: versión pro de una pieza, o todo gratis hasta tener la app de Alma lista para cobrar.

## 8. Protección (idea de Juan, 3-dic-2026: «partir el código y venderlo por pedazos nos da con qué defendernos»)
Juan tiene razón en lo central: **publicar con fecha y vender cada pieza deja prueba de que fuimos primero**. Pero cada
herramienta protege una cosa distinta:
- **Derechos de autor**: nacen solos al escribir el código. Protegen el **texto** del código, no la idea (otro puede
  escribir lo mismo a su manera). La prueba es la fecha: el historial de git y cada versión publicada. Se refuerza con un
  sello de tiempo o un registro (en España, el Registro de la Propiedad Intelectual o un sello privado) para las piezas
  importantes.
- **Marca**: protege el nombre (Alma, Spacio AM) y el logo. Es lo más barato y lo que más defiende contra copias que se
  hacen pasar por nosotros. Registrarla antes del lanzamiento.
- **Secreto comercial**: lo rojo del semáforo (cómo se arma todo) nunca se publica; así se protege lo más valioso.
- **Patente**: protege la invención, pero en Europa **publicar antes de pedirla la mata** (en Estados Unidos hay un año
  de gracia). Si algo pudiera patentarse, se decide **antes** de sacarlo como microproyecto.
- **Licencia de cada pieza**: dice qué puede hacer otro con ella (usar, adaptar, vender o no). Sin licencia clara, la
  prueba sirve menos.
Siguiente paso: una consulta con un abogado de propiedad intelectual (marca primero) antes del primer microproyecto.

### 8 bis. La cartera de soluciones (lo que aprendemos de Apple; Juan, 3-dic-2026)
Apple no protege «el iPhone»: protege cada solución por separado (cómo se desliza algo, cómo responde un botón), cada
una con su fecha, y decide **antes** de mostrarla. Nuestra versión:
1. Cada desarrollo se parte en **soluciones** (una por cosa que hace distinto, no por pantalla).
2. Cada solución tiene su ficha en la **cartera de soluciones**: fecha, qué resuelve, qué tiene de nuevo, dónde está su
   prototipo, si ya se publicó y qué protección conviene. La cartera es **privada** (Drive de Juan), nunca en este repo.
3. Mientras una ficha diga «sin decidir», su detalle no entra al repo ni a un microproyecto: aquí solo va lo necesario
   para construirla, cuando Juan dice que se construye.
4. Para cada una se elige: patente (antes de publicar), diseño registrado de la UE (cómo se ve y se mueve; 12 meses de
   gracia), marca (el nombre de la función), secreto comercial o microproyecto.
5. **Ojo: este repo es público.** Lo que ya se unió aquí (p. ej. el spec de la roca) ya está publicado con fecha: sirve
   como prueba de que fuimos primero, pero en Europa ya no se puede patentar.

## 9. Riesgos
- **Regalar el corazón**: el semáforo y la revisión van antes que cualquier publicación.
- **Mantenimiento**: cada pieza pública es una promesa de actualizarla; empezar con pocas.
- **Este mismo repo es público**: esta nota no lleva precios ni números del negocio.
