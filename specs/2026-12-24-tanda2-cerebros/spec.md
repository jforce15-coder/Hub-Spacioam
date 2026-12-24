# Tanda 2 · cerebros, orquestador y voz · parte 1: cambiar de cerebro sin perder el trabajo

## Problema
Juan quiere cambiar de cerebro sin perder el trabajo. El relevo (Decisión 149) ya deja seguir donde quedó el anterior, pero si
Claudio por la API se corta (tiempo, límite de uso, error), lo que escribió y no subió se borra con la máquina de GitHub.

## Solución
Al cortarse, un paso del workflow sube lo no subido a su rama `claude/…` (sin llaves ni datos personales) y lo anota en el relevo.
Decisión 191.

## Historias de usuario
1. Como administrador, si Claudio se corta a mitad de un trabajo, el siguiente cerebro sigue con lo que ya estaba escrito.
2. Como administrador, nada de lo guardado llega a `main` sin su PR y sus revisiones.
3. Como administrador, nada privado sube a GitHub por guardar a la carrera.

## Árbol (tinta · niebla)
- A dónde sube → su rama `claude/…`, o `claude/guardado-<id>` si estaba en main (Claude, técnica).
- Qué no sube → archivos con forma de llave, más de 1 MB, o lo que cae en las reglas `llave`, `llave-de-respaldo`, `dato-personal`.
- Orden del resto de la tanda (tinta, Juan 23-dic): orquestador, aviso de capacidad, IA local, voz y transcripción, en partes siguientes.

## Tickets
- T1 · `.github/claudio/claudio.py guardar` + paso en `claudio.yml` + `correcciones.js --privado` + prueba `.github/claudio-guardar.py`.
