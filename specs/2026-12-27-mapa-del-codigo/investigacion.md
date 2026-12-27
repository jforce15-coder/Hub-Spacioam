# Investigación: mapa-del-codigo
- CodeGraph 1.6.7 (`@colbymchenry/codegraph`, MIT): índice local con tree-sitter en `.codegraph/`, CLI y servidor MCP
  (`query`, `node`, `callers`, `callees`, `impact`, `explore`, `context`). Corre sin red y sin llaves.
- Indexó una copia del Hub (sin `.git`) en 26 s: 1 065 archivos, 46 888 símbolos, 151 060 relaciones. Nada se instaló en el repo.
- `explore` con palabras en español trae mucho ruido (25 000 caracteres para una pregunta); `node` y `callers` sobre un
  nombre exacto sí son precisos.
- Ojo: guarda por defecto una cola de uso anónimo (`~/.codegraph/telemetry-queue.jsonl`: solo qué comando y cuántas veces,
  sin código ni rutas). Si algún día vuelve, se corre con la telemetría apagada.
