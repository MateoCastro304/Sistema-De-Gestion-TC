# ============================================================================
# Makefile — Tornería Castro
# Shortcuts to run docker-compose commands for development and production.
# Execute `make help` to see the list of available commands.
#
# Qué levantar según el rol (perfiles de infrastructure/docker/docker-compose.dev.yaml):
#
#   Frontend con mocks    make frontend-up    solo el frontend, sin backend ni DB
#   Backend               make backend-up     postgres + migrate + backend
#                         make storage-up     + SeaweedFS y conversor (si se tocan archivos)
#   Frontend con API real make dev-up         todo el núcleo + storage (sin tools)
#   Adminer y Swagger     make tools-up       perfil "tools"
#
# Mantenimiento sin borrar volúmenes:
#   Cambió el .env        make env-reload     (backend-env / frontend-env)
#   DB limpia             make db-reset       (no toca SeaweedFS)
#   Dependencias nuevas   make deps           (backend-deps / frontend-deps)
# ============================================================================

.DEFAULT_GOAL := help

# ---- Env and Compose Paths ------------------------------------------------
COMPOSE_BASE  := infrastructure/docker/docker-compose.yaml

COMPOSE_DEV   := infrastructure/docker/docker-compose.dev.yaml
COMPOSE_PROD  := infrastructure/docker/docker-compose.prod.yaml
COMPOSE_TEST := infrastructure/docker/docker-compose.test.yaml

ENV_DEV       := infrastructure/docker/.env.dev
ENV_STORAGE_DEV := infrastructure/docker/.env.storage.dev
ENV_PROD      := infrastructure/docker/.env.prod
ENV_TEST			:= infrastructure/docker/.env.test

ENV_EXAMPLE         := infrastructure/docker/.env.example
ENV_STORAGE_EXAMPLE := infrastructure/docker/.env.storage.example

# .env.storage.dev va aparte: solo para interpolar en el compose. El backend
# carga .env.dev con env_file y no tiene que ver esas credenciales.
DC_DEV  := docker compose -f $(COMPOSE_BASE) -f $(COMPOSE_DEV)  --env-file $(ENV_DEV) --env-file $(ENV_STORAGE_DEV)
DC_PROD := docker compose -f $(COMPOSE_BASE) -f $(COMPOSE_PROD) --env-file $(ENV_PROD)
DC_TEST := docker compose -f $(COMPOSE_BASE) -f $(COMPOSE_TEST) --env-file $(ENV_TEST)

# Perfiles de dev. Un servicio con perfil es invisible para up, stop, down, ps,
# logs y exec mientras su perfil no esté activo.
#   storage: seaweed, storage-init, backup
#   tools:   adminer, openapi-build, openapi-docs
DC_STORAGE := $(DC_DEV) --profile storage
DC_TOOLS   := $(DC_DEV) --profile tools

# Con todos los perfiles activos: stop, nuke y ps sólo ven los servicios de los
# perfiles activos, así que sin esto Adminer, Swagger y SeaweedFS quedarían
# corriendo después de un dev-stop o un nuke.
DC_ALL     := $(DC_DEV) --profile "*"

# Segundos que esperan backend-up, backend-env y backend-deps a que el backend
# esté "healthy" (ver healthcheck en docker-compose.dev.yaml).
BACKEND_WAIT := 240

# Loads variables from .env.dev as Make variables (for targets like shell-db).
# The "-" before include prevents failure if the file doesn't exist yet.
# No se hace `export`: el entorno de los comandos no tiene que ver los secretos.
-include $(ENV_DEV)

.PHONY: help dev-env \
        dev-up dev-build dev-stop dev-logs ps nuke nuke-v \
        env-reload backend-env frontend-env \
        deps backend-deps frontend-deps \
        db-reset \
        backend-up backend-restart backend-logs backend-shell backend-build \
        migrate-deploy migrate-dev migrate-create seed populate \
        backend-test-int backend-test backend-test-module \
        frontend-up frontend-restart frontend-logs frontend-shell frontend-build \
        shell-db storage-up backup-up backup backup-logs web-logs \
        tools-up tools-stop openapi-docs-build openapi-docs-logs \
        test-up test-build test-down test-down-v test-logs test-ps test-clean \
        prod-check-env prod-up prod-build prod-down prod-logs

# help y dev-env necesitan un shell de verdad (grep, sed, awk, `[ -f ]`). En
# Windows, make usa sh si lo encuentra en el PATH (Git Bash) y, si no
# (PowerShell, cmd), corre las recetas con cmd.exe y deja SHELL en "sh.exe"
# literal. En ese caso los dos targets usan PowerShell. Se mira el shell y no
# el sistema operativo: bajo Git Bash, sh rompería los $_ de PowerShell.
# Sólo una de las dos ramas lleva "##", para que help no se liste dos veces.
ifeq ($(SHELL),sh.exe)

help:
	@powershell -NoProfile -Command "Write-Host; Write-Host 'Usage: make <command>'; Write-Host; Select-String -Path Makefile -Pattern '^([a-zA-Z0-9_-]+):\s*##\s*(.*)$$' | ForEach-Object { $$g = $$_.Matches[0].Groups; Write-Host ('  ' + $$g[1].Value.PadRight(20)) -ForegroundColor Cyan -NoNewline; Write-Host (' ' + $$g[2].Value) }; Write-Host"

# $(1) = archivo destino, $(2) = ejemplo.
define COPY_ENV
@powershell -NoProfile -Command "if ((Test-Path '$(1)') -and ('$(FORCE)' -ne '1')) { Write-Host '$(1) already exists, left untouched. To replace it: make dev-env FORCE=1 (backs it up to $(1).bak).' } else { if (Test-Path '$(1)') { Copy-Item '$(1)' '$(1).bak'; Write-Host 'Backed up the previous one to $(1).bak' }; Copy-Item '$(2)' '$(1)'; Write-Host 'Created $(1) from $(2).' }"
endef

dev-env:
	$(call COPY_ENV,$(ENV_DEV),$(ENV_EXAMPLE))
	$(call COPY_ENV,$(ENV_STORAGE_DEV),$(ENV_STORAGE_EXAMPLE))
	@powershell -NoProfile -Command "Write-Host 'Fill in the values the examples leave empty.'"

else

help: ## Shows this list of commands
	@echo ""
	@echo "Usage: make <command>"
	@echo ""
	@grep -E '^[a-zA-Z0-9_-]+:[[:space:]]*##' Makefile | \
		sed 's/:.*##[[:space:]]*/ /' | \
		awk '{printf "  \033[36m%-20s\033[0m %s\n", $$1, substr($$0, index($$0,$$2))}'
	@echo ""

# $(1) = archivo destino, $(2) = ejemplo.
define COPY_ENV
@if [ -f $(1) ] && [ "$(FORCE)" != "1" ]; then echo "$(1) already exists, left untouched. To replace it: make dev-env FORCE=1 (backs it up to $(1).bak)."; else if [ -f $(1) ]; then cp $(1) $(1).bak && echo "Backed up the previous one to $(1).bak"; fi; cp $(2) $(1) && echo "Created $(1) from $(2)."; fi
endef

# Never overwrites an existing .env silently: they hold the secrets. With
# FORCE=1 it replaces them, keeping the old ones as *.bak (ignored by git
# through the `.env.*` rule).
dev-env: ## Creates .env.dev and .env.storage.dev from the .example files (FORCE=1 overwrites, backing up to .bak)
	$(call COPY_ENV,$(ENV_DEV),$(ENV_EXAMPLE))
	$(call COPY_ENV,$(ENV_STORAGE_DEV),$(ENV_STORAGE_EXAMPLE))
	@echo "Fill in the values the examples leave empty."

endif

# ---- Dev Environment Wide -------------------------------------------------

dev-up: ## Starts postgres, migrate, backend, frontend, web and storage (detached). Adminer and Swagger: make tools-up
	$(DC_STORAGE) up -d

# -V (--renew-anon-volumes): node_modules lives in an anonymous volume that
# compose reuses when recreating a container, so without it the new image's
# dependencies never reach the container. Named volumes (the DB) are not affected.
dev-build: ## First setup: builds the images and starts everything (fresh node_modules)
	$(DC_STORAGE) up -d --build -V

dev-stop: ## Stops every container, tools and storage included, without deleting anything (make dev-up resumes)
	$(DC_ALL) stop

dev-logs: ## Follows logs from all services (dev)
	$(DC_ALL) logs -f

ps: ## Shows the status of containers, tools and storage included
	$(DC_ALL) ps

# Nombres agresivos a propósito: no hacen falta en el día a día. Para frenar,
# dev-stop; para una base limpia, db-reset; para dependencias nuevas, deps.
nuke: ## Deletes every container and orphans (volumes are kept). Not for daily use: make dev-stop
	$(DC_ALL) down --remove-orphans

nuke-v: ## DELETES the containers AND the volumes: the whole local DB and storage. For a clean DB use make db-reset
	$(DC_ALL) down -v --remove-orphans

# ---- Dev Roles ------------------------------------------------------------

# --no-deps: sin postgres ni backend. Alcanza para trabajar con los mocks. Para
# trabajar contra el backend real: make dev-up. Si el frontend ya estaba
# corriendo contra el backend, se recrea con los mocks prendidos.
frontend-up: export VITE_USE_MOCKS=true
frontend-up: ## Starts only the frontend with mocks, without the backend or the DB (real API: make dev-up)
	$(DC_DEV) up -d --no-deps frontend

# --wait: sin esto "up -d" vuelve apenas el contenedor está creado y no espera
# al healthcheck (Nest tarda en compilar). Con --wait el comando termina
# cuando el backend está "healthy", o falla si pasa a "unhealthy" o se acaba el
# tiempo (start_period 90 s + 12 reintentos de 10 s, con margen).
backend-up: ## Starts only the backend (with postgres and migrate) and waits until it is healthy
	$(DC_DEV) up -d --wait --wait-timeout $(BACKEND_WAIT) backend

storage-up: ## Starts SeaweedFS (local S3), creates the buckets and starts the file converter (previews)
	$(DC_STORAGE) up -d seaweed storage-init file-converter

backup-up: ## Starts the daily DB backup (with postgres and SeaweedFS, which it needs)
	$(DC_STORAGE) up -d backup

tools-up: ## Starts Adminer (localhost:8080) and Swagger UI (localhost:8081)
	$(DC_TOOLS) up -d adminer openapi-docs

tools-stop: ## Stops Adminer and Swagger UI
	$(DC_TOOLS) stop adminer openapi-docs

# ---- Dev Env and Dependencies --------------------------------------------

# restart no relee el env_file del backend (.env.dev) ni el compose: el
# contenedor hay que recrearlo. Cambiar POSTGRES_* no cambia una DB que ya
# existe (para eso, db-reset). Si el servicio estaba detenido, lo arranca.
backend-env: ## Recreates the backend so it reads the changed .env.dev and waits until it is healthy
	$(DC_DEV) up -d --force-recreate --no-deps --wait --wait-timeout $(BACKEND_WAIT) backend

# El frontend no carga .env.dev: lee frontend/.env.local al arrancar. Se
# reinicia (y no se recrea) para conservar si corre con mocks o contra el backend.
frontend-env: ## Restarts the frontend so it reads the changed frontend/.env.local (keeps mocks on or off)
	$(DC_DEV) restart frontend

# Los prerequisitos van en una línea aparte: help sólo lista las líneas
# "objetivo: ## descripción".
env-reload: backend-env frontend-env
env-reload: ## Applies a changed .env: recreates the backend and restarts the frontend

# El build sólo vuelve a correr npm ci si cambió package*.json: si no, sale de
# la caché en segundos. -V renueva el volumen anónimo de node_modules: sin eso
# compose lo reutiliza y las dependencias nuevas no llegan al contenedor.
# migrate (dev) comparte imagen con el backend y también monta node_modules.
# Corre en primer plano para esperar a que regenere el cliente de Prisma.
backend-deps: ## Reinstalls backend dependencies (the DB is kept)
	$(DC_DEV) build backend migrate
	$(DC_DEV) up -d --wait postgres
	$(DC_DEV) up -V --no-deps migrate
	$(DC_DEV) up -d -V --no-deps --wait --wait-timeout $(BACKEND_WAIT) backend

# Recrea el frontend contra el backend. Con mocks: make frontend-deps VITE_USE_MOCKS=true
frontend-deps: ## Reinstalls frontend dependencies (with mocks: make frontend-deps VITE_USE_MOCKS=true)
	$(DC_DEV) build frontend
	$(DC_DEV) up -d -V --no-deps frontend

deps: backend-deps frontend-deps
deps: ## Reinstalls dependencies of backend and frontend (after a package-lock.json change)

# --- Dev Backend Scoped ----------------------------------------------------

# restart no aplica cambios del compose (variables, volúmenes): para eso,
# backend-up o backend-env.
backend-restart: ## Restarts only backend (does not apply .env or compose changes: make backend-env)
	$(DC_DEV) restart backend

backend-logs: ## Shows only the backend logs
	$(DC_DEV) logs -f backend

backend-shell: ## Opens a shell inside the backend container (dev)
	$(DC_DEV) exec backend sh

backend-build: ## Rebuild the backend image only
	$(DC_DEV) build backend

# Las migraciones se crean y aplican con el backend arriba (make backend-up).
migrate-deploy: ## Runs Prisma migrations inside the backend container (deploy/prod)
	$(DC_DEV) exec backend npm run prisma:migrate-deploy

migrate-dev: ## Runs Prisma migrations inside the backend container (dev)
	$(DC_DEV) exec backend npm run prisma:migrate-dev

migrate-create: ## Create Prisma migration inside the backend container (dev). The backend must be up: make backend-up
	$(DC_DEV) exec backend npx prisma migrate dev --create-only --name $(name)

seed: ## Runs the minimal seed (statuses) inside the backend container
	$(DC_DEV) exec backend npx prisma db seed

populate: ## Loads the demo data (categories, suppliers, factories, users) inside the backend container (dev only)
	$(DC_DEV) exec backend npm run populate

# Prisma 7 ya no siembra solo al resetear (y por eso quitó --skip-seed): el
# seed se corre aparte. No toca
# SeaweedFS: los archivos ya subidos quedan huérfanos en el bucket.
db-reset: ## Empties the DB, reapplies migrations and the seed (storage volume is kept)
	$(DC_DEV) up -d backend
	$(DC_DEV) exec backend npx prisma migrate reset --force
	$(DC_DEV) exec backend npx prisma db seed
	$(DC_DEV) restart backend

backend-test-int: ## Runs backend integration tests inside the backend container (dev). No SUITE: all of them, loading the app once. SUITE=<pattern>: only those files
ifeq ($(strip $(SUITE)),)
	$(DC_DEV) exec backend npm run test:int:all
else
	$(DC_DEV) exec backend npm run test:int -- $(SUITE)
endif

backend-test: ## Runs backend unit tests inside the backend container (dev)
	$(DC_DEV) exec backend npm run test

# ---- Frontend Scoped ------------------------------------------------------

frontend-restart: ## Restarts only frontend (does not apply compose changes)
	$(DC_DEV) restart frontend

frontend-logs: ## Shows only the frontend logs
	$(DC_DEV) logs -f frontend

frontend-shell: ## Opens a shell inside the frontend container
	$(DC_DEV) exec frontend sh

frontend-build: ## Rebuild the frontend image only
	$(DC_DEV) build frontend

# ---- Dev Database Scoped --------------------------------------------------

shell-db: ## Opens psql inside the postgres container (dev)
	$(DC_DEV) exec postgres psql -U $(POSTGRES_USER) -d $(POSTGRES_DB)

backup: ## Runs a manual DB backup to the backups bucket (dev). Needs: make backup-up
	$(DC_STORAGE) exec backup backup.sh manual

backup-logs: ## Shows only the backup logs
	$(DC_STORAGE) logs -f backup

# ---- Dev Web Scoped (Nginx) -----------------------------------------------

web-logs: ## Shows only the web logs (nginx)
	$(DC_DEV) logs -f web

# ---- Dev Docs Scoped (profile "tools") ------------------------------------

openapi-docs-build: ## Re-bundle the OpenAPI contract (refresh Swagger with Ctrl+F5)
	$(DC_TOOLS) build openapi-build
	$(DC_TOOLS) run --rm openapi-build

openapi-docs-logs: ## Shows only the openapi-docs logs
	$(DC_TOOLS) logs -f openapi-docs

# ---- Testing Environment Wide -----------------------------------------

test-up: ## Starts the test environment (detached)
	$(DC_TEST) up -d

test-build: ## Rebuilds images and starts the test environment
	$(DC_TEST) up -d --build

test-down: ## Stops the test containers
	$(DC_TEST) down

test-down-v: ## Stops the test environment and removes volumes (complete DB reset)
	$(DC_TEST) down -v

test-logs: ## Follows logs from all services (test)
	$(DC_TEST) logs -f

test-ps: ## Shows the status of containers (test)
	$(DC_TEST) ps

test-clean: ## Stops everything, removes volumes and orphaned images/containers (test)
	$(DC_TEST) down -v --remove-orphans

# ---- Dev Production -------------------------------------------------------

# Antes de cada prod-up/prod-build: si falla, el backend que está corriendo sigue atendiendo.
prod-check-env: ## Builds the backend and validates the production environment (run before prod-up)
	sh infrastructure/docker/check-env.sh

prod-up: ## Starts the production environment (detached)
	$(DC_PROD) up -d

prod-build: ## Rebuilds images and starts production
	$(DC_PROD) up -d --build

prod-logs: ## Follows production logs
	$(DC_PROD) logs -f

prod-down: ## Stops production containers
	$(DC_PROD) down
