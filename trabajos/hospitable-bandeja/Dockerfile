# Trabajo en la nube «hub-hospitable-bandeja» (Cloud Run Job). Node 20 sin dependencias: solo se copia el código.
FROM node:20-slim
WORKDIR /app
COPY package.json index.mjs ./
USER node
CMD ["node", "/app/index.mjs"]
