Librerías de Wearables (Decisión 236), copiadas para que en el origen del Hub no corra código servido por otros:
- three 0.170.0 (MIT, LICENSE-three.txt): `three.module.min.js`, `loaders/`, `utils/`. Estas dos van compactadas con esbuild 0.24.0
  (`--minify --format=esm --legal-comments=none`) y en GLTFLoader la imagen de prueba de AVIF es `data:,` (el modelo no la usa).
- Draco (Google, Apache 2.0, https://github.com/google/draco), de three 0.170.0: `draco/`. Va el decodificador en `.js`:
  el Hub no publica archivos `.wasm` (`EXT_HUB` en `.github/cupo_kv.py`).
- MediaPipe Tasks Vision 0.10.20 (Google, Apache 2.0, https://github.com/google-ai-edge/mediapipe): `vision_bundle.js` (sin su línea de
  sourceMappingURL) y `vision_wasm_internal.js`. Su `.wasm` (9,5 MB) se lee de jsdelivr con la misma versión.
Para actualizar: cambia las tres a la vez, con las huellas de `.github/wearables.js`.
