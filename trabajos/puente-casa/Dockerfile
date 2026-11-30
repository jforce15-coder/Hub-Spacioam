# Puente de la casa (Cloud Run «puente-casa», #1132). Python 3.13 sin nada más que lo de requirements.txt.
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --no-create-home puente
COPY main.py frases.json ./
USER puente
CMD ["python", "/app/main.py"]
