# ─────────────────────────────
# LibreDWG: solo `dwg2dxf`, compilado desde el fuente de GNU (ADR-026)
# ─────────────────────────────

FROM python:3.12-slim AS libredwg
RUN apt-get update && apt-get install -y --no-install-recommends build-essential pkg-config curl xz-utils ca-certificates
WORKDIR /build
# LibreDWG es GPL-3: se ejecuta como proceso aparte, sin enlazarse.
RUN curl -fsSLO https://ftp.gnu.org/gnu/libredwg/libredwg-0.15.tar.xz \
    && echo "0be320387464f1ef272cd0fdfe89ef3cebe2f9e01de53371a98e4baf6e7784ac  libredwg-0.15.tar.xz" | sha256sum -c - \
    && tar -xf libredwg-0.15.tar.xz --strip-components=1
# Sin escribir DWG ni JSON y con `-O1`: compila en una quinta parte del tiempo y `dwg2dxf` da el mismo DXF.
RUN ./configure --disable-bindings --disable-python --disable-shared --disable-docs --disable-write --disable-json \
        CFLAGS=-O1 >/dev/null \
    && make -j"$(nproc)" -C src >/dev/null \
    && make -j"$(nproc)" -C programs dwg2dxf >/dev/null \
    && strip programs/dwg2dxf

# ─────────────────────────────
# gltf-transform: la compresión Draco de los modelos 3D (ADR-026)
# ─────────────────────────────

FROM node:22-slim AS gltf-transform
RUN --mount=type=cache,target=/root/.npm \
    npm install -g --no-fund --no-audit @gltf-transform/cli@4.5.1

# ─────────────────────────────
# 0. Base: dependencias de ejecución
# ─────────────────────────────

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/srv \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /srv

# La fuente con la que se escriben los textos de los planos, el OpenGL de Mesa con el que VTK dibuja las
# miniaturas 3D sin pantalla, y Pango, con el que WeasyPrint arma el informe de cotización.
RUN apt-get update && apt-get install -y --no-install-recommends \
        fonts-dejavu-core libegl1 libegl-mesa0 libgl1 libsm6 libxext6 libxrender1 \
        libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=libredwg /build/programs/dwg2dxf /usr/local/bin/dwg2dxf
COPY --from=gltf-transform /usr/local/bin/node /usr/local/bin/node
COPY --from=gltf-transform /usr/local/lib/node_modules/@gltf-transform /usr/local/lib/node_modules/@gltf-transform
RUN ln -s ../lib/node_modules/@gltf-transform/cli/bin/cli.js /usr/local/bin/gltf-transform

# Las dependencias salen de pyproject.toml y van antes que el código: un cambio en app/ no las reinstala.
COPY pyproject.toml ./
# La caché de pip queda fuera de la imagen: al sumar una dependencia no se vuelve a bajar el resto.
RUN --mount=type=cache,target=/root/.cache/pip \
    python -c "import tomllib; print(*tomllib.load(open('pyproject.toml', 'rb'))['project']['dependencies'], sep='\n')" \
    > /tmp/requirements.txt \
    && pip install -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt

# ─────────────────────────────
# 1. Test: lint, formato y pytest
# ─────────────────────────────

FROM base AS test
RUN --mount=type=cache,target=/root/.cache/pip \
    python -c"import tomllib; print(*tomllib.load(open('pyproject.toml', 'rb'))['project']['optional-dependencies']['test'], sep='\n')" \
    > /tmp/requirements.txt \
    && pip install -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt
COPY app ./app
COPY tests ./tests
RUN useradd --system --no-create-home converter
USER converter
# El usuario no tiene carpeta propia: Fontconfig guarda su caché en /tmp.
ENV XDG_CACHE_HOME=/tmp/cache
CMD ["sh", "-c", "ruff check --no-cache . && ruff format --no-cache --check . && pytest"]

# ─────────────────────────────
# 2. Producción: sin root
# ─────────────────────────────

FROM base AS production
COPY app ./app
RUN useradd --system --no-create-home converter
USER converter
# El usuario no tiene carpeta propia: Fontconfig guarda su caché en /tmp.
ENV XDG_CACHE_HOME=/tmp/cache
EXPOSE 8090
# Un solo proceso: la guarda de "un trabajo a la vez" vive en memoria.
CMD ["uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8090", "--workers", "1"]
