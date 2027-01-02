# 274 · La Portada con título: una palabra gigante mezclada con la foto, en una sola pieza
**Estado:** vigente
**Fecha:** 2-ene-2027 · **Quién decidió:** Juan

## Contexto
Juan vio las portadas de prueba y dijo: «Me gustaron los títulos implementemos». Entre las letras eligió «Editorial» y pidió «Viste a
alma acorde al título». La quiere en todas las secciones de Alma, también en las que todavía no existen.

## Decisión
- Una sola pieza (`js/sa-portada.js`; en la app, `PortadaSeccion`) y una sola tabla: la palabra, el color y la foto de cada sección. Para
  cambiar una foto se cambia su renglón.
- La letra de portada (Libre Caslon Condensed negrita, solo mayúsculas, 3 KB) va solo en la palabra gigante. Completa la 266: todos los
  demás títulos siguen en la letra de Alma.
- El color sale de la foto (la ropa o la comida) y se lee: 4.5:1 sobre la página (4.2:1 sobre el papel de la foto; es letra gigante).
- La foto va por delante y tapa un cuarto de la letra como mucho; nunca una cara. «Fe» se abre y la cabeza pasa por en medio.
- De pie, la palabra a lo ancho y la foto debajo. Acostado, la palabra a un lado y la foto entera al otro, sin cortarla.
- Una sección sin foto lleva la palabra sola, a lo ancho. Una que todavía no existe tiene su renglón y no se ve en ningún lado.
- Hoy: Cocina (con foto) y Mi cuerpo en la app (sin foto). Health espera: su primera pantalla es el cuerpo en 3D (247 y 263).

## Por qué
- Las medidas salen de CSS (`cqw` y `svh`) y el lugar queda apartado antes de que llegue la foto: nada salta al abrir ni al girar.
- Dos archivos webp por foto (fondo con su trama y recorte) pesan menos que una foto entera con transparencia.

## Lo que no se toca
- Las fotos privadas nunca van en el repo, que es público: la tabla solo guarda su encuadre y quien
  llama entrega los tres archivos (`archivos`) después de entrar con la cuenta. Sin ellos sale la foto del repo o la palabra sola.
- La letra no trae minúsculas ni números: otra palabra con otro signo se ve con la letra de respaldo.
- `em` es el ancho medido de la palabra: si cambia la palabra, cambia ese número.
- La foto lleva `alt` vacío: quien escucha la pantalla oye la palabra una vez.

## Dónde vive
`js/sa-portada.js`, `js/alma-cocina-entrada.js`, `ds/tokens/fonts.css`, `.github/portada-titulo.js`. En la app de Alma, la pieza PortadaSeccion.
