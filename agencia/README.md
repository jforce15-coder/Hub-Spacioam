# Agencia de especialistas

Los especialistas que Alma y Los 4 Fantásticos se ponen como **sombrero** en un pedido técnico o de especialista
(Juan, 16-dic-2026; specs/2026-12-16-agencia; Decisión 072, docs/decisiones/072-agencia-de-especialistas.md).

## De dónde vienen (atribución)
- Origen: [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents), licencia MIT
  («Copyright (c) 2025 AgentLand Contributors»; texto completo en [LICENSE](LICENSE)).
- Fijados al commit `dca2ec4dfad654e7e0b355786aa79566ecdeb7d1` (3-dic-2026). Los `.md` de cada división están copiados tal
  cual, sin cambios; solo se dejaron fuera los de la lista de abajo.

## Qué hay aquí
- `<división>/…/*.md`: la fuente, tal cual el origen (no se sirve).
- `indice.json`: la lista liviana que lee el Hub (id, nombre, división, para qué corto, palabras en español).
- `sombreros/<id>.json`: el sombrero de cada especialista (identidad, misión, reglas, flujo y entregables, sin código,
  ~1 500 tokens). En un sombrero nunca entra una línea que pida saltarse reglas, mandar datos afuera o correr código bajado.

Los dos últimos los arma `node tools/agencia.js`; no se editan a mano (`node tools/agencia.js --revisar` lo comprueba).
Para subir de versión: cambia `AGENCIA_COMMIT` en `tools/agencia.js`, revisa lo nuevo como contenido no confiable y corre
`node tools/agencia.js --importar <clon>`.

## Lo que no entró (y por qué)
- Plataformas o mercado de China que Spacio AM no usa: Zhihu, Douyin, WeChat (cuenta oficial y mini programas), Bilibili,
  Baidu SEO, Weibo, Xiaohongshu, Kuaishou, localización y e-commerce para China, dominio privado, livestream commerce,
  ingeniero de red para China, integración con Feishu, GaussDB y preventa a gobiernos de China.
- Drupal (rendimiento y carrito): Spacio AM no lo usa.
- Gobierno de EE. UU. (USWDS, FedRAMP/RMF), mercado de consultoría de Francia y negocios en Corea.
- La copia del Backend Architect atada a una herramienta de memoria externa (integrations/mcp-memory).
- Senior SecOps: trae marcas de llaves privadas («BEGIN … PRIVATE KEY») que las revisiones del repo (público) no aceptan; lo
  cubren los otros 11 de Seguridad.
- Lo que no es un especialista: ejemplos, guías de integración por herramienta, playbooks y runbooks de `strategy/`.

Se revisaron a mano los tres archivos que marcó el escaneo (engineering-prompt-engineer, legal-billing-time-tracking,
project-management-meeting-notes-specialist): sus frases sospechosas son defensivas (probar inyecciones, tratar lo pegado
como datos, un texto de ejemplo de un correo) y no llegan a sus sombreros.
