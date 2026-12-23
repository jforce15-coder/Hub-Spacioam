# Recibir: sonidos-de-alma
**Pedido tal cual:** «Quiero que le agreguemos estos bells.controls themselves, este efecto para nuestro sonido cuando inicia
una llamada y cuando finaliza una llamada… también efectos para la barra de navegación, la barra de arriba y el Island Bar:
cuando se expande, cuando se encoge, cómo suena… deberían de tener pesos distintos, materiales distintos, sonidos distintos…
minimalistas, no intrusivos, sutiles, discretos… no sobrecargar con sonidos, sino que sólo para algunos momentos
importantes» (Juan, 18-dic-2026, chat de Claude, con un video de TikTok).

**En una frase, con palabras del glosario:** Sonidos nuevos para el inicio y el fin de la llamada con Alma (la señal de Alma),
y un sonido propio, muy bajo, para la **isla**, la **barra de arriba** y la **barra de abajo** al abrirse y cerrarse, y para
un botón clave; cada uno con el material de su pieza.

**Para quién es y qué le pasa hoy:** El administrador principal. Hoy suenan dos archivos (alma-app
`Alma/Recursos/Sonidos/alma-inicio.wav` y `alma-fin.wav`, por `VozNativa.sonido`); la isla y las barras no suenan.

**Qué se sabe ya (hechos con su fuente):**
- El video (robot `ver_video`, 18-dic-2026): un niño arma en un sintetizador un pad y luego lo vuelve campana: «bells have
  crazy frequencies» (parciales que no son armónicos, una campana FM) y conecta un LFO a su propia velocidad: «it controls
  itself… I just made bells that control themselves». El efecto: una campana que entra con un pequeño deslizamiento de tono
  («woo») y lleva un vaivén cuya velocidad cambia sola.
- El material de cada pieza ya existe en el movimiento (`js/alma-fisica.js`, MATERIAL): sólido, vidrio y líquido (la barra de
  arriba y los menús, Decisión 040). La isla es elástica, de gelatina (glosario: Isla simulada; `AlmaIslaReglas.elastica`).
- Ya decidido sin sonido: el **Gesto de la roca**, el **Aviso del halo** y el **Invitado del mes** (glosario).
- `VozNativa.sonido` ya impide el mismo sonido dos veces en 2,5 s.

**Qué no se sabe todavía:** qué familia de sonido le gusta a Juan (A · B · C, decisión visual por oído: banco
`pv:17X-SAShvdMYolx2lPcWI0jRopeiv6jmV`, registro `pjmxsve4ha873`).
