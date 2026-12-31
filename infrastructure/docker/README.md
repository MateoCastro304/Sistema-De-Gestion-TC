# Docker Infrastructure

This directory contains the Docker configuration for the Tornería Castro project, including compose files, environment configurations, and database initialization scripts.

## Overview

The project uses Docker Compose to orchestrate multiple services:

- **backend**: NestJS application server
- **postgres**: PostgreSQL 16 database server
- **frontend**: Development-only Vite dev server for the React application. In production there is no `frontend` service: the `web` image builds the application and serves it
- **migrate**: One-shot container that applies the Prisma migrations and the minimal seed (and, in development, regenerates the Prisma client)
- **web**: Nginx, the single entry point. In development it proxies `/` to the Vite dev server and `/api/` to the backend; in production it serves the built frontend and proxies `/api/` to the backend
- **file-converter**: Python service that generates thumbnails and web previews of uploaded files ([README](../../services/file-converter/README.md))
- **seaweed**, **storage-init**, **backup**: Development-only local S3 (SeaweedFS), its bucket setup and the daily DB backup (profile `storage`)
- **adminer**, **openapi-build**, **openapi-docs**: Development-only tools: DB web UI, and the OpenAPI bundler and Swagger UI (profile `tools`)

The setup supports both development and production environments with different configurations and resource constraints. In development, not every developer needs every container: see [Development Profiles and Roles](#development-profiles-and-roles).

## Directory Structure

```
docker/
├── docker-compose.yaml        # Base compose configuration (shared by all environments)
├── docker-compose.dev.yaml    # Development environment overrides
├── docker-compose.prod.yaml   # Production environment overrides
├── docker-compose.test.yaml   # Test environment overrides (production images + seed)
├── .env.example               # Template for the application variables (tracked)
├── .env.storage.example       # Template for the storage-only credentials (tracked)
├── .env.dev                   # Development variables (gitignored, created by make dev-env)
├── .env.storage.dev           # Development storage credentials (gitignored, created by make dev-env)
├── .env.prod                  # Production variables (gitignored, created from .env.example)
├── .env.test                  # Test variables (gitignored, created from .env.example)
├── secrets/                   # Production secrets as files, EC2 only (gitignored, see Secrets in Production)
├── postgres/
│   ├── Dockerfile             # PostgreSQL image (target server) and the backup image (target backup)
│   ├── init/                  # Initialization scripts (executed on first container start)
│   └── backup/                # Daily backup scripts (pg_dump to the backups bucket)
├── nginx/
│   ├── nginx.conf             # Base Nginx config, mounted in every environment
│   ├── nginx.dev.conf         # Dev: / → Vite dev server, /api/ → backend
│   └── nginx.prod.conf        # Prod: serves the built frontend, /api/ → backend
├── seaweed/                   # SeaweedFS (local S3): startup, credentials template and bucket setup
└── README.md                  # This file
```

## Services

### Backend Service

The NestJS backend application built from `backend/Dockerfile`.

**Configuration:**

- Container name: `torneria-backend` (production: `torneria-backend-prod`)
- Networks: `torneria-network` and `converter-network`
- Restart policy: `unless-stopped`
- Depends on: PostgreSQL (waits for its health check) and `migrate` (waits for it to finish successfully). In production, also on `file-converter` being healthy

**Build targets:**

- `development`: Used in development environment with source code mounted as volume and `npm run start:dev` command
- `production`: Optimized production build with smaller image size

### File Converter Service

Built from `services/file-converter/Dockerfile` (target `production` in every environment). Only the backend calls it. What it converts, its API and its limits are in its [README](../../services/file-converter/README.md).

**Configuration:**

- Container name: `torneria-file-converter` (`-dev`, `-prod` or `-test` in each environment)
- Network: `converter-network` only, shared with the backend (and SeaweedFS in development). The database is not in it. It is a plain bridge network: outbound traffic is not filtered
- No published ports, no `env_file` (it receives no secrets)
- Hardening: non-root user, read-only filesystem with a `tmpfs` on `/tmp`, all capabilities dropped, `no-new-privileges`, `init: true`
- Health check: `GET /health` on port 8090
- Code is not mounted: after changing it, rebuild with `make dev-build`
- Test environment: behind the `previews` profile, so it is not built or started unless asked for

### Postgres Service

PostgreSQL 16 database server with health checks and initialization support.

**Configuration:**

- Container name: `torneria-postgres-dev` (production: `torneria-postgres-prod`)
- Network: `torneria-network`
- Restart policy: `unless-stopped`
- Image: Custom image built from `postgres/Dockerfile`

**Health check:**

- Method: `pg_isready` command
- Interval: 10 seconds
- Timeout: 5 seconds
- Retries: 5 attempts
- Start period: 30 seconds, checking every second during it

**Initialization:**

- Scripts in `postgres/init/` are automatically executed on first container start
- Location: `/docker-entrypoint-initdb.d/`

### Frontend Service

The React + Vite application, built from `frontend/Dockerfile` (build context `../../frontend`). The `frontend` service exists only in development; in production the same Dockerfile builds the `web` image.

**Configuration (development):**

- Container name: `torneria-frontend-dev`
- Port: `5173:5173`
- Network: `torneria-network`
- Restart policy: `unless-stopped`
- Depends on: none (the frontend does not need the backend to be ready at container startup — API calls happen from the browser at runtime, not from the container process itself)

**Build targets:**

- `development`: Runs the Vite dev server (`npm run dev`) with source code mounted as a volume for hot reload. Vite is configured with `host: '0.0.0.0'` so it's reachable from outside the container. Used by the `frontend` service.
- `build`: Intermediate stage. Installs dependencies and runs `npm run build`, producing the static `dist/` folder. This stage is never run as a container — it only exists to be copied from.
- `production`: Based on `nginx:alpine`, not on Node. Copies the compiled `dist/` from the `build` stage into Nginx's static file directory. Used by the `web` service in production; its Nginx config is mounted at runtime (see [Nginx](#nginx)). No Node runtime is present in this stage.

**Why no `depends_on` with the backend:** unlike the backend, which needs Postgres reachable the moment its process starts (to run migrations, connect the ORM, etc.), the frontend container just needs to start serving files. The actual dependency on the backend API happens later, in the user's browser, which is outside the container's lifecycle.

**Build-time environment variables (important):**

Vite bakes environment variables into the compiled JavaScript at **build time**, not runtime. This means variables like `VITE_API_URL` cannot be passed the same way as backend variables (`env_file`, read by a running process) — there is no running process reading them in the `production` stage, only Nginx serving static files.

Today no build argument is needed: the frontend calls the API at `/api` (the default of `VITE_API_URL`, see `frontend/src/shared/api/http.ts`), and Nginx forwards `/api` to the backend in every environment (ADR-009). The same build works in dev and prod, so the Dockerfile declares no `ARG` and the compose files pass no `build.args`.

If a `VITE_` variable ever has to differ per environment, it must be passed as a build argument (`ARG` + `ENV` in the `build` stage, before `RUN npm run build`, and `build.args` in the compose override), never through `env_file`. Like any other variable, it must be added to `frontend/.env.example` in the same commit that introduces it (see `docs/CONTRIBUTING.MD`).

## Environment Variables

### Configuration Files

| File           | Purpose                                                                        |
| -------------- | ------------------------------------------------------------------------------ |
| `.env.example` | Template with every variable, with example values (tracked in version control) |
| `.env.dev`     | Development (gitignored). Used by `make dev-*`                                 |
| `.env.prod`    | Production (gitignored, real secrets). Used by `make prod-*`                   |
| `.env.test`    | Test stack (gitignored). Used by `make test-*`                                 |

Each file is created by copying `.env.example` and adjusting the values. The Makefile uses the same file twice:

- `--env-file`: Compose interpolates `${POSTGRES_USER}`, `${POSTGRES_PASSWORD}` and `${POSTGRES_DB}` in the compose files (the `postgres` service and the `DATABASE_URL` anchor).
- `env_file`: the `backend` container receives every variable in the file as its environment.

`NODE_ENV` is the exception in test and production: those compose files set it under `environment`, which wins over `env_file`, so a wrong value in a local `.env.test` or in `.env.prod` has no effect.

There is no `.env` in this directory: Compose only reads the file passed with `--env-file`. Running `docker compose` by hand without that flag leaves the `POSTGRES_*` variables empty.

### Validation

The backend validates its variables on startup (`backend/src/config/env.validation.ts`). If one is missing or invalid, the container exits with the list of errors in `make dev-logs` (or `make backend-logs`). The values in `.env.example` are examples that pass this validation, so a fresh copy works for development as is. They must never be used in production.

### Variables

| Variable | Required | Used by | Description |
| --- | :-: | --- | --- |
| `POSTGRES_USER` | Yes | Compose | Database user. Also used in `DATABASE_URL` |
| `POSTGRES_PASSWORD` | Yes (dev, test) | Compose | Database password. Also used in `DATABASE_URL`. **Not in `.env.prod`**: in production it is the `db_password` secret file (see [Secrets in Production](#secrets-in-production)) |
| `POSTGRES_DB` | Yes | Compose | Database name. Also used in `DATABASE_URL` |
| `NODE_ENV` | Yes | Backend | `development`, `production` or `test` |
| `PORT` | Yes | Backend | Port the backend listens on inside the container (`3000`; the healthcheck and Nginx assume it) |
| `DATABASE_URL` | — | Backend | **Do not set it.** In dev and test, `docker-compose.yaml` builds it from the `POSTGRES_*` variables and the `postgres` service host. In production the backend builds it (`backend/src/config/database-url.ts`), URL-encoding the password read from its file |
| `JWT_SECRET` | Yes | Backend | Access token signing secret. At least 32 characters. In production, the `jwt_secret` secret file instead |
| `JWT_REFRESH_SECRET` | Yes | Backend | Refresh token signing secret. At least 32 characters and **different from `JWT_SECRET`**. In production, the `jwt_refresh_secret` secret file instead |
| `JWT_EXPIRATION` | No | Backend | Access token lifetime (`15m`, `1h`…). Default `15m` |
| `JWT_REFRESH_EXPIRATION` | No | Backend | Refresh token lifetime (`7d`…). Default `7d` |
| `ALLOWED_ORIGINS` | No | Backend | Comma-separated CORS origins. Dev: `http://localhost:8081` (Swagger UI). Leave it unset in prod |
| `STORAGE_DRIVER` | Yes (prod) | Backend | Only `s3`. Required in production: without it the backend does not start. In dev and test it is optional: without it the backend starts and uploads fail. Dev: `s3` (SeaweedFS) |
| `S3_REGION`, `S3_BUCKET`, `S3_BUCKET_UPLOADS` | If `s3` | Backend | Region (SeaweedFS ignores it, but the AWS SDK requires it), business files bucket and unconfirmed uploads bucket |
| `S3_ENDPOINT` | No | Backend | Where the backend connects. Dev: `http://seaweed:8333`. Unset: the AWS endpoint for the region |
| `S3_PUBLIC_ENDPOINT` | No | Backend | Host signed into presigned URLs; the browser opens them. Dev: `http://localhost:8333`. Defaults to `S3_ENDPOINT` |
| `S3_FORCE_PATH_STYLE` | No | Backend | `true` puts the bucket in the URL path. Dev: `true` (SeaweedFS needs it). Default `false`, the style AWS expects |
| `S3_BUCKET`, `S3_BUCKET_UPLOADS`, `S3_BUCKET_BACKUPS` | Dev | Compose (SeaweedFS) | Buckets created on startup: business files, unconfirmed uploads and DB backups. Lowercase letters, digits and hyphens |
| `S3_BACKEND_ACCESS_KEY`, `S3_BACKEND_SECRET_KEY` | Both or neither | Backend, Compose (SeaweedFS) | Backend credential, limited to the files and uploads buckets. Letters and digits only, at least 16 characters. Leave both unset in prod: the AWS SDK uses the EC2 IAM Role |
| `S3_BACKUP_ACCESS_KEY`, `S3_BACKUP_SECRET_KEY` | Dev | Compose (SeaweedFS) | **In `.env.storage.dev`**, not `.env.dev`: the backend loads `.env.dev` whole. Backup service credential, limited to the backups bucket. Same format |
| `S3_ADMIN_ACCESS_KEY`, `S3_ADMIN_SECRET_KEY` | Dev | Compose (SeaweedFS) | **In `.env.storage.dev`**. Admin credential, used only by `storage-init` to configure the buckets. Same format |
| `S3_CORS_ORIGINS` | Dev | Compose (SeaweedFS) | Comma-separated origins allowed to call the storage directly (presigned URLs). Separate from `ALLOWED_ORIGINS` |
| `FILE_CONVERTER_URL` | No | Backend | Where the converter is. Dev and prod compose set `http://file-converter:8090`. Unset: confirmed files wait in `PROCESSING` |
| `FILE_CONVERTER_TIMEOUT_MS` | No | Backend | How long the backend waits for one conversion. Compose sets `120000` |
| `CONVERTER_ALLOWED_HOSTS` | No | Converter | Storage `host[:port]`, the only place it reads and writes. Default in dev: `seaweed:8333`; in prod: `<S3_BUCKET>.s3.<S3_REGION>.amazonaws.com` |
| `CONVERTER_JOB_TIMEOUT_SECONDS`, `CONVERTER_JOB_MEMORY_MB` | No | Converter | Limits per file. Empty: 90 s and 650 MB |

To generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run it once per secret: two runs, two different values.

### OpenAPI Build Service (Development Only)

An init container that bundles and validates the modular OpenAPI contract before the docs viewer can use it. The backend does not depend on it.

**Configuration:**

- Container name: `torneria-openapi-build`
- Network: `torneria-network`
- Profile: `tools` (`make tools-up`)
- Source: `docs/api-contract/openapi/`, mounted at `/docs/api-contract/openapi` inside the container (the same relative path as in the repository, which `tooling/openapi` expects)
- Defined only in `docker-compose.dev.yaml` — this service does not exist in production, and production does not publish the contract.

**What it does:**

Reads the source OpenAPI files (bind-mounted, not copied into the image, so edits are picked up without rebuilding) and runs, in order:

1. `redocly lint` + `spectral lint` (contract validation)
2. `redocly bundle` → writes `openapi.yaml` to the shared `build/` directory

Because this runs once per container start rather than being baked into an image, changing the OpenAPI source requires re-running the container to see the update reflected — run `make openapi-docs-build`, which rebuilds the `openapi-build` image (its `package.json` is copied into the image) and runs it once with `docker compose run --rm`.

**Build context:** `../../tooling/openapi`

### OpenAPI Docs Service (Development Only)

The official `swaggerapi/swagger-ui` image (no custom Dockerfile) serving the contract bundled by `openapi-build`.

**Configuration:**

- Container name: `torneria-openapi-docs`
- Network: `torneria-network`
- Profile: `tools` (`make tools-up` starts it together with Adminer)
- Port: `8081:8080` (the image listens on 8080)
- Spec: `../../build` is mounted read-only at `/spec`, and `SWAGGER_JSON=/spec/openapi.yaml` points the UI at it. The image links the file instead of copying it, so a re-bundle shows up after a `Ctrl+F5` without restarting the container. Do not mount anything over `/usr/share/nginx/html`: that is where the image keeps the Swagger UI itself.
- Depends on: `openapi-build` (`condition: service_completed_successfully`) — waits for the bundle to exist before starting
- Defined only in `docker-compose.dev.yaml`, for the same reason as `openapi-build` above

**Why it's decoupled from the backend:** it is the only API documentation (the backend no longer serves Swagger at `/docs`), and running it apart keeps the contract readable even if the backend container is down or crashing.

**How "Try it out" reaches the backend:** the requests are sent by the browser, not by the container, to the server picked in the UI. `openapi.yaml` declares two:

- `http://localhost/api` (default): through Nginx, like the frontend. It is the one to use for the session endpoints, because the `refresh_token` cookie has `Path=/api/auth` and the browser only sends it to URLs under `/api/auth`.
- `http://localhost:3000`: the backend directly, without Nginx and without `/api`. Everything works except `/auth/refresh` and `/auth/logout`, which never receive the cookie.

Since the page is served from another origin (`:8081`), the backend enables CORS for the origins listed in `ALLOWED_ORIGINS`, with `credentials: true`. `WITH_CREDENTIALS=true` makes Swagger UI send its requests with `credentials: 'include'`, so the browser stores the cookie set by `POST /auth/login` and sends it back to `/auth/refresh` and `/auth/logout`. Both sides are needed: without either, the browser drops the `Set-Cookie`.

## Usage

All Docker operations are managed through the Makefile at the project root. See `make help` for available commands.

### Quick Start (Development)

```bash
# Create .env.dev and .env.storage.dev from the examples (first time only)
make dev-env

# Start the development environment (everything except the tools)
make dev-up

# View logs
make dev-logs

# Stop everything without deleting anything
make dev-stop

# Empty the database, keeping the rest of the volumes
make db-reset
```

### Development Profiles and Roles

Not every developer needs every container. A frontend developer working with mocks does not need the backend or the DB, and Adminer and Swagger are not always used. `docker-compose.dev.yaml` splits the services in two **profiles** (a service with a profile is invisible to `up`, `ps`, `logs` and `exec` until its profile is active) and the Makefile has one command per role.

| Services | Profile | Started by |
| --- | --- | --- |
| `postgres`, `migrate`, `backend`, `frontend`, `web` | none (core) | `make dev-up`, or by name from the role commands |
| `file-converter` | none | `make dev-up`, `make storage-up` |
| `seaweed`, `storage-init`, `backup` | `storage` | `make storage-up`, `make backup-up`, `make dev-up` |
| `adminer`, `openapi-build`, `openapi-docs` | `tools` | `make tools-up` |

| I am… | Command | What starts |
| --- | --- | --- |
| Working on the frontend with mocks | `make frontend-up` | Only `frontend`, with `VITE_USE_MOCKS=true`. No backend, no DB |
| Working on the frontend against the real API, or on everything | `make dev-up` | Core + `storage`, with `VITE_USE_MOCKS=false`. Not Adminer or Swagger |
| Working on the backend | `make backend-up` | `postgres` + `migrate` + `backend`; waits until the backend is healthy |
| Working on the backend and uploading files | `make backend-up` then `make storage-up` | Adds SeaweedFS, the bucket setup and the file converter |
| Needing the DB UI or the API docs | `make tools-up` | Adminer (`:8080`) and Swagger UI (`:8081`) |
| Testing the DB backup | `make backup-up` | The daily backup cron (it is **not** part of `storage-up`) |

Switching between `make frontend-up` (mocks) and `make dev-up` (real API) recreates the frontend container, because `VITE_USE_MOCKS` changes. `make dev-stop`, `make nuke`, `make nuke-v` and `make ps` always see every profile.

### Maintenance Without Deleting Volumes

| Situation | Command | What it does |
| --- | --- | --- |
| `.env.dev` changed | `make backend-env` | Recreates the backend so it reads the new file (`make backend-restart` does **not**: `env_file` is read when the container is created) and waits until it is healthy |
| `frontend/.env.local` changed | `make frontend-env` | Restarts the frontend, keeping it with or without mocks |
| Both changed | `make env-reload` | The two commands above |
| `package-lock.json` changed | `make deps` (or `backend-deps` / `frontend-deps`) | Rebuilds the image and recreates the container with a fresh `node_modules` volume. The DB is untouched. With mocks: `make frontend-deps VITE_USE_MOCKS=true` |
| Need an empty database | `make db-reset` | `prisma migrate reset --force` + seed + restart of the backend. SeaweedFS is untouched (files already uploaded stay in the bucket) |
| Need to stop | `make dev-stop` | Stops every container; `make dev-up` resumes |
| Need to delete the containers | `make nuke` | Removes containers and orphans; volumes are kept |
| Need to delete everything | `make nuke-v` | Removes containers **and volumes** (the whole local DB and storage). For an empty DB use `make db-reset` |

Changing `POSTGRES_USER`, `POSTGRES_PASSWORD` or `POSTGRES_DB` does not change a database that already exists: use `make db-reset` (or `make nuke-v` if the credentials themselves changed).

### Prisma Migrations and the Prisma Client

- **`migrate`** runs `prisma migrate deploy && prisma db seed` in every environment, and adds `&& prisma generate` in development. It uses the `development` image with `backend/` mounted, so the client is written to `backend/src/generated/prisma` on the host. The backend waits for `migrate` to finish, so it always starts with an up-to-date client. Its image is named `torneria-migrate-dev` on purpose: Compose reuses an image that already exists under the service's old name even if the build target changed, and the old `production` image runs as `node`, which cannot rewrite the generated files.
- **Creating a migration** (`make migrate-create name=<name>`, then `make migrate-dev`) runs inside the backend container, so **the backend must be up first** (`make backend-up`). The AI never runs these commands: see `.claude/CLAUDE.md`.

### Production

```bash
# After each git pull: validate the environment with the new image (see below)
make prod-check-env

# Start production environment
make prod-up

# View logs
make prod-logs

# Stop services
make prod-down
```

### Secrets in Production

Three secrets reach the containers as files mounted at `/run/secrets/<name>`, not as environment variables. The files live in `infrastructure/docker/secrets/` on the EC2 host only (the folder is gitignored):

| File | Replaces | Read by |
| --- | --- | --- |
| `secrets/db_password` | `POSTGRES_PASSWORD` | `postgres` (`POSTGRES_PASSWORD_FILE`), `backend` and `migrate` |
| `secrets/jwt_secret` | `JWT_SECRET` | `backend` (`JWT_SECRET_FILE`) |
| `secrets/jwt_refresh_secret` | `JWT_REFRESH_SECRET` | `backend` (`JWT_REFRESH_SECRET_FILE`) |

Create each one once, on the host, before the first `make prod-up`:

```bash
mkdir -p secrets && chmod 700 secrets
openssl rand -hex 32 > secrets/db_password
openssl rand -hex 32 > secrets/jwt_secret
openssl rand -hex 32 > secrets/jwt_refresh_secret
```

### Checking the Environment Before a Deploy

`make prod-check-env` (or `sh infrastructure/docker/check-env.sh`, without make) builds the new backend image and runs only its environment validation (`backend/src/config/env.validation.ts`) in a throwaway container, with the same `env_file`, `environment` and secret files as the real backend. Run it after `git pull` and before `make prod-up`:

- It passes: `check-env: ✅ el entorno de producción está completo`. Go on with `make prod-up`.
- It fails: it lists each missing or invalid variable or secret file, once, and exits with an error. The running backend keeps serving: fix `.env.prod` or `secrets/` and run it again.

It always checks `.env.prod`, the fixed `env_file` of the backend in `docker-compose.prod.yaml`. It does not start Postgres or the converter (`--no-deps`), but Compose creates the project network and volume if they do not exist yet.

The other half runs in CI: `scripts/check-env-example.mjs` fails a PR when the backend declares a variable that `.env.example` does not document, or when `.env.example` has one nobody uses.

Why files:

- The values do not show in `docker inspect` or `docker compose config`, so they do not leak when someone pastes that output to ask for help.
- Compose does not interpolate a file's content: a `$` in a password no longer cuts it silently.
- The backend builds `DATABASE_URL` itself and URL-encodes the password, so `@` or `/` no longer break the URL.

Rules and limits:

- Do **not** also put those three variables in `.env.prod`: with both the value and the `_FILE`, the backend refuses to start (`va una sola de las dos`).
- A final line break in the file is ignored. An empty or unreadable file stops the backend with the file name in the error.
- `db_password` is read by Postgres only when the volume is created. Changing the file later does not change the database password: change it with `ALTER USER` first, then the file.
- It does not protect against root on the host, who can read the files. And once the backend has validated its configuration, NestJS copies the values into the Node process's `process.env`: code inside the backend can still see them.
- S3 needs no secret in production: the AWS SDK uses the EC2 IAM Role.

### One Compose Project per Environment

Compose groups containers, networks and volumes by project name. Each environment has its own, so one never replaces the containers of another:

| Environment | Project         | Web URL                 |
| ----------- | --------------- | ----------------------- |
| Development | `torneria`      | `http://localhost`      |
| Test        | `torneria-test` | `http://localhost:8082` |
| Production  | `torneria-prod` | port 80                 |

- The name is set with `name:` in each compose file, so it also applies when running `docker compose` without the Makefile.
- **Do not rename a project that is in use**: volumes are prefixed with it (`torneria-prod_postgres_prod_data`), so the database would start empty while the data stays in the old volume.
- `container_name` is unique across the whole host. A service defined in the base file needs its own `container_name` in each environment file.
- Development and test can run at the same time. Development and production cannot, on the same machine: both use port 80.

### Database Management

```bash
# Run Prisma migrations (backend must be up)
make migrate-dev

# Execute the minimal seed (statuses)
make seed

# Load demo data (development only)
make populate

# Connect to PostgreSQL shell
make shell-db
```

## Development Environment Setup

`make dev-*` passes `.env.dev` both to Compose (`--env-file`, for interpolation) and to the backend (`env_file`); see [Environment Variables](#environment-variables). The file is local-only and gitignored. Create it from the template before starting Docker Compose:

```bash
make dev-env
```

`make dev-env` copies `.env.example` to `.env.dev` and `.env.storage.example` to `.env.storage.dev`. It never overwrites an existing file; `make dev-env FORCE=1` replaces them, keeping the old ones as `.bak`.

### How It Works

1. **Base Configuration** (`docker-compose.yaml`):
   - Defines services and base settings
   - Uses environment variables for configuration
   - Sets up networking and health checks

2. **Development Overrides** (`docker-compose.dev.yaml`):
   - Exposes ports for local development (web on 80, backend on 3000, postgres on 5432, frontend on 5173; SeaweedFS on 8333, only on `127.0.0.1`; Adminer on 8080 and Swagger UI on 8081 with the `tools` profile)
   - Mounts backend and frontend source code as volumes for hot reload
   - Uses development build target with `npm run start:dev` (backend) / `npm run dev` (frontend)
   - Creates persistent volume for database data
   - Sets the frontend's dev-server variables directly in `environment` (`API_PROXY_TARGET=http://backend:3000`, `VITE_WATCH_POLLING=true`, `VITE_WATCH_INTERVAL=${VITE_WATCH_INTERVAL:-1000}`: the polling interval in ms, overridable in `.env.dev` (see `.env.example`), `VITE_USE_MOCKS=${VITE_USE_MOCKS:-false}`: `false` unless `make frontend-up` exports `true`)
   - Puts the optional services in the `storage` and `tools` profiles (see [Development Profiles and Roles](#development-profiles-and-roles))
   - Overrides `migrate` to the `development` target, and the backend's healthcheck (see [Health Checks](#health-checks))

3. **Environment Variables** (`.env.dev`):
   - Sets NODE_ENV to `development`
   - Sets database credentials and the JWT secrets (the example values work as is)
   - Sets `ALLOWED_ORIGINS=http://localhost:8081` so Swagger UI can call the backend

### Features

- **Hot Reload**: Backend and frontend code changes are immediately reflected without container restart
- **Database Persistence**: Data persists across container restarts in `postgres_dev_data` volume
- **Easy Shell Access**: Quick access to backend container (`make backend-shell`) and database (`make shell-db`)
- **Full Logging**: Direct access to container logs for debugging

## Production Environment Setup

### How It Works

1. **Base Configuration** (`docker-compose.yaml`):
   - Same as development

2. **Production Overrides** (`docker-compose.prod.yaml`):
   - Only `web` publishes a port (`80:80`): it is the reverse proxy. The backend and PostgreSQL are reachable only inside the network
   - Uses production build target for optimized images (backend runs compiled `dist/`; `web` serves the frontend's static `dist/` build, no Node runtime)
   - No bind mounts for code — it is baked into the images at build time. Only the Nginx config files are mounted
   - `web` waits for the backend to be healthy before starting
   - Implements resource limits and reservations per service

3. **Environment Variables** (`.env.prod`):
   - Sets NODE_ENV to `production`
   - Uses its own database password and JWT secrets, generated for production and never copied from `.env.example` or `.env.dev`
   - Leaves `ALLOWED_ORIGINS` unset: the frontend reaches the backend through Nginx from the same origin, so CORS stays disabled

### Features

- **Optimized Images**: Production builds are smaller and more efficient. The `web` image doesn't include Node at all — only Nginx and the compiled static files.
- **Resource Limits**: CPU and memory constraints prevent resource exhaustion
  - Backend — CPU: limited to 1 core / Memory: limited to 512MB with 256MB reservation
  - PostgreSQL — CPU: limited to 1 core / Memory: limited to 512MB with 256MB reservation
  - Web — CPU: limited to 1 core with 0.5 reservation / Memory: limited to 256MB with 128MB reservation (Nginx serving static files is lightweight compared to the backend)
  - File converter — CPU: limited to 1 core / Memory: limited to 768MB with 256MB reservation
- **Single Entry Point**: only `web` publishes a port; the other services communicate internally through the network
- **Persistent Database**: Data persists in `postgres_prod_data` volume
- **Plain HTTP for now**: `web` listens on port 80 only. TLS is not configured yet (see [Pending](#pending--next-steps))

## Nginx

The `web` service is the single entry point in every environment. Nginx does not execute any application code: it serves static files and forwards requests to other containers.

| Environment | Image | Config (mounted read-only) | `/` | `/api/` |
| --- | --- | --- | --- | --- |
| Development | `nginx:alpine` | `nginx/nginx.dev.conf` | Vite dev server (`frontend:5173`) | Backend (`backend:3000`) |
| Production | Built from `frontend/Dockerfile` (target `production`) | `nginx/nginx.prod.conf` | The compiled frontend in `/usr/share/nginx/html` | Backend (`backend:3000`) |

Both environments also mount `nginx/nginx.conf` as the main config (`/etc/nginx/nginx.conf`); the per-environment file goes to `/etc/nginx/conf.d/default.conf`.

**`nginx/nginx.prod.conf`** configures:

- `listen 80;` — plain HTTP; TLS is not configured yet.
- `root /usr/share/nginx/html;` — matches the path where the Dockerfile copies the compiled `dist/`.
- `location / { try_files $uri $uri/ /index.html; }` — resolves client-side routing (React Router): if the requested path doesn't match a real file (e.g. `/quotes/123`), Nginx falls back to `index.html` so the SPA can handle the route itself. Real static assets (JS, CSS) are still served directly when they exist, since `$uri` is tried first.
- `location /api/ { proxy_pass http://api_backend/; }` — forwards the API to the backend, stripping the `/api` prefix, with the `X-Forwarded-*` headers.
- `resolver 127.0.0.11` and `server backend:3000 resolve` — Docker's DNS is queried again when the backend is recreated with a new IP, so Nginx does not need a restart.

**Config delivery:** the config is mounted from `infrastructure/docker/nginx/` at runtime, not copied into the image, so a config change only needs the container to be recreated, not the image to be rebuilt.

## PostgreSQL Initialization

### First Start

When the PostgreSQL container starts for the first time, it automatically executes all SQL and shell scripts found in `postgres/init/`:

```
postgres/init/
├── *.sql       # SQL initialization scripts
├── *.sh        # Shell scripts
└── .gitkeep    # Placeholder (directory exists in git)
```

### Adding Initialization Scripts

1. Create `.sql` or `.sh` files in `postgres/init/`
2. Files are executed in alphabetical order
3. Init scripts only run on an empty data directory: use `make nuke-v && make dev-up` to reinitialize (it deletes the local DB and storage)

Example SQL script:

```sql
-- postgres/init/01-extensions.sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

Example Shell script:

```bash
#!/bin/bash
# postgres/init/02-setup.sh
echo "Custom PostgreSQL setup"
```

## Networking

Services communicate through the `torneria-network` bridge network. The file converter is apart, on `converter-network`, which the backend (and SeaweedFS in development) also join:

- **Backend**: Connects to PostgreSQL at hostname `postgres:5432`
- **Frontend** (development only): Reachable internally at hostname `frontend:5173`, where `web` proxies `/`
- **Web**: Proxies `/api/` to `backend:3000`; publishes port 80 to the host in development and production
- **File converter**: reached by the backend at `file-converter:8090`
- **Database URL** (for backend):
  ```
  postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}
  ```

Services are isolated from the host network and can only be accessed through published ports. In development several services publish ports (see [How It Works](#how-it-works)); in production, only `web` does.

## Volumes

### Development

| Volume              | Mount Point                                       | Purpose                                                        |
| ------------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| `postgres_dev_data` | `/var/lib/postgresql/data`                        | Database persistence                                           |
| Host directory      | `/app` (backend)                                  | Source code hot reload                                         |
| Host directory      | `/app` (frontend)                                 | Source code hot reload                                         |
| Host directory      | `/spec` (openapi-docs, read-only)                 | Bundled OpenAPI contract read by Swagger UI                    |

Both backend and frontend also use an anonymous volume for `/app/node_modules`, so the container's installed dependencies aren't overwritten by the host's bind mount.

### Production

| Volume               | Mount Point                | Purpose              |
| -------------------- | -------------------------- | -------------------- |
| `postgres_prod_data` | `/var/lib/postgresql/data` | Database persistence |

No volumes are used for the backend or the frontend code in production — both are fully baked into their images at build time. `web` only mounts the Nginx config files, read-only (see [Nginx](#nginx)).

## Building Images

### Automatic Builds

Images are automatically built when running `docker compose up --build`:

```bash
make dev-build      # Rebuild and start development
make prod-build     # Rebuild and start production
```

### Manual Builds

Prefer `make backend-build` and `make frontend-build`. To call Compose by hand, pass the same files as the Makefile (`DC_DEV`), from the repository root: without the `--env-file` flags the `POSTGRES_*` variables are empty (see [Configuration Files](#configuration-files)).

```bash
# Build every development image
docker compose -f infrastructure/docker/docker-compose.yaml -f infrastructure/docker/docker-compose.dev.yaml \
  --env-file infrastructure/docker/.env.dev --env-file infrastructure/docker/.env.storage.dev build

# Build a specific service: append its name
#   ... build backend
#   ... build frontend
```

### Build Context

- **Backend**: Context is `../../backend/` (the backend directory)
- **Postgres**: Context is `./postgres/` (the postgres subdirectory)
- **Frontend** (the `frontend` service in development, `web` in production): Context is `../../frontend/` (the frontend directory). The Nginx config is not part of the image, so nothing outside `frontend/` is needed.
- **File converter**: Context is `../../services/file-converter/`. The first build compiles LibreDWG and takes several minutes; the image is about 2 GB
- **OpenAPI tooling**: Context is `../../tooling/openapi/`. Used by `openapi-build`; `openapi-docs` uses the stock `swaggerapi/swagger-ui` image with no build step of its own.

## Health Checks

PostgreSQL, the backend, the file converter and SeaweedFS implement health checks. PostgreSQL (simplified; the file also sets `start_period: 30s` and `start_interval: 1s`):

```yaml
healthcheck:
  test: ['CMD-SHELL', 'pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}']
  interval: 10s
  timeout: 5s
  retries: 5
```

The backend's healthcheck calls `/health/db`. The base file (used by production) checks every 10 s, with 3 retries and a 30 s start period. The development override (`docker-compose.dev.yaml`) is more patient, because it waits for Nest to listen, which takes long because TypeScript compiles over the bind mount. Without it, Nginx or the frontend's proxy would hit a closed port and answer `502`, which reads as a backend error instead of "still starting":

```yaml
healthcheck:
  test: ['CMD', 'wget', '-q', '-O', '/dev/null', 'http://127.0.0.1:3000/health/db']
  interval: 10s       # how often it checks once the start period is over
  timeout: 5s         # how long one check may take before it counts as failed
  retries: 12         # consecutive failures (after the start period) to become unhealthy
  start_period: 90s   # grace time: failures do not count, the first success makes it healthy
  start_interval: 1s  # during start_period it checks every 1 s instead of every 10 s
```

`make backend-up`, `make backend-env` and `make backend-deps` use `--wait`: they return when the backend is `healthy`, and fail if it becomes `unhealthy` or after `BACKEND_WAIT` seconds (240, set at the top of the Makefile). Production keeps the base file's healthcheck.

The backend waits for PostgreSQL to be healthy before starting:

```yaml
depends_on:
  postgres:
    condition: service_healthy
```

This ensures the database is ready before the application attempts to connect. The backend also waits for `migrate` to finish successfully (`condition: service_completed_successfully`), and `web` waits for the backend to be healthy, so `http://localhost` does not answer `502` while Nest is still starting. The development `frontend` service does not depend on any health check (see the Frontend Service section above).

## Container Logs

Docker stores what each container writes to stdout and stderr in files on the host. The base compose file limits them with the `x-logging` block: 5 files of 10 MB, so 50 MB per container at most. When the limit is reached, Docker deletes the oldest file. Without a limit, the logs can fill the disk, and PostgreSQL stops writing.

- **Adding a service**: if it is deployed, define it in `docker-compose.yaml` with `logging: *logging`. YAML anchors do not work across files, so a service defined only in an override file has to repeat the block.
- **Recreating a container deletes its logs**; restarting it does not. Before redeploying after a failure, save them: `docker logs <container> > <file> 2>&1`.
- **Changing the limit** only affects containers created afterwards.
- `frontend`, `seaweed`, `backup` and the tools have no limit: they are defined only in the development file.

Check the limit of a container:

```bash
docker inspect -f '{{json .HostConfig.LogConfig}}' <container>
```

## Troubleshooting

### Container fails to start

**Problem**: Backend container exits immediately

**Solution**:

1. Check logs: `make dev-logs`
2. Verify database connectivity: `make shell-db`
3. Ensure environment variables are set: if the log shows lines like `JWT_SECRET: ...` or `PORT: ...`, the environment validation failed. Compare `.env.dev` with `.env.example` (see [Variables](#variables)) and recreate the container
4. Check Prisma migrations: the backend does not start until `migrate` finishes successfully. Read its logs: `docker logs torneria-migrate`

### Frontend not reachable at localhost:5173

**Problem**: Browser can't connect even though the container is running

**Solution**:

1. Confirm `vite.config.ts` has `server.host: '0.0.0.0'` — without it, Vite only listens inside the container's own loopback interface
2. Confirm the port mapping `"5173:5173"` is present in `docker-compose.dev.yaml`

### Database connection refused

**Problem**: `Error: connect ECONNREFUSED postgres:5432`

**Solution**:

1. Verify PostgreSQL container is running: `make ps`
2. Wait for health check to pass (may take 30-60 seconds)
3. Check PostgreSQL logs: `docker logs torneria-postgres-dev`

### Port already in use

**Problem**: `Error: bind: address already in use`

**Solution**:

1. Find what uses the port: `lsof -i :3000` (macOS/Linux) or `netstat -ano | findstr :3000` (Windows), and stop that process. If it is another container, `docker ps` shows which one; stop only that container (`docker stop <name>`). For this project's own containers, use `make dev-stop`
2. If the other process must keep the port, change the host side of the mapping in `docker-compose.dev.yaml` (e.g. `"3001:3000"` or `"5433:5432"`). Do not change `PORT` in `.env.dev`: the healthcheck and Nginx expect the backend on 3000 inside the network

### Data persistence issues

**Problem**: Data is lost after stopping the environment (`docker compose down` keeps the volumes; `docker compose down -v` and `make nuke-v` delete them)

**Solution**:

- Use `make nuke` (or `make dev-stop`) instead of `make nuke-v`
- `nuke-v` removes volumes (intentional reset). For an empty database only, use `make db-reset`
- To back up the development database: `make backup` writes a dump to the backups bucket (it needs `make backup-up`). Production has no backup yet (see [Pending](#pending--next-steps))

### Slow performance (Windows/Mac)

**Problem**: Slow file system performance with mounted volumes

**Solution**:

1. Use named volumes instead of bind mounts (production does this)
2. Exclude large directories from mounts (node_modules is already excluded)
3. Check Docker Desktop resource allocation

### Swagger UI cannot load the contract

**Problem**: `http://localhost:8081` opens but shows an error loading the spec.

**Solution**:

1. Check on the host that `build/openapi.yaml` exists. If it does not, run `make openapi-docs-build` and read its output: a lint error in the contract stops the bundle.
2. Check `make openapi-docs-logs`.

### Swagger "Try it out" fails

**Problem**: requests from Swagger UI fail.

**Solution**:

1. CORS error in the browser console (F12): `ALLOWED_ORIGINS` in `.env.dev` must include `http://localhost:8081`. Recreate the backend container after changing it.
2. `404` with a NestJS error body: the request reached the backend, but the path is wrong. Check the server picked in Swagger UI: `http://localhost/api` goes through Nginx, `http://localhost:3000` goes to the backend directly, without `/api` (that prefix only exists in Nginx). See [How "Try it out" reaches the backend](#openapi-docs-service-development-only).
3. `/auth/refresh` or `/auth/logout` fail: pick the `http://localhost/api` server. The session cookie is only sent to URLs under `/api/auth`.

## Docker Compose Commands Reference

The Makefile wraps these commands (`DC_DEV` and `DC_PROD`). Run from the repository root:

```bash
# Compose with development configuration
docker compose \
  -f infrastructure/docker/docker-compose.yaml \
  -f infrastructure/docker/docker-compose.dev.yaml \
  --env-file infrastructure/docker/.env.dev \
  --env-file infrastructure/docker/.env.storage.dev \
  <command>

# Compose with production configuration
docker compose \
  -f infrastructure/docker/docker-compose.yaml \
  -f infrastructure/docker/docker-compose.prod.yaml \
  --env-file infrastructure/docker/.env.prod \
  <command>
```

The services in the `storage` and `tools` profiles are only visible with `--profile storage` or `--profile tools` (see [Development Profiles and Roles](#development-profiles-and-roles)).

## Environment Variable Expansion

Docker Compose supports environment variable substitution in compose files:

- `${VAR_NAME}`: Expands to the value from the file passed with `--env-file` (`.env.dev`, `.env.prod` or `.env.test`)
- `$${VAR_NAME}`: Escapes to literal `${VAR_NAME}` (used in shell scripts)

Example in docker-compose.yaml:

```yaml
healthcheck:
  test: ['CMD-SHELL', 'pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}']
```

The double `$$` ensures the variable is passed to the container instead of being expanded by Compose.

This same substitution mechanism (single `$`) is what builds `DATABASE_URL` from the `POSTGRES_*` variables in the `x-database-url` anchor of `docker-compose.yaml`.

## Pending / Next Steps

The DevOps work list, with priorities, is the [DevOps backlog](../../docs/seguimiento/devops/backlog-devops.md). The pieces of this setup that are still missing:

- **HTTPS**: `web` serves plain HTTP on port 80. TLS termination is pending.
- **Production backups**: the daily backup (`backup` service) and SeaweedFS exist only in development. Production has no backup or restore procedure yet.
- **Production storage**: the backend is meant to use Amazon S3 with the EC2 IAM Role; there is no production storage service in Compose.
- **Infrastructure as code** (Terraform) for the AWS resources.

## Related Documentation

- [Setup Guide](../../docs/SETUP.md) - Initial project setup and configuration
- [Makefile](../../Makefile) - Docker commands and shortcuts
- [Backend Dockerfile](../../backend/Dockerfile) - Application build configuration
- [Frontend Dockerfile](../../frontend/Dockerfile) - Application build configuration
- [Contributing Guide](../../docs/CONTRIBUTING.MD) - Team conventions and standards
