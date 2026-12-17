FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /repo/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# App code + shared catalog + skills (paths are repo-relative by design)
COPY backend/app ./app
COPY shared /repo/shared
COPY skills /repo/skills

ENV ACE_DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
