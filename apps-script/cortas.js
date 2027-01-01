/* Formas cortas de lo que se escribe cientos de veces. En el código se sigue escribiendo la llamada larga de siempre:
   traslado/acortar.js (CORTAS_) la cambia por estas al publicar, y el Hub sube ~55 KB menos (1-ene-2027).
   Cada una va en una sola línea y hace solo eso: así la reconoce el acortador. Si se quitan, el Hub sube con la llamada larga.
   Decisión 021 (docs/decisiones/021-codigo-compactado.md). */
function Pr_() { return PropertiesService.getScriptProperties(); }
function Ca_() { return CacheService.getScriptCache(); }
function Fd_(a, b, c) { return Utilities.formatDate(a, b, c); }
