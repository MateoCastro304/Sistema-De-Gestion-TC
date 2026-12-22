# ─────────────────────────────
# 0. Base: dependencias de ejecución
# ─────────────────────────────

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/srv \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /srv

# Las dependencias salen de pyproject.toml y van antes que el código: un cambio en app/ no las reinstala.
COPY pyproject.toml ./
RUN python -c "import tomllib; print(*tomllib.load(open('pyproject.toml', 'rb'))['project']['dependencies'], sep='\n')" \
    > /tmp/requirements.txt \
    && pip install -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt

# ─────────────────────────────
# 1. Test: lint, formato y pytest
# ─────────────────────────────

FROM base AS test
RUN python -c "import tomllib; print(*tomllib.load(open('pyproject.toml', 'rb'))['project']['optional-dependencies']['test'], sep='\n')" \
    > /tmp/requirements.txt \
    && pip install -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt
COPY app ./app
COPY tests ./tests
RUN useradd --system --no-create-home converter
USER converter
CMD ["sh", "-c", "ruff check --no-cache . && ruff format --no-cache --check . && pytest"]

# ─────────────────────────────
# 2. Producción: sin root
# ─────────────────────────────

FROM base AS production
COPY app ./app
RUN useradd --system --no-create-home converter
USER converter
EXPOSE 8090
# Un solo proceso: la guarda de "un trabajo a la vez" vive en memoria.
CMD ["uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8090", "--workers", "1"]
