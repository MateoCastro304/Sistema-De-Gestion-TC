#!/bin/sh
# Chequeo de deriva del entorno de producción: correr DESPUÉS del `git pull` y ANTES del `up`.
#
# Construye la imagen nueva del backend y corre solo su validación del entorno
# (backend/src/config/env.validation.ts) en un contenedor descartable, con el mismo
# env_file, environment y secretos que va a tener el backend real. Si falta una variable
# o un archivo de secreto, termina con error y el backend que está corriendo sigue atendiendo.
#
# Valida infrastructure/docker/.env.prod y los archivos de infrastructure/docker/secrets/.
# Uso:  sh infrastructure/docker/check-env.sh
#       make prod-check-env
set -eu

DOCKER_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DOCKER_DIR"

# Siempre .env.prod: es el env_file fijo del backend en docker-compose.prod.yaml.
if [ ! -f .env.prod ]; then
  echo "check-env: no existe $DOCKER_DIR/.env.prod (copialo de .env.example)" >&2
  exit 1
fi
DC="docker compose -f docker-compose.yaml -f docker-compose.prod.yaml --env-file .env.prod"

echo "check-env: construyendo la imagen del backend..."
$DC build -q backend

# Con --no-deps no levanta postgres ni el conversor: solo se valida la configuración. Compose crea
# la red y el volumen del proyecto si no existen (en la EC2 ya existen).
# reflect-metadata primero: los decoradores de la validación lo necesitan (en la app lo carga Nest).
echo "check-env: validando el entorno con la imagen nueva..."
if $DC run --rm --no-deps -T backend node -e '
  require("reflect-metadata");
  try {
    require("./dist/config/env.validation").validate(process.env);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
'; then
  echo "check-env: ✅ el entorno de producción está completo"
else
  echo "check-env: ❌ el entorno de producción no pasa la validación (errores arriba). No hagas el up." >&2
  exit 1
fi
