# Consejo: estudio-motion
Consejo · backend + imagen · 7 expertos · 1 ronda (sin herramienta de subagentes en esta sesión: cada experto revisó por separado con su lista)
Marta · Funcionalidad         MEDIO anotado: si GitHub acepta el lanzamiento pero el workflow nunca corre, el video queda «atascado» (se ve en hacer_video_estado a los 45 min) y a Alma no le llega un aviso
Raúl · Funciones de Alma      OK (reusa Ver video, generarImagen_, vozVozId_; «Estudio de motion» y «Guion de video» en el glosario; archivo motion.js para no chocar con el Mini estudio)
Mateo · Calidad y técnicas    ALTO arreglado: el log público del workflow imprimía el motivo del error (podía llevar texto del guion); ahora solo el tipo y el detalle va al Hub, con su check
Hugo · Rendimiento            OK (tope antes de cada voz e imagen, reuso en reintentos, cada llamada al Hub corta; render gratis)
Elena · Imágenes              OK (arte por la Ruta propia, 2K en el formato del video, sin texto ni caras; texto sobre la imagen con velo)
Bruno · Diseño y estilo       MEDIO arreglado: el estilo noche usaba un negro a ojo; ahora el negro mate del estilo clay y la tinta. BAJO anotado: los colores están copiados de ds/tokens en armar.py
Ofelia · Memoria              BAJO anotado: ALMA_MOTION crece una fila por video (chica); el guion vive en Drive, nunca en el repo
Seguridad (revisor)           OK con el arreglo de Mateo; HyperFrames sin telemetría; la llave solo por secreto
Resultado                     OK, listo para entregar
