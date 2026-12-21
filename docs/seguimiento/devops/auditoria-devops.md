# Auditoría DevOps — Tornería Castro SRL · Sistema de Gestión

| | |
| --- | --- |
| **Fecha** | 2026-12-08 |
| **Rama / commit auditado** | `develop` @ `ae8b158` (árbol limpio) |
| **Alcance** | Todo el repositorio, con foco en infraestructura, contenedores, tooling, CI/CD, seguridad, operación y documentación |
| **Auditor** | Claude (rol: Senior DevOps / SRE y mentor) |
| **Destinatario** | Responsable de DevOps del equipo (perfil principiante, estudiante de Ingeniería en Sistemas) |
| **Tipo de documento** | Informe de auditoría + guía de evolución técnica + plan de aprendizaje |

> **Cómo leer este documento.** Si tenés poco tiempo: §1 (resumen), §6 (lo urgente) y §20 (orden de trabajo).
> Si querés aprender: cada hallazgo de §7 tiene un bloque **"Concepto"** que explica el fundamento antes del
> problema. El plan de estudio está en §23 y los ejercicios en §24.
>
> **Convenciones.** Los IDs son `AUD-nn` (no `DA-nn`: ese prefijo ya lo usan las "decisiones pendientes" de
> `docs/arquitectura/backend.md`). Las rutas son relativas a la raíz del repo y las
> líneas corresponden al commit auditado. "Verificado" = lo comprobé leyendo el archivo o ejecutando algo;
> "probable" = lo deduzco con buena confianza pero no lo ejecuté; "pendiente" = no lo pude comprobar.
> Ningún secreto aparece en este documento.

---

## Índice

1. [Executive Summary](#1-executive-summary)
2. [Scope and Audit Methodology](#2-scope-and-audit-methodology)
3. [Project Overview and Architecture](#3-project-overview-and-architecture)
4. [Repository Coverage](#4-repository-coverage)
5. [Audit Results Summary](#5-audit-results-summary)
6. [Critical and High Priority Findings](#6-critical-and-high-priority-findings)
7. [Detailed Findings](#7-detailed-findings)
8. [Cross-Component Consistency Review](#8-cross-component-consistency-review)
9. [Docker and Containerization Review](#9-docker-and-containerization-review)
10. [Build, Makefile and Tooling Review](#10-build-makefile-and-tooling-review)
11. [Scripts and Automation Review](#11-scripts-and-automation-review)
12. [Git Configuration and Repository Hygiene Review](#12-git-configuration-and-repository-hygiene-review)
13. [CI/CD Review](#13-cicd-review)
14. [Security Review](#14-security-review)
15. [Reliability and Operational Readiness Review](#15-reliability-and-operational-readiness-review)
16. [Documentation Review](#16-documentation-review)
17. [Missing Components and Recommended Controls](#17-missing-components-and-recommended-controls)
18. [Positive Findings](#18-positive-findings)
19. [Quick Wins](#19-quick-wins)
20. [Recommended Remediation Roadmap](#20-recommended-remediation-roadmap)
21. [Verification Checklist](#21-verification-checklist)
22. [Final Assessment](#22-final-assessment)
23. [Anexo A — DevOps Maturity Assessment y benchmark de calidad](#23-anexo-a--devops-maturity-assessment-y-benchmark-de-calidad)
24. [Anexo B — Propuesta de evolución profesional](#24-anexo-b--propuesta-de-evolución-profesional)
25. [Anexo C — Roadmap de aprendizaje](#25-anexo-c--roadmap-de-aprendizaje)
26. [Anexo D — Ejercicios prácticos](#26-anexo-d--ejercicios-prácticos)
27. [Anexo E — Cómo seguimos trabajando (mentoría)](#27-anexo-e--cómo-seguimos-trabajando-mentoría)
28. [Anexo F — Auditoría de la documentación](#28-anexo-f--auditoría-de-la-documentación)
29. [Anexo G — ADRs: estado, contradicciones y decisiones sin documentar](#29-anexo-g--adrs-estado-contradicciones-y-decisiones-sin-documentar)
30. [Anexo H — Los scripts de `scripts/`: qué hacen, por qué y si están bien ahí](#30-anexo-h--los-scripts-de-scripts-qué-hacen-por-qué-y-si-están-bien-ahí)

> La revisión ítem por ítem del backlog (antes "backlog de ingeniería", hoy backlog DevOps) ya se aplicó en
> [`backlog-devops.md`](backlog-devops.md) (2026-12-08). Desde entonces **el backlog es la lista de
> trabajo** y este documento es la referencia de cada `AUD-nn`.

---

## 1. Executive Summary

**Estado general: un entorno de desarrollo cuidado y bien pensado, con un camino a producción que todavía no
existe como tal.**

El proyecto tiene una base de ingeniería mejor que la media para su tamaño: configuración validada al
arrancar (*fail fast*), separación de credenciales por servicio, healthchecks con condiciones de arranque,
apagado ordenado, imágenes de producción sin root, un `Makefile` documentado y una cultura de decisiones
escritas (ADR). Varios problemas clásicos ya fueron detectados y corregidos por el equipo
(`docs/seguimiento/devops/backlog-devops.md`).

Los riesgos reales están en tres lugares:

1. **El "último tramo" hacia producción no está construido.** No hay backups en producción (el requisito
   RNF14 es obligatorio), no hay HTTPS (y la cookie de sesión exige `Secure`, así que la sesión se corta a los
   15 minutos sobre HTTP), no hay forma documentada de crear el primer administrador, no hay rotación de logs,
   ni un proceso de despliegue con versiones y rollback. Nada de esto rompe el desarrollo hoy; **todo esto
   bloquea un despliegue responsable**.
2. **La CI no protege lo que cree proteger.** El diseño (ADR-010) corre la suite de integración y el build de
   las imágenes de producción solo en PRs a `main`, pero `main` no recibe cambios desde el 2026-08-20 y está
   **490 commits detrás de `develop`**. En la práctica, esos dos controles nunca se ejecutan. Además, la
   verificación local (`scripts/verificar.mjs`) es más estricta que la CI (E2E, fronteras de arquitectura,
   tipos de los tests), lo que invierte la relación habitual.
3. **Deriva entre documentación y realidad.** El README raíz tiene un inicio rápido que falla, el README de
   Docker describe archivos que no existen (`nginx/frontend.conf`), variables de seguridad críticas
   (`TRUST_PROXY`, `COOKIE_SECURE`, `LOGIN_LOCK_*`) no están documentadas en ningún lado, y el backlog de
   ingeniería lleva casi dos meses sin actualizarse.

**No encontré hallazgos CRITICAL** (el sistema todavía no está en producción con datos reales; si lo
estuviera, AUD-01 y AUD-02 lo serían). Son **43 hallazgos: 4 HIGH, 26 MEDIUM, 9 LOW y 4 INFO**. Detalle en §5.

**Rendimiento** (medido): el backend de dev tarda ~3 minutos en arrancar, no detecta los cambios hechos desde
Windows (AUD-41) y el frontend consume ~54 % de CPU en reposo (AUD-42). La mayor mejora posible es trabajar con
el repo dentro de WSL2.

**Lo que confirmó la prueba en vivo** (con el entorno levantado): los 1144 tests unitarios y los 503 de
integración pasan, las fronteras de arquitectura no tienen violaciones nuevas y las imágenes de producción
construyen (también para arm64). Pero el **simulacro de restauración falló** (AUD-34: la base restaurada pierde
un índice único), el bloqueo de login registra la IP de Nginx (AUD-04), el orden de texto de producción difiere
del de los tests (AUD-30) y la verificación local falla por finales de línea CRLF (AUD-35).

**Documentación** (auditada a pedido, Anexos F y G): mucha y buena, pero con 50 links rotos, 14 de 16 ADRs sin
aprobar, dos ADRs que contradicen el código o a otro ADR, ocho decisiones implementadas sin ADR, dos
"fuentes de verdad" del contrato de la API y un backlog de ingeniería con dos meses de atraso.

**Las 5 acciones de mayor valor, en orden:**

| # | Acción | Hallazgo | Esfuerzo |
| --- | --- | --- | --- |
| 0 | Corregir la función `immutable_unaccent` con una migración nueva para que los backups se puedan restaurar | AUD-34 | Bajo |
| 1 | Hacer que la CI corra en los PRs a `develop` (o mover el Nivel 2 a `develop`) y que el build de imágenes se valide de verdad | AUD-03 | Bajo |
| 2 | Diseñar backups de producción (DB + adjuntos), retención ≥ 15 copias y un **simulacro de restauración** | AUD-01 | Medio |
| 3 | Decidir la estrategia de HTTPS (ADR) antes del primer despliegue | AUD-02 | Medio |
| 4 | Documentar y fijar las variables de seguridad de producción (`TRUST_PROXY`, cookies, bloqueo); que cada contenedor reciba solo sus variables y detectar la deriva de los `.env` reales | AUD-04, AUD-40 | Bajo |
| 5 | Arreglar el inicio rápido del README y la deriva del README de Docker | AUD-09, AUD-19 | Bajo |

---

## 2. Scope and Audit Methodology

### 2.1 Qué se hizo

1. **Inventario.** `git ls-files` (1343 archivos versionados) agrupado por carpeta; listado de archivos
   locales no versionados relevantes (`.env.*`, `node_modules`, `dist`, `build`).
2. **Lectura completa** de toda la infraestructura y el tooling (ver §4).
3. **Lectura dirigida** del código de la aplicación en los puntos donde toca la infraestructura: arranque
   (`main.ts`, `app.setup.ts`), validación de entorno, healthcheck, storage, cookies, Prisma, harness de tests.
4. **Cruce entre componentes**: Makefile ↔ Compose ↔ Dockerfiles ↔ scripts ↔ CI ↔ documentación ↔ harness.
5. **Ejecución de validadores seguros** (solo lectura o con salida a carpetas ignoradas):

   | Comando | Resultado |
   | --- | --- |
   | `node .claude/hooks/pruebas/correr.mjs` | ✅ 266/266 casos |
   | `npm run validate` en `tooling/openapi` (Redocly + Spectral) | ✅ válido (2 problemas ignorados a propósito, documentados) |
   | Prueba de las reglas G1–G3 de `.claude/hooks/guardia.mjs` contra los targets reales del Makefile | ⚠️ ver AUD-08 |
   | `npm ls` / `npm run lint` en `frontend/` (host) | ❌ no ejecutable: `frontend/node_modules` está vacío en el host (ver AUD-27) |
   | `npm ls` / `tsc --noEmit` en `backend/` (host) | ⚠️ no representativo: `node_modules` del host desactualizado respecto del lockfile (ver AUD-27) |
   | Escaneo de patrones de secretos en archivos versionados e historial de `.env*` | ✅ ningún `.env` real commiteado nunca; solo contraseñas de demo documentadas (AUD-31) |
   | `git log origin/main` vs `origin/develop` (refs actualizadas hoy) | ⚠️ `main` 490 commits atrás (AUD-03) |
   | `docker compose ... config --quiet` de dev y prod (con los `.env.example`; los `.env` reales los bloquea el guardia G5) | ✅ ambos válidos |
   | `docker compose ... config` de test | ❌ falla: el compose de test tiene `env_file: ./.env.test` fijo y ningún target lo crea (AUD-20) |
   | Nombre de proyecto resuelto por Compose en dev y prod | ⚠️ los dos `torneria` (AUD-10, confirmado) |
   | Compose con un `--env-file` inexistente (el caso del README) | ❌ `couldn't find env file`, exit 1 (AUD-09, confirmado) |
   | `docker build --target production` del backend y del frontend (amd64) | ✅ ambos construyen (backend 838 MB, frontend 106 MB) |
   | Imagen del backend sin variables de entorno | ✅ se niega a arrancar y lista los errores (fail fast confirmado) |
   | Cliente Prisma compilado sin `src/generated` en la imagen | ✅ carga: el `prisma generate` del stage `production` es redundante (AUD-23) |
   | Imagen `web` de prod con `nginx.conf` + `nginx.prod.conf` montados, sondeada con `curl` | ⚠️ sin headers de seguridad, sin gzip, sin caché, versión de Nginx expuesta (AUD-15, confirmado) |
   | Imagen `web` **sin** montar la config | ❌ las rutas de la SPA dan 404: la imagen no es autosuficiente (AUD-12/AUD-23) |
   | `docker buildx build --platform linux/arm64` del backend (arquitectura de la EC2) | ✅ construye (con emulación) |
   | **Tercera pasada, con `make dev-up` del usuario:** | |
   | `node scripts/verificar.mjs` (completa) | ❌ falla en `format:check`: 8 archivos con CRLF en la copia de trabajo; el código está bien formateado (AUD-35) |
   | `tsc` (código y tests) y `lint` del backend, en el contenedor | ✅ |
   | Unitarios del backend | ✅ 112 suites, 1144 tests |
   | Integración del backend (`test:int:all`) | ver §2.3 |
   | `fronteras.mjs --todo` | ver §2.3 |
   | `lint` y `tsc -b` del frontend, en el contenedor | ✅ |
   | Puertos publicados (`docker ps`) | ⚠️ 3000, 5432, 5173 y 80 en `0.0.0.0`/`[::]`; SeaweedFS en `127.0.0.1` (AUD-06, confirmado) |
   | Montajes del backend (`docker inspect`) | ⚠️ `/var/run/docker.sock` montado (AUD-07, confirmado) |
   | Config de logs de los contenedores | ⚠️ `json-file` sin límites (AUD-11, confirmado) |
   | Rol de la base (`pg_roles.rolsuper`) | ⚠️ el usuario de la app es superusuario (AUD-05, confirmado) |
   | Orden de texto Alpine vs Debian | ❌ órdenes distintos para el mismo `ORDER BY` (AUD-30, confirmado) |
   | Login fallido por Nginx y directo, leyendo `login_attempt` | ❌ por Nginx se registra la IP del contenedor de Nginx (AUD-04, confirmado); filas de prueba borradas |
   | `make backup` + restauración en una base descartable | ❌ el backup sube, pero **la restauración pierde un índice único** (AUD-34); base descartable borrada |
   | Lifecycle del bucket de backups | ❌ no existe (retención infinita, AUD-01) |

6. **Contraste con buenas prácticas** (documentación oficial de Docker, Compose, PostgreSQL, Nginx, GitHub
   Actions, OWASP, Twelve-Factor) aplicadas a la escala real del proyecto: una sola instancia EC2 `t4g.small`
   (arm64), pocos usuarios internos, equipo de estudiantes.

### 2.2 Qué no se hizo (y por qué)

- **No modifiqué ningún archivo del proyecto** salvo crear este informe.
- **Docker, en dos tiempos**: en la primera pasada el daemon estaba apagado; en una segunda pasada (mismo día)
  validé los compose, construí y probé las imágenes de producción; en una tercera pasada, con el entorno de
  desarrollo levantado por el usuario (`make dev-up`), corrí la verificación, los tests y las pruebas en vivo
  de la tabla de arriba. Todo lo que creé (contenedores, red, base descartable, filas de prueba) lo borré;
  quedan las imágenes `torneria-audit/*`, una imagen arm64 sin nombre (`docker image prune`), la imagen
  `postgres:16` descargada y un dump de prueba en el bucket de backups de dev.
- **E2E del frontend**: siguen sin correr (Playwright necesita los navegadores en el host y
  `frontend/node_modules` del host está vacío).
- **No leí los `.env` locales**: el proyecto los bloquea a propósito (`.claude/settings.json` → `deny Read`) y
  el intento fue rechazado. Respeté ese límite; las afirmaciones sobre "qué variables tiene `.env.prod`" quedan
  como pendientes.
- **No consulté GitHub ni AWS**: no hay `gh` instalado; la protección de ramas, el historial de ejecuciones de
  Actions, el secret scanning y la configuración de EC2/IAM/Security Groups **no están verificados**.
- **No corrí `npm audit`**: envía el árbol de dependencias a un servicio externo; queda como recomendación.

### 2.3 Resultado de la verificación del backend (tercera pasada)

`node scripts/verificar.mjs` se detiene en el primer paso que falla (`format:check`, por AUD-35). Los pasos que
no llegó a correr los ejecuté uno por uno con los mismos comandos:

| Paso | Resultado |
| --- | --- |
| `tsc` (código) | ✅ 76 s |
| `tsc` (tests) | ✅ 48 s |
| `lint` | ✅ 87 s |
| `format:check` | ❌ 8 archivos: CRLF en la copia de trabajo, no un problema del código (AUD-35) |
| Unitarios (`npm test`) | ✅ 112 suites · 1144 tests |
| Integración (`npm run test:int:all`, Postgres real con Testcontainers) | ✅ 503 tests |
| Fronteras (`fronteras.mjs --todo`) | ✅ sin violaciones nuevas en 367 archivos; 9 desvíos conocidos vigentes; **hay entradas de la línea base que ya se corrigieron** y conviene borrar de `desvios-conocidos.json` |

Lectura: el código del backend está **sano** según su propia suite. Ya no hay pruebas "en rojo a propósito"
(el backlog tiene ese ítem abierto). La marca de verificación no se dejó por AUD-35.

---

## 3. Project Overview and Architecture

### 3.1 Qué es

Sistema de gestión para una tornería (clientes, catálogos técnicos, cotizaciones, órdenes de trabajo).
Monolito modular:

| Componente | Tecnología | Dónde |
| --- | --- | --- |
| API | NestJS 11 + Prisma 7 (driver adapter `pg`) + PostgreSQL 16, arquitectura hexagonal por subsistema (ADR-013/014) | `backend/` |
| SPA | React 19 + Vite 8 + TanStack Query, mocks con MSW, E2E con Playwright | `frontend/` |
| Contrato | OpenAPI modular (Redocly/Spectral) + contrato en Markdown por sprint | `docs/api-contract/`, `tooling/openapi/` |
| Infra | Docker Compose (base + overrides dev/test/prod), Nginx, SeaweedFS (S3 local), backup con `pg_dump` | `infrastructure/docker/` |
| Automatización | `Makefile`, scripts Node (`scripts/`), harness de Claude Code (`.claude/`) | raíz |
| CI | GitHub Actions, un workflow | `.github/workflows/ci.yaml` |
| Producción (planificada) | 1 EC2 `t4g.small` (arm64), Compose, S3, IAM Role; CloudWatch/Sentry/Python PDF planificados | ADR-009 (estado: *pendiente de aprobación*) |

### 3.2 Topología de desarrollo (lo que existe)

```mermaid
flowchart LR
  B([Navegador])
  subgraph host["Máquina del dev (puertos publicados)"]
    W["web · nginx :80"]
    FE["frontend · Vite :5173"]
    BE["backend · Nest :3000"]
    PG[("postgres :5432")]
    SW["seaweed · S3 :8333 (127.0.0.1)"]
    AD["adminer :8080 (tools)"]
    SG["swagger :8081 (tools)"]
    MG["migrate (one-shot)"]
    SI["storage-init (one-shot)"]
    BK["backup (cron)"]
  end
  B --> W --> FE
  W -->|/api/| BE
  B -->|presigned URLs| SW
  BE --> PG
  MG --> PG
  BK --> PG
  BK --> SW
  SI --> SW
```

### 3.3 Topología de producción (lo que define `docker-compose.prod.yaml`)

```mermaid
flowchart LR
  U([Usuario]) -->|HTTP :80 — sin TLS| WEB["web · nginx + SPA"]
  WEB -->|/api/| API["backend (prod)"]
  API --> DB[("postgres · volumen postgres_prod_data")]
  API -->|IAM Role| S3[("S3 (AWS)")]
  MIG["migrate (deploy + seed)"] --> DB
```

Lo que **no** está: TLS, backup, logs centralizados/rotados, monitoreo, registro de imágenes, servicio Python.

### 3.4 Flujo de trabajo del equipo

- Ramas por HU (`feature/DTC-xx-...`) que se mergean **localmente** a `develop` y se pushean (ADR-010: "develop
  recibe pushes directos, sin PR"). `main` es "la rama estable", pero no recibe merges desde agosto.
- La verificación real se hace localmente con `node scripts/verificar.mjs` (corre dentro del contenedor
  `backend`) y la exige un hook de cierre del harness de IA.

---

## 4. Repository Coverage

### 4.1 Inspeccionado completo (leído línea por línea)

| Área | Archivos |
| --- | --- |
| Raíz | `Makefile`, `.gitignore`, `.gitattributes`, `README.md` |
| CI / GitHub | `.github/workflows/ci.yaml`, `.github/PULL_REQUEST_TEMPLATE.md` |
| Compose | `infrastructure/docker/docker-compose{,.dev,.prod,.test}.yaml`, `.env.example`, `.env.storage.example`, `.prettierignore` |
| Nginx | `infrastructure/docker/nginx/nginx.conf`, `nginx.dev.conf`, `nginx.prod.conf` |
| Postgres / backup | `infrastructure/docker/postgres/Dockerfile`, `backup/backup.sh`, `backup/backup-entrypoint.sh`, `init/` |
| SeaweedFS | `infrastructure/docker/seaweed/start.sh`, `init.sh`, `s3.json.template`, `lifecycle-subidas.json` |
| Dockerfiles | `backend/Dockerfile`, `frontend/Dockerfile`, `tooling/openapi/Dockerfile` y sus `.dockerignore` |
| Backend config | `package.json`, `prisma.config.ts`, `.env.example`, `tsconfig*.json`, `nest-cli.json`, `.prettierrc`, `.prettierignore` |
| Backend arranque | `src/main.ts`, `src/app.module.ts`, `src/app.setup.ts`, `src/config/*.ts`, `src/health/*` , `src/subsystems/files/infrastructure/files.module.ts`, `src/subsystems/identity/infrastructure/http/refresh-cookie.options.ts` |
| Backend tests (harness) | `test/jest-integration*.config.ts`, `test/shared/harness/global-setup.ts` |
| Frontend config | `package.json`, `vite.config.ts`, `playwright.config.ts`, `.env.example`, `tsconfig.json`, `tsconfig.node.json`, `.claude/launch.json` |
| Tooling OpenAPI | `package.json`, `redocly.yaml`, `.spectral.yaml`, `.redocly.lint-ignore.yaml` |
| Scripts | `scripts/init.mjs`, `scripts/verificar.mjs`, `scripts/lib/docker.mjs`, `scripts/lib/fuentes.mjs` (cabecera y API) |
| Harness IA | `.claude/settings.json`, `.claude/CLAUDE.md`, `.claude/rules/docs.md`, `.claude/hooks/guardia.mjs` (reglas G1–G4), `.claude/launch.json` |
| Documentación | `docs/SETUP.md`, `docs/CONTRIBUTING.MD`, `infrastructure/docker/README.md`, `docs/decisiones/009-*.md`, `010-*.md`, `docs/seguimiento/devops/backlog-devops.md`, `backend/README.md` (comandos) |

### 4.2 Inspeccionado parcialmente (muestreo dirigido)

| Área | Qué se miró | Qué no |
| --- | --- | --- |
| `backend/src/` (480 archivos) | Arranque, config, health, storage, cookies, prisma provider (grep), seeds | La lógica de dominio de cada subsistema |
| `backend/prisma/` | `schema.prisma` (generator), `seed/minimal.sql`, `populate.ts` (guard de producción), grep de `CREATE EXTENSION` en migraciones | El SQL de cada migración |
| `frontend/src/` (323 archivos) | `app/main.tsx` (activación de mocks), `shared/api/http.ts` (baseURL), `vite-env.d.ts`, grep de credenciales demo | Componentes y features |
| `.claude/hooks/` | `guardia.mjs` (cabecera y reglas), suite de pruebas (ejecutada) | `fronteras-reglas.mjs`, `acceso-agente.mjs` en detalle |
| `docs/dominio/` | RNF14 (backups) en `03-requerimientos.md` | El resto (es dominio de negocio, no DevOps) |
| `.engram/` | Manifest y contenido descomprimido (búsqueda de secretos) | — |

### 4.3 No inspeccionado (fuera de alcance DevOps o deliberadamente excluido)

- `docs/prototipo/` (HTML de UI), `docs/api-contract/openapi/**` (validado con herramienta, no leído a mano),
  `docs/funcionalidades/`, `docs/database/` (salvo la existencia de rutas), `.claude/plans/**`,
  `.claude/audit/**`, `.claude/agents/**`, `.claude/skills/**` (procesos del harness de IA).
- Archivos locales ignorados: `backend/dist/`, `build/`, `node_modules/` (solo se comprobó su estado).

### 4.4 No verificable en esta auditoría

| Qué | Por qué | Impacto en el informe |
| --- | --- | --- |
| `.env.test` | No existe en esta máquina | El compose de test no se pudo validar completo |
| E2E del frontend | Sin navegadores ni dependencias en el host | No hay afirmaciones sobre si pasan hoy |
| `.env.dev`, `.env.prod`, `.env.storage.dev`, `backend/.env` | Lectura bloqueada por política del proyecto | No sé si producción define `TRUST_PROXY`/`COOKIE_SECURE` (AUD-02, AUD-04) |
| Primera pasada sin Docker | Daemon apagado | Resuelto en la segunda y tercera pasada (§2.1) |
| Protección de ramas, required checks, historial de Actions, secret scanning | Sin `gh`/acceso a GitHub | AUD-03 se apoya en el estado de las refs de git |
| EC2, Security Groups, IAM, S3 real, DNS | Fuera del repo | Todo lo de producción es sobre lo que el repo define |
| Existencia de `actions/checkout@v7` / `setup-node@v7` | Sin consulta a la red | AUD-22 lo marca como pendiente |
| Vulnerabilidades conocidas de dependencias | `npm audit` no ejecutado | Recomendado en AUD-14 |

---

## 5. Audit Results Summary

### 5.1 Por severidad

| Severidad | Cantidad | IDs |
| --- | :-: | --- |
| CRITICAL | 0 | — |
| HIGH | 4 | AUD-01, AUD-02, AUD-03, AUD-34 |
| MEDIUM | 26 | AUD-04 … AUD-19, AUD-30, AUD-35 … AUD-43 |
| LOW | 9 | AUD-20 … AUD-28 |
| INFO | 4 | AUD-29, AUD-31, AUD-32, AUD-33 |
| **Total** | **43** | |

### 5.2 Por categoría (categoría principal de cada hallazgo)

| Categoría | Cantidad | IDs |
| --- | :-: | --- |
| BUG / ERROR | 7 | AUD-08, AUD-09, AUD-10, AUD-13, AUD-20, AUD-34, AUD-41 |
| INCONSISTENCIA | 10 | AUD-04, AUD-19, AUD-21, AUD-25, AUD-27, AUD-28, AUD-35, AUD-36, AUD-37, AUD-39 |
| SECURITY | 6 | AUD-02, AUD-05, AUD-06, AUD-07, AUD-14, AUD-40 |
| RELIABILITY | 3 | AUD-11, AUD-12, AUD-30 |
| MISSING | 8 | AUD-01, AUD-03, AUD-15, AUD-16, AUD-17, AUD-18, AUD-38, AUD-43 |
| BEST PRACTICE | 4 | AUD-22, AUD-23, AUD-24, AUD-26 |
| IMPROVEMENT | 2 | AUD-29, AUD-42 |
| TECHNICAL DEBT | 3 | AUD-31, AUD-32, AUD-33 |

> Varios hallazgos tienen categorías secundarias (por ejemplo AUD-02 es SECURITY + BUG); se cuentan una vez.

### 5.3 Matriz severidad × naturaleza (para distinguir lo demostrado de lo opcional)

| Naturaleza | IDs |
| --- | --- |
| **Error demostrado** (falla o hace algo distinto de lo que dice) | AUD-04, AUD-08, AUD-09, AUD-13, AUD-20, AUD-30, AUD-34, AUD-35 |
| **Riesgo real** (no falla hoy; fallará o expone algo en un escenario concreto) | AUD-01, AUD-02, AUD-03, AUD-05, AUD-06, AUD-07, AUD-10, AUD-11, AUD-14, AUD-40 |
| **Problema de diseño** | AUD-12, AUD-15, AUD-16, AUD-17, AUD-18, AUD-41, AUD-42 |
| **Desviación de buena práctica** | AUD-22, AUD-23, AUD-24, AUD-26 |
| **Deriva documental / gobernanza** | AUD-19, AUD-21, AUD-25, AUD-27, AUD-28, AUD-36, AUD-37, AUD-38, AUD-39 |
| **Mejora opcional / condicionada al futuro** | AUD-29, AUD-31, AUD-32, AUD-33 |

---

## 6. Critical and High Priority Findings

| ID | Título | Por qué es alto | Cuándo resolverlo |
| --- | --- | --- | --- |
| **AUD-01** | Producción no tiene backups ni procedimiento de restauración (RNF14) | Un disco o un `down -v` equivocado = pérdida total de datos del cliente; RNF14 es obligatorio | **Antes** de cargar datos reales |
| **AUD-02** | Producción sirve HTTP plano; la cookie de refresh es `Secure` por defecto | O la sesión se corta a los 15 min, o alguien "arregla" con `COOKIE_SECURE=false` y expone tokens y contraseñas en texto plano | **Antes** del primer despliegue accesible por el cliente |
| **AUD-03** | La CI de Nivel 2 (integración + build de imágenes) en la práctica nunca corre | `main` está 490 commits detrás; nada automático valida migraciones contra Postgres real ni los Dockerfiles de producción | **Ya** (cambio de una línea + decisión del equipo) |
| **AUD-34** | Restaurar un backup pierde el índice único de nombre de fábrica | Demostrado en un simulacro: la restauración "termina" y la base queda sin una regla de negocio, en silencio | **Ya** (una migración chica, que generás y aplicás vos) |

No hay CRITICAL porque todavía no hay producción con datos. **Si se despliega sin resolver AUD-01 y AUD-02,
ambos pasan a CRITICAL.**

---

## 7. Detailed Findings

> Formato: cada hallazgo tiene ficha, **Concepto** (lo que necesitás saber para entenderlo), descripción,
> evidencia, impacto, escenario de fallo, recomendación (con alternativas cuando hay más de una razonable),
> ejemplo, prioridad y fundamento.

---

### [AUD-01] Producción no tiene backups ni procedimiento de restauración

- **Categoría:** MISSING (secundaria: RELIABILITY)
- **Severidad:** HIGH
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.prod.yaml` (no define `backup`), `infrastructure/docker/docker-compose.dev.yaml:209-237`, `infrastructure/docker/postgres/backup/backup.sh`, `docs/dominio/03-requerimientos.md:301-305`, `docs/decisiones/009-deploy-infrastructure.md` (§8)
- **Estado:** verificado

**Concepto — RPO, RTO y "un backup que no se restauró no es un backup".**
- **RPO** (*Recovery Point Objective*): cuántos datos podés perder como máximo. Backup diario ⇒ RPO ≤ 24 h.
- **RTO** (*Recovery Time Objective*): cuánto podés tardar en volver a estar operativo.
- **Regla 3-2-1**: 3 copias, en 2 medios distintos, 1 fuera del lugar. Para este proyecto alcanza con: datos
  vivos en el volumen de la EC2 + dumps en S3 (otro servicio, otra durabilidad) + versionado/retención en S3.
- Un `pg_dump` es un **backup lógico** (SQL/formato custom que se reconstruye con `pg_restore`). Es simple y
  portable; para una base chica es la opción correcta. Los snapshots de EBS son un complemento barato.
- **Un backup sin restauración probada es una suposición.** Los fallos típicos (dump vacío, credenciales
  vencidas, bucket equivocado, versión de `pg_restore` incompatible) solo aparecen al restaurar.

**Descripción.** El servicio `backup` (cron diario con `pg_dump` → bucket S3) existe solo en el override de
desarrollo, bajo el perfil `storage`. El compose de producción no tiene ningún mecanismo de backup. Además,
incluso el backup de desarrollo:
- no tiene **retención** (no hay regla de ciclo de vida en el bucket de backups: los dumps se acumulan para siempre);
- no respalda los **adjuntos** (RNF14 dice "base de datos y adjuntos");
- exige claves estáticas (`S3_BACKUP_ACCESS_KEY`), incompatibles con el IAM Role que ADR-009 prevé en producción;
- no **verifica** el dump (solo que no esté vacío) ni **avisa** si falla (solo escribe al log);
- no tiene **procedimiento de restauración** documentado ni probado.

**Evidencia.**
- RNF14: *"Backup automático diario de la base de datos y de los adjuntos, conservando ≥ 15 copias. RPO ≤ 24 h;
  RTO ≤ 4 h hábiles. Verificación: simulacro de restauración."* (`docs/dominio/03-requerimientos.md:303-305`).
- ADR-009 propone respaldo **semanal** (contradice RNF14; ya registrado en `inconsistencias-documentales.md`).
- `backup.sh:20-21` falla si faltan `S3_BACKUP_ACCESS_KEY/SECRET_KEY`.
- `backlog-devops.md:102` — ítem P1 de respaldos, abierto.
- **Simulacro ejecutado en dev (2026-12-08):** `make backup` subió el dump en 4,5 s; `aws s3api
  get-bucket-lifecycle-configuration` sobre el bucket de backups → `NoSuchLifecycleConfiguration` (sin
  retención); la restauración en una base descartable tardó ~10 s **pero terminó con un error y un índice
  menos** (76 → 75). Ver **AUD-34**: hoy un backup **no** devuelve la base tal como estaba.

**Por qué importa.** La base de datos vive en un único volumen Docker de una única instancia EC2 (punto único
de falla aceptado por ADR-009). Sin backups, cualquiera de estos eventos es irrecuperable: falla del volumen
EBS, terminación accidental de la instancia, un `make` equivocado (ver AUD-08), una migración destructiva, o
ransomware/acceso indebido.

**Escenario de fallo.** Alguien corre `docker compose ... down -v` en la EC2 para "reiniciar limpio" después de
un error de despliegue. El volumen `postgres_prod_data` desaparece con meses de cotizaciones.

**Recomendación (obligatorio antes de datos reales).**
1. Agregar `backup` al compose de producción, reutilizando la imagen `postgres/Dockerfile` (target `backup`):
   misma versión de `pg_dump` que el servidor (ya resuelto por diseño, bien hecho).
2. Hacer las claves opcionales en `backup.sh`: si no vienen, el AWS CLI usa el IAM Role de la instancia.
3. Bucket de backups en S3 con **versionado** + **regla de ciclo de vida** (ej. conservar 35 días ⇒ ≥ 15
   copias diarias con margen) y **bloqueo de borrado** para el rol de la EC2 (el rol solo `PutObject`, no
   `DeleteObject`: así un atacante en la instancia no puede borrar los backups).
4. Adjuntos: activar **versionado** en el bucket de archivos (protege contra borrado/sobrescritura) y, si el
   cliente lo exige, replicación a otro bucket/región. Para la escala del proyecto, versionado + lifecycle de
   versiones no corrientes es suficiente.
5. Verificación mínima en `backup.sh`: `pg_restore --list "$file" > /dev/null` antes de subir.
6. Alerta: lo más simple es un *dead man's switch* (un servicio de "heartbeat" gratuito al que el script hace
   ping al terminar bien; si no llega el ping, te avisa por mail). Alternativa más adelante: CloudWatch.
7. **Runbook de restauración** escrito y un **simulacro** (restaurar el último dump en una base descartable y
   contar filas de tablas clave). Repetirlo cada mes o después de cambios de esquema grandes.
8. Backup **previo a cada migración** de producción (ver AUD-12).

**Ejemplo de solución.**

```yaml
# docker-compose.prod.yaml (fragmento)
  backup:
    build:
      context: ./postgres
      target: backup
    restart: unless-stopped
    init: true
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      PGHOST: postgres
      PGUSER: ${POSTGRES_USER}
      PGPASSWORD: ${POSTGRES_PASSWORD}
      PGDATABASE: ${POSTGRES_DB}
      S3_BUCKET_BACKUPS: ${S3_BUCKET_BACKUPS}
      AWS_DEFAULT_REGION: ${S3_REGION}
      # Sin claves: el AWS CLI toma el IAM Role de la EC2.
```

```sh
# backup.sh (cambios conceptuales)
if [ -n "${S3_BACKUP_ACCESS_KEY:-}" ]; then
  export AWS_ACCESS_KEY_ID="$S3_BACKUP_ACCESS_KEY"
  export AWS_SECRET_ACCESS_KEY="${S3_BACKUP_SECRET_KEY:?falta S3_BACKUP_SECRET_KEY}"
fi
pg_dump --format=custom --file="$file"
pg_restore --list "$file" > /dev/null   # el dump es legible
```

```json
// Ciclo de vida del bucket de backups (AWS)
{ "Rules": [{ "ID": "retener-35-dias", "Status": "Enabled", "Filter": { "Prefix": "" },
  "Expiration": { "Days": 35 }, "NoncurrentVersionExpiration": { "NoncurrentDays": 7 } }] }
```

Restauración (runbook mínimo):

```bash
aws s3 cp s3://<bucket-backups>/db-2026-12-08T03-00-00Z-auto.dump /tmp/restore.dump
docker compose ... exec -T postgres createdb -U "$POSTGRES_USER" restore_check
docker compose ... exec -T postgres pg_restore -U "$POSTGRES_USER" -d restore_check --no-owner < /tmp/restore.dump
docker compose ... exec -T postgres psql -U "$POSTGRES_USER" -d restore_check -c 'SELECT count(*) FROM quote;'
```

**Alternativas.** (a) RDS con backups automáticos y PITR: resuelve todo esto, pero cuesta más y ADR-009 lo dejó
para el futuro; (b) snapshots de EBS con Data Lifecycle Manager: baratos y fáciles, pero restauran la máquina
entera y no son portables; buen **complemento**, no reemplazo. **Recomiendo:** `pg_dump` a S3 (ya tenés el 80 %),
más snapshots EBS diarios como segunda red.

**Prioridad.** Bloqueante para producción. Corregir también ADR-009 (semanal → diario) proponiéndolo como
cambio de documentación normativa.

**Fundamento.** RNF14 del propio proyecto; principio de *Defense in Depth*; documentación de PostgreSQL
"Backup and Restore" (cap. 26, `pg_dump`/`pg_restore`); AWS S3 Versioning/Lifecycle.

---

### [AUD-02] Producción sirve HTTP plano y la cookie de sesión exige `Secure`

- **Categoría:** SECURITY (secundaria: BUG)
- **Severidad:** HIGH
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/nginx/nginx.prod.conf:9-10`, `infrastructure/docker/docker-compose.prod.yaml:37-38`, `backend/src/subsystems/identity/infrastructure/http/refresh-cookie.options.ts:24-29`, `docs/decisiones/009-deploy-infrastructure.md` (paso 5)
- **Estado:** verificado por lectura (configuración + código); comportamiento del navegador según el estándar de cookies

**Concepto — TLS, cookies `Secure` y por qué no se "arregla" apagando `Secure`.**
- **TLS** (lo que pone la "s" en HTTPS) cifra y autentica la conexión. Sin TLS, cualquiera en la red (wifi del
  taller, ISP, un proxy) puede leer y modificar el tráfico: contraseñas del login, el access token, la cookie.
- Una cookie con atributo **`Secure`** solo se envía por HTTPS. Los navegadores **rechazan guardar** una cookie
  `Secure` que llega por HTTP desde un origen que no sea `localhost`.
- El diseño de sesión del proyecto: access token de 15 min en memoria + refresh token en cookie `HttpOnly`,
  `Secure`, `SameSite=Strict`, `Path=/api/auth`. Es un buen diseño… **que depende de HTTPS**.
- **TLS termination**: el punto donde se descifra el tráfico. Acá sería el contenedor `web` (Nginx) o un proxy
  delante (Caddy, ALB, Cloudflare).

**Descripción.** `nginx.prod.conf` solo escucha en `:80` y el compose de producción publica solo `80:80`. No hay
certificado, ni redirección a HTTPS, ni HSTS. El backend emite la cookie de refresh con `Secure=true` por
defecto (`COOKIE_SECURE` ausente ⇒ `'true'`).

**Por qué importa.** Sobre `http://<ip-o-dominio>`:
1. El navegador descarta la cookie `refresh_token` ⇒ el login "funciona", pero a los 15 minutos el refresh falla
   y el usuario es expulsado. Parece un bug de la aplicación.
2. La "solución" tentadora es `COOKIE_SECURE=false` ⇒ refresh token, access token y contraseñas viajan en claro.
   Para un sistema con datos comerciales y CUITs de clientes, es inaceptable.

**Escenario de fallo.** Primer despliegue en EC2 "para que el cliente lo pruebe": el cliente entra, trabaja 20
minutos, lo saca del sistema y pierde el formulario que estaba completando.

**Recomendación (obligatorio antes de exponer a usuarios).** Decidir la terminación TLS en un ADR (es
infraestructura nueva: la regla del proyecto exige ADR). Opciones razonables a esta escala:

| Opción | Pros | Contras | Costo |
| --- | --- | --- | --- |
| **Nginx + Certbot** (Let's Encrypt, desafío HTTP-01) | Mantiene Nginx, que el equipo ya conoce; estándar | Hay que orquestar la renovación (cron/contenedor) y recargar Nginx | Gratis |
| **Caddy** como proxy de borde | HTTPS automático (emisión + renovación), configuración mínima | Componente nuevo que aprender; reemplaza o se suma a Nginx | Gratis |
| ALB + ACM | Certificados gestionados, base para escalar | Costo fijo mensual, más piezas de AWS | ~USD 16+/mes |
| Cloudflare (proxy) | TLS + CDN + protección | Dependencia externa, DNS en Cloudflare; TLS Cloudflare→EC2 hay que configurarlo igual ("Full strict") | Gratis |

**Mi recomendación para este proyecto:** Nginx + Certbot, porque mantiene una sola tecnología de proxy y el
aprendizaje se transfiere; si el equipo prefiere minimizar operación, Caddy es igual de válido. En cualquier
caso: redirección 80→443, HSTS **después** de confirmar que HTTPS funciona, y nunca `COOKIE_SECURE=false` fuera
de `localhost`.

**Ejemplo de solución (Nginx).**

```nginx
server {
  listen 80;
  location /.well-known/acme-challenge/ { root /var/www/certbot; }
  location / { return 301 https://$host$request_uri; }
}
server {
  listen 443 ssl;
  http2 on;
  server_name app.ejemplo.com.ar;
  ssl_certificate     /etc/letsencrypt/live/app.ejemplo.com.ar/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/app.ejemplo.com.ar/privkey.pem;
  add_header Strict-Transport-Security "max-age=31536000" always;  # recién cuando HTTPS esté probado
  # ... root, location /, location /api/ como hoy
}
```

**Prioridad.** Bloqueante para el primer despliegue con usuarios. Mientras tanto, el backlog ya prevé "puerto
80 abierto solo a las IP del equipo" (Security Group): es una mitigación válida **temporal**.

**Fundamento.** OWASP ASVS V9 (comunicaciones) y V3 (gestión de sesión); MDN "Set-Cookie: Secure"; ADR-009
paso 5 ya lo exige.

---

### [AUD-03] La CI de Nivel 2 (integración y build de imágenes) en la práctica nunca se ejecuta

- **Categoría:** MISSING (secundaria: INCONSISTENCIA)
- **Severidad:** HIGH
- **Confianza:** alta
- **Archivos:** `.github/workflows/ci.yaml:3-7,72-73,93-94`, `docs/decisiones/010-continuous-integration.md`, `docs/seguimiento/devops/backlog-devops.md:35-38`
- **Estado:** verificado (refs de git actualizadas el 2026-12-08)

**Concepto — quality gates y "shift left".**
- Un **quality gate** es un control automático que tiene que pasar para que un cambio avance. Solo protege si
  está **en el camino** por el que efectivamente pasan los cambios.
- **Shift left**: mover las verificaciones lo más temprano posible, porque un error encontrado en el push cuesta
  minutos y encontrado semanas después cuesta horas (y nadie recuerda el contexto).
- La CI es la verificación **reproducible y neutral**: corre igual para todos, en una máquina limpia, sin
  depender de que alguien se acuerde de correr algo.

**Descripción.** El workflow se dispara en `push` a `develop` y en `pull_request` a `main`. Los jobs
`backend-integration` (Postgres real con Testcontainers, migraciones, contrato) y `docker-build` (imágenes de
producción) solo corren en PR a `main`. Pero:

- `origin/main` tiene su último commit el **2026-08-20** y está **490 commits detrás** de `origin/develop`.
- El workflow con esos jobs se escribió en octubre. Es decir: **probablemente nunca se ejecutaron**.
  (El backlog lo anticipa: "Seguir la primera ejecución real del Nivel 2", abierto.)
- Los PR hacia `develop` no disparan la CI (`pull_request: branches: [main]`), así que la CI de Nivel 1 corre
  **después** de que el cambio ya está en `develop`.
- `cancel-in-progress: true` también cancela ejecuciones de pushes a `develop`: si dos pushes llegan seguidos,
  el primero queda sin resultado y, si `develop` se rompe, no se sabe qué commit lo rompió.

**Por qué importa.** Las migraciones manuales (constraints, índices parciales, triggers, `unaccent`) y los
Dockerfiles de producción no tienen ninguna validación automática. Hoy la única red es `verificar.mjs` local,
que depende de la disciplina de cada dev (ADR-010 rechazó explícitamente "solo localmente" por esa razón).
Además nadie construye nunca las imágenes de producción: ni en CI ni en el día a día (dev usa otros targets).

**Escenario de fallo.** Un cambio en `backend/.dockerignore` o en el stage `production` rompe el build de
producción. Nadie lo nota durante semanas; aparece el día del despliegue, con presión de tiempo.

> **Comprobado en la segunda pasada:** hoy las dos imágenes de producción **sí construyen** (amd64). El riesgo
> no es que estén rotas, sino que nada avisaría si se rompen.

**Recomendación.**
1. **Obligatorio y barato:** disparar la CI en PRs a `develop` y `main`, y cancelar solo en PRs:
   ```yaml
   on:
     push:
       branches: [develop]
     pull_request:
       branches: [develop, main]
     workflow_dispatch:
   concurrency:
     group: ${{ github.workflow }}-${{ github.ref }}
     cancel-in-progress: ${{ github.event_name == 'pull_request' }}
   ```
2. **Decisión del equipo (actualizar ADR-010):** como `main` no se usa, mover `backend-integration` y
   `docker-build` a **cada push a `develop`** (la alternativa que ADR-010 ya listaba como "primera opción" si el
   Nivel 2 fallaba). La suite de integración tarda minutos, no horas; con `needs: backend` no gasta si el
   build ya falló.
3. Definir qué significa `main` hoy: o se retoma como rama de releases (merge `develop → main` por sprint, con
   PR y checks obligatorios), o se documenta que la rama estable es `develop`. Lo peor es el estado actual:
   un control escrito que nadie atraviesa.
4. Configurar los **required status checks** en la rama que reciba PRs (no pude verificar si existen).

**Prioridad.** Inmediata: es el cambio con mejor relación valor/esfuerzo de toda la auditoría.

**Fundamento.** ADR-010 (su propia sección "Evolución futura"); principio de *Automated Quality Gates* y
*Shift Left*; GitHub Docs "Events that trigger workflows" y "Using concurrency".

---

### [AUD-04] Variables de seguridad sin documentar; sin `TRUST_PROXY` el bloqueo de login cuenta la IP de Nginx

- **Categoría:** INCONSISTENCIA (secundaria: SECURITY)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `backend/src/config/env.validation.ts:64-125`, `backend/src/main.ts:15-19`, `infrastructure/docker/.env.example`, `backend/.env.example`, `infrastructure/docker/README.md:129-153`, `docs/CONTRIBUTING.MD:62`
- **Estado:** verificado (búsqueda en todo `docs/`, `infrastructure/`, `.env.example` y READMEs: cero menciones) y **demostrado en vivo**: en dev `TRUST_PROXY` no está definida; un login fallido que entra por Nginx queda registrado en `login_attempt` con la clave `u:<usuario>|ip:::ffff:172.18.0.7`, que es la IP del contenedor de Nginx, no la del cliente. El mismo login directo a `:3000` registra la IP del gateway de Docker. (Las filas de prueba se borraron.)

**Concepto — proxies inversos y la IP del cliente.** Detrás de Nginx, la conexión TCP que ve Nest viene de
Nginx, no del navegador. Nginx agrega la IP real en `X-Forwarded-For`. Express solo confía en ese header si se
le dice cuántos proxies hay delante (`trust proxy`). Confiar de más es peligroso (un cliente podría falsificar
su IP); confiar de menos hace que todos los usuarios "tengan la misma IP".

**Descripción.** El backend acepta y usa estas variables, pero ninguna aparece en los `.env.example`, en el
README de Docker ni en `SETUP.md`: `TRUST_PROXY`, `COOKIE_SECURE`, `COOKIE_REFRESH_NAME`, `COOKIE_REFRESH_PATH`,
`COOKIE_REFRESH_SAMESITE`, `SESSION_INACTIVITY_TTL`, `BCRYPT_COST`, `LOGIN_LOCK_THRESHOLD`, `LOGIN_LOCK_WINDOW`,
`LOGIN_LOCK_LADDER`, `LOGIN_LOCK_USER_THRESHOLD`, `LOGIN_LOCK_USER_WINDOW`, `LOGIN_LOCK_USER_LADDER`. Esto
viola la regla de `CONTRIBUTING.MD` ("si tu PR introduce una variable de entorno nueva, debe actualizar el
`.env.example`").

**Por qué importa.** `main.ts` solo activa `trust proxy` si `TRUST_PROXY=true`. En producción (y en dev a
través de `http://localhost`) todo el tráfico pasa por Nginx. Sin la variable, `req.ip` es la IP del
contenedor `web` para **todos** los usuarios, y el nivel de bloqueo "usuario + IP" (5 intentos) degenera en
"usuario desde cualquier lado": cualquiera puede bloquear la cuenta `admin` con 5 intentos fallidos desde su
casa (denegación de servicio sobre cuentas).

**Escenario de fallo.** Un ex-empleado conoce los nombres de usuario y, cada mañana, prueba 5 contraseñas
falsas por usuario: nadie puede entrar durante la escala de bloqueo.

**Recomendación.** Documentar las 13 variables en `infrastructure/docker/.env.example` (con el valor de
producción recomendado comentado) y en la tabla del README de Docker; en particular:

```env
# Hay un proxy (nginx) delante: req.ip pasa a ser la IP del cliente. true en dev con nginx y en prod.
TRUST_PROXY=true
# Cookie del refresh token. Secure exige HTTPS (fuera de localhost). No poner false en producción.
# COOKIE_SECURE=true
```

Un control automático sencillo: un test unitario que compare las propiedades de `EnvironmentVariables` con las
claves (activas o comentadas) de `infrastructure/docker/.env.example` y falle si falta alguna. Convierte la
regla de CONTRIBUTING (hoy manual) en un gate.

**Prioridad.** Antes del primer despliegue (es trivial y evita un error silencioso).

**Fundamento.** Twelve-Factor III (config); Express "Behind proxies"; *Explicit over Implicit*.

---

### [AUD-05] El backend se conecta a PostgreSQL como superusuario

- **Categoría:** SECURITY
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.yaml:3-4,36-39`
- **Estado:** verificado en ejecución (`select rolsuper from pg_roles where rolname = current_user` → `t` para el usuario que usa el backend)

**Concepto — mínimo privilegio en bases de datos.** Un superusuario de PostgreSQL puede leer y borrar todo,
crear extensiones, leer archivos del servidor y ejecutar comandos del sistema operativo (`COPY ... PROGRAM`).
La práctica profesional es separar al menos dos roles: el **dueño del esquema** (lo usan las migraciones:
`CREATE/ALTER/DROP`) y el **rol de la aplicación** (solo `SELECT/INSERT/UPDATE/DELETE`).

**Descripción.** `DATABASE_URL` se arma con `POSTGRES_USER`, el mismo usuario que la imagen oficial crea como
superusuario. Backend, `migrate`, `backup` y Adminer usan esa misma identidad.

**Por qué importa.** Una vulnerabilidad en el backend (una consulta raw mal armada en el futuro, una
dependencia comprometida) pasa de "acceso a datos" a "control del contenedor de base de datos". Prisma
parametriza las consultas (bien), pero la defensa en profundidad no depende de que el código sea perfecto.

**Recomendación.** Profesional, no urgente para dev; recomendable antes de producción:
- Rol `torneria_owner` (dueño; lo usa `migrate`) y rol `torneria_app` (DML; lo usa `backend`).
- `CREATE EXTENSION unaccent` lo puede hacer el dueño de la base (es una extensión *trusted* desde PG 13).
- Dos URLs: `MIGRATE_DATABASE_URL` y `DATABASE_URL`.

```sql
-- postgres/init/01-roles.sql (corre solo con el volumen vacío)
CREATE ROLE torneria_app LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE torneria TO torneria_app;
GRANT USAGE ON SCHEMA public TO torneria_app;
ALTER DEFAULT PRIVILEGES FOR ROLE torneria_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO torneria_app;
ALTER DEFAULT PRIVILEGES FOR ROLE torneria_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO torneria_app;
```

> Ojo: un script de `init/` con contraseña necesita recibirla por variable (script `.sh` con `psql -v`), no
> escrita en el archivo. Y en una base existente hay que aplicarlo a mano o con una migración.

**Prioridad.** Fase "Professional" (antes de datos reales si es posible).

**Fundamento.** *Least Privilege*; CIS PostgreSQL Benchmark (roles de aplicación no superusuarios);
PostgreSQL docs "Database Roles" y "ALTER DEFAULT PRIVILEGES".

---

### [AUD-06] En desarrollo, Postgres, backend, Vite y Adminer escuchan en todas las interfaces

- **Categoría:** SECURITY
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.dev.yaml:5-6,55-56,67-68,98-99,123-124,143-144` (contraste: `:160-161` SeaweedFS en `127.0.0.1`), `frontend/vite.config.ts:146`
- **Estado:** verificado en ejecución (`docker ps`: `0.0.0.0:3000`, `0.0.0.0:5432`, `0.0.0.0:5173`, `0.0.0.0:80`, también en `[::]`; SeaweedFS en `127.0.0.1:8333`)

**Concepto — `ports: "5432:5432"` vs `"127.0.0.1:5432:5432"`.** Publicar un puerto sin IP lo abre en **todas**
las interfaces de la máquina (`0.0.0.0`): wifi, LAN, VPN. Con `127.0.0.1:` solo es accesible desde la propia
máquina. Docker además inserta sus propias reglas de firewall, que en Linux **saltean** `ufw`.

**Descripción.** Postgres (credenciales de ejemplo públicas en el repo y rol superusuario), el backend, Vite,
Nginx y Adminer se publican en todas las interfaces. Curiosamente, SeaweedFS sí está restringido a
`127.0.0.1` — la buena práctica ya está en el repo, solo no se aplicó de forma uniforme.

**Escenario de fallo.** Un dev trabaja desde la red de la facultad o un bar. Alguien en la misma red se conecta
a `:5432` con `torneria_dev/torneria_dev` (públicas en `.env.example`) y, como es superusuario, ejecuta
comandos dentro del contenedor.

**Recomendación.** Publicar con `127.0.0.1:` todo lo que no necesite verse desde otra máquina. Si alguien
necesita probar desde el celular en la LAN, que lo haga con un override local (`docker-compose.override.yml`
ya está en `.gitignore`).

```yaml
ports:
  - '127.0.0.1:5432:5432'
```

**Prioridad.** Quick win.

**Fundamento.** *Secure by Default*; Docker docs "Published ports" (advertencia sobre `0.0.0.0` y firewalls).

---

### [AUD-07] `docker.sock` montado en el backend de desarrollo (y no portable a Linux)

- **Categoría:** SECURITY (secundaria: portabilidad)
- **Severidad:** MEDIUM
- **Confianza:** alta (riesgo) · media (falla en Linux)
- **Archivos:** `infrastructure/docker/docker-compose.dev.yaml:12,14-15`, `backend/Dockerfile:8`
- **Estado:** verificado en ejecución (montaje: `docker inspect` muestra `bind /var/run/docker.sock`) · probable (falla en hosts Linux)

**Concepto — el socket de Docker es root.** Quien puede hablar con `/var/run/docker.sock` puede crear un
contenedor que monte `/` del host: es equivalente a ser root en la máquina. Se monta acá para que
Testcontainers (tests de integración) pueda levantar Postgres desde dentro del contenedor `backend`.

**Descripción.** (1) Cualquier dependencia npm del backend que se ejecute en desarrollo (un `postinstall`
malicioso, un paquete comprometido) obtiene control del host del dev. (2)
`TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal`: ese nombre existe en Docker Desktop (Windows/Mac), pero en
Docker Engine sobre Linux **no** se resuelve salvo que se agregue `extra_hosts`. Un dev con Linux no podría
correr la integración dentro del contenedor.

**Recomendación.** Es una decisión con trade-offs (ya está en el backlog como P3, "decisión del equipo"):

| Opción | Pro | Contra |
| --- | --- | --- |
| Mantener + documentar el riesgo + `extra_hosts` | Cero cambios en el flujo de `verificar.mjs` | Sigue siendo root-equivalente |
| Correr la integración desde el host (Node local) | Elimina el riesgo | Exige Node local; rompe "todo dentro de Docker" |
| Postgres de test como servicio del compose (perfil `test`) en vez de Testcontainers dentro del contenedor | Sin socket; más rápido | Cambia el harness de tests |

Para ya: agregar portabilidad.

```yaml
extra_hosts:
  - 'host.docker.internal:host-gateway'
```

**Prioridad.** Portabilidad: quick win. Riesgo: decisión del equipo; recomiendo la tercera opción a mediano plazo.

**Fundamento.** Docker docs "Protect the Docker daemon socket"; OWASP Docker Security Cheat Sheet (regla #1).

---

### [AUD-08] El guardia del harness no bloquea los targets destructivos reales del Makefile

- **Categoría:** BUG
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `.claude/hooks/guardia.mjs` (regla G2), `Makefile:150-151,253-258,320-330`
- **Estado:** verificado (ejecuté las expresiones de G1–G3 contra los nombres de target)

**Concepto — un control que no se prueba contra la realidad se desactualiza.** El guardia es un control
preventivo: intercepta comandos antes de que la IA los ejecute. Su valor depende de que sus patrones sigan
coincidiendo con los comandos reales después de cada refactor del Makefile.

**Descripción.** G2 bloquea `make (dev-down-v|clean)`, targets que **ya no existen**. Los destructivos actuales
pasan:

| Comando | ¿Lo bloquea G1–G3? | Qué hace |
| --- | --- | --- |
| `make nuke-v` | **No** | Borra contenedores **y volúmenes** (DB + storage) |
| `make test-down-v`, `make test-clean` | **No** | Borran volúmenes del entorno de test (y ver AUD-10) |
| `make db-reset` | **No** | `prisma migrate reset --force` dentro del contenedor: vacía la base |
| `make nuke` | No | Borra contenedores (no datos) |
| `make migrate-dev` | Sí (G1) | — |

`db-reset` es especialmente relevante: el CLAUDE.md prohíbe a la IA correr migraciones y resets, y el texto
`migrate reset` está **dentro** del Makefile, no en el comando, así que ni G1 ni los `deny` de
`settings.json` lo ven.

**Recomendación.** Actualizar G2 y, más importante, agregar a la suite de pruebas un caso que **lea el Makefile**
y verifique que todo target cuya receta contenga `down -v`, `migrate reset` o `volume rm` esté bloqueado. Así
el próximo renombre rompe un test en vez de abrir un hueco.

```js
// idea de caso de prueba (pruebas/guardia.casos.mjs)
const destructivos = targetsCuyaRecetaContiene(/down\s+-v|migrate\s+reset|volume\s+rm/);
for (const t of destructivos) esperarBloqueo(`make ${t}`);
```

> Editar `.claude/hooks/` requiere confirmación (`settings.json` → `ask`). Lo dejo como propuesta.

**Prioridad.** Quick win de alto valor (protege datos locales).

**Fundamento.** *Defense in Depth*; "tests de controles": un control de seguridad sin prueba de regresión no
es un control.

---

### [AUD-09] El inicio rápido del README raíz falla

- **Categoría:** BUG (secundaria: documentación)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `README.md:14-25`, `Makefile:39`
- **Estado:** verificado por ejecución (`docker compose ... --env-file <inexistente> config` → `couldn't find env file`, exit 1)

**Descripción.** El README indica `cp infrastructure/docker/.env.example infrastructure/docker/.env.dev` y
`make dev-up`. Pero `DC_DEV` pasa **dos** `--env-file`, incluido `.env.storage.dev`, que ese paso no crea ⇒
`docker compose` termina con "couldn't find env file". Además: dice que Swagger está en `:8081` (no arranca con
`dev-up`, solo con `tools-up`) y conserva un comentario de plantilla ("Section to paste into the repo's main
README.md"). `SETUP.md` sí usa el comando correcto (`make dev-env`).

**Por qué importa.** Es lo primero que lee alguien nuevo. Un onboarding que falla en el paso 2 erosiona la
confianza en toda la documentación.

**Recomendación.**

```bash
make dev-env     # crea .env.dev y .env.storage.dev desde los .example
make dev-build   # primera vez: construye imágenes y levanta todo
make ps
```

**Prioridad.** Quick win.

---

### [AUD-10] Dev, test y prod comparten el nombre de proyecto Compose `torneria`

- **Categoría:** BUG
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.yaml:1`, `Makefile:39-41,311-330`, `infrastructure/docker/docker-compose.test.yaml`
- **Estado:** verificado (Compose resuelve `name: torneria` para dev y prod con `config --format json`); el efecto de recreación al correr `make test-up` es probable (no lo ejecuté para no tocar tu entorno)

**Concepto — el "proyecto" de Compose.** Compose identifica sus contenedores por (nombre de proyecto, nombre de
servicio), no por `container_name`. Si dos configuraciones distintas usan el mismo proyecto y el mismo servicio
(`backend`), Compose las considera **la misma** y recrea el contenedor con la configuración nueva. Los volúmenes
se nombran `<proyecto>_<volumen>`.

**Descripción.** `name: torneria` está en el archivo base, así que `make test-up` en la máquina de un dev
(con dev corriendo) recrea `backend`, `postgres`, `web` y `migrate` con la configuración de test. Y
`make test-clean` (`down -v --remove-orphans`) considera "huérfanos" a `frontend`, `seaweed`, `backup`, etc. de
dev y los elimina. Los datos de dev sobreviven (volúmenes distintos), pero el entorno queda desarmado sin aviso.

**Recomendación.** Darle a cada entorno su propio proyecto, **sin tocar dev** (cambiar el nombre de dev
renombraría sus volúmenes y "perdería" la base local):

```make
DC_TEST := docker compose -p torneria-test -f $(COMPOSE_BASE) -f $(COMPOSE_TEST) --env-file $(ENV_TEST)
DC_PROD := docker compose -p torneria-prod -f $(COMPOSE_BASE) -f $(COMPOSE_PROD) --env-file $(ENV_PROD)
```

> Para producción, cambiar el proyecto **después** de que exista un volumen real implica migrar el volumen:
> hacerlo antes del primer despliegue.

Relacionado (TECH DEBT, LOW): en `docker-compose.test.yaml` el servicio `seed` repite lo que `migrate` ya hace
(`migrate deploy && db seed`), usa el target `build` "por compatibilidad" y duplica el ancla `x-database-url`;
`web` usa `depends_on: [backend]` (espera "started", no "healthy"). Simplificar: borrar `seed` y usar la forma
larga de `depends_on`.

**Prioridad.** Antes de usar el entorno de test en una máquina con dev; antes del primer despliegue para prod.

**Fundamento.** Docker docs "Specify a project name"; *Fault Isolation*.

---

### [AUD-11] Sin rotación de logs de Docker

- **Categoría:** RELIABILITY
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** todos los `docker-compose*.yaml` (ningún `logging:`), `backlog-devops.md:21` (P1 abierto)
- **Estado:** verificado en ejecución: `docker inspect` de backend, postgres y web muestra `json-file map[]` (sin `max-size`); la configuración del daemon de la EC2 no es visible

**Concepto.** El driver de logs por defecto (`json-file`) guarda todo lo que el contenedor escribe en stdout en
un archivo **sin límite**. En una EC2 con disco chico, meses de logs llenan el disco; con el disco lleno
PostgreSQL deja de escribir y la aplicación cae.

**Recomendación.** Dos caminos válidos; recomiendo el primero por simple:

1. **En el host (EC2):** `/etc/docker/daemon.json` con `{"log-driver": "local"}` (rota y comprime por defecto)
   o `json-file` con `max-size`/`max-file`. Aplica a todos los contenedores sin tocar los compose. Debe quedar
   en el runbook de aprovisionamiento.
2. **En los compose:** un ancla `x-logging` aplicada a cada servicio. Más explícito y versionado, pero hay que
   repetirla en cada archivo (los anclas YAML no cruzan archivos).

```yaml
x-logging: &logging
  driver: local
  options: { max-size: '10m', max-file: '5' }
services:
  backend:
    logging: *logging
```

**Prioridad.** Antes del primer despliegue.

**Fundamento.** Docker docs "Configure logging drivers"; Twelve-Factor XI (logs como flujo de eventos).

---

### [AUD-12] No hay proceso de despliegue: build en el servidor, sin versiones, sin rollback, migración sin backup previo

- **Categoría:** RELIABILITY (secundaria: MISSING)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `Makefile:334-344`, `infrastructure/docker/docker-compose.prod.yaml`, `infrastructure/docker/docker-compose.yaml:65-79`, `backlog-devops.md` §3
- **Estado:** verificado

**Concepto — artefactos inmutables.** En un despliegue profesional, la CI construye **una** imagen, la etiqueta
con algo único (el SHA del commit), la publica en un registro, y producción **descarga** esa imagen exacta. Así:
lo que se probó es lo que corre; volver atrás es cambiar una etiqueta; el servidor no necesita el código fuente
ni herramientas de build.

**Descripción.** `make prod-up/prod-build` construyen las imágenes **en la EC2**, desde el checkout del repo:
- una `t4g.small` (2 GB) compilando Nest y Vite con los servicios corriendo puede quedarse sin memoria;
- no hay registro ni etiquetas ⇒ **no hay rollback** (la imagen anterior se pisa);
- la CI (si corriera) construye `linux/amd64`; producción es **arm64**: la arquitectura real no se valida en
  ningún proceso automático (hoy **sí construye**: lo comprobé con `docker buildx --platform linux/arm64`
  sobre emulación; nada garantiza que siga así);
- `migrate` aplica migraciones automáticamente en cada `up`, **sin backup previo**; si una migración falla a
  la mitad, no hay punto de retorno (Postgres hace transaccional cada migración, pero una migración "correcta"
  que borra una columna no se deshace);
- el `nginx.prod.conf` se monta desde el repo en lugar de ir dentro de la imagen.

**Recomendación (diseño en un ADR nuevo — ojo: el backlog lo llama "ADR-011", número ya usado; el próximo libre
es **ADR-017**).** Diseño mínimo profesional, sin herramientas enterprise:

1. Workflow `release` (en `main` o con tag): `docker buildx build --platform linux/arm64` → GHCR, tags `sha-<commit>`.
2. Compose de prod con `image: ghcr.io/<org>/torneria-backend:${APP_VERSION}` (sin `build:`), `nginx.prod.conf`
   dentro de la imagen `web`.
3. Script de despliegue idempotente en la EC2 (o vía SSM): `pull` → **backup** → `up -d` → esperar healthy →
   si falla, `APP_VERSION=<anterior>` y `up -d`.
4. Migraciones: solo *expand/contract* (agregar primero, borrar en una release posterior) para que el rollback
   de la app no choque con el esquema.

**Prioridad.** Antes del primer despliegue "real". Para una demo interna, el modelo actual sirve si se agrega
el backup previo a mano.

**Fundamento.** Twelve-Factor V (build, release, run); *Immutable Infrastructure*; *Reproducible Builds*.

---

### [AUD-13] `STORAGE_DRIVER=local` está documentado y es el default, pero no existe; `S3_ENDPOINT` no se usa

- **Categoría:** BUG (secundaria: INCONSISTENCIA)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `backend/src/config/storage.config.ts:4`, `backend/src/subsystems/files/infrastructure/files.module.ts:24-35`, `backend/src/config/env.validation.ts:139-157`, `infrastructure/docker/README.md:144-147`, `docs/SETUP.md:96`
- **Estado:** verificado

**Concepto — fail fast.** Si la configuración es inválida, el proceso tiene que negarse a arrancar con un
mensaje claro, no arrancar "sano" y fallar en el primer pedido de un usuario.

**Descripción.** La validación permite `STORAGE_DRIVER` ausente o `local`, y en ese caso **no exige** bucket ni
región. Pero el módulo siempre construye `S3FileStorage` (no hay adaptador local) con `region: ''` y
`bucket: ''`. Resultado: con el default documentado, el backend arranca healthy y falla al primer uso de
archivos. Además `S3_ENDPOINT` se documenta como "donde se conecta el backend", pero el código solo usa
`S3_PUBLIC_ENDPOINT` (para firmar URLs); `s3Endpoint` se lee y no se usa.

**Recomendación.** Elegir una:
- (recomendada) **Eliminar la opción `local`**: `STORAGE_DRIVER` obligatorio con único valor `s3` (o
  directamente quitar la variable) y exigir siempre bucket y región. Menos superficie, sin código muerto (YAGNI).
- Implementar un adaptador local real (filesystem + volumen), si el equipo lo necesita para desarrollo sin
  SeaweedFS.

Sobre `S3_ENDPOINT`: mantenerla solo si la próxima HU (confirmar subidas: el backend hará `HeadObject` contra
el storage) la va a usar — ahí sí hace falta un endpoint interno (`seaweed:8333`) distinto del público. Si no,
quitarla de la documentación hasta que se use.

**Prioridad.** Media; es un cambio de backend → va en su propia HU (no lo mezcles con una HU de frontend).

---

### [AUD-14] Imágenes sin versión fija y sin actualización automatizada de dependencias

- **Categoría:** SECURITY (supply chain; secundaria: BEST PRACTICE)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `backend/Dockerfile:7,54`, `frontend/Dockerfile:1,15`, `tooling/openapi/Dockerfile:1`, `infrastructure/docker/postgres/Dockerfile:3-11`, `docker-compose.dev.yaml:88,121,140` (contraste: `:154,191` con digest)
- **Estado:** verificado

**Concepto — tags mutables, digests y reproducibilidad.** `nginx:alpine` o `adminer:latest` apuntan a "lo que sea
la última versión hoy". Mañana el mismo Dockerfile produce otra imagen. Un **digest** (`@sha256:...`) es
inmutable. El punto medio razonable: versión menor fija (`node:22.12-alpine3.21`) + un bot que proponga las
actualizaciones (Dependabot/Renovate), así la actualización es **deliberada y revisada** en vez de accidental.

**Descripción.** Inconsistente dentro del mismo repo: SeaweedFS y aws-cli están fijados con digest (bien),
pero `node:22-alpine`, `nginx:alpine`, `postgres:16-alpine`, `swaggerapi/swagger-ui` (sin tag ⇒ `latest`) y
`adminer:latest` flotan. No hay `.github/dependabot.yml` (backlog P2, abierto). No se ejecuta `npm audit` ni
escaneo de imágenes en ningún lado.

**Escenario de fallo.** `postgres:16-alpine` pasa de Alpine 3.20 a 3.21 entre dos builds y cambia el
comportamiento de collation/ICU; o `nginx:alpine` salta de versión mayor y una directiva cambia. El build
"idéntico" de hoy no es el de la semana pasada, y nadie lo eligió.

**Recomendación.**
1. Fijar versión menor + distro en todas las imágenes (digest para las de producción, cuando haya CD).
2. Dependabot para `npm` (×3), `docker` y `github-actions`, agrupando por ecosistema para no inundar de PRs.
3. `npm audit --omit=dev --audit-level=high` en CI (empezar como informativo y endurecer después).

```yaml
# .github/dependabot.yml
version: 2
updates:
  - { package-ecosystem: npm, directory: /backend, schedule: { interval: weekly }, groups: { all: { patterns: ['*'] } } }
  - { package-ecosystem: npm, directory: /frontend, schedule: { interval: weekly }, groups: { all: { patterns: ['*'] } } }
  - { package-ecosystem: npm, directory: /tooling/openapi, schedule: { interval: monthly } }
  - { package-ecosystem: docker, directories: ['/backend', '/frontend', '/infrastructure/docker/postgres', '/tooling/openapi'], schedule: { interval: weekly } }
  - { package-ecosystem: github-actions, directory: /, schedule: { interval: monthly } }
```

> Nota: Dependabot abre PRs contra la rama por defecto del repo (`main` según `origin/HEAD`). Con `main`
> congelada (AUD-03), configurá `target-branch: develop` o resolvé primero qué rama es la estable.

**Prioridad.** Fase Professional (antes del primer despliegue para las imágenes de producción).

**Fundamento.** Docker docs "Image tags and digests"; SLSA / supply chain; *Reproducible Builds*.

---

### [AUD-15] Nginx de producción sin endurecer

- **Categoría:** MISSING (secundaria: SECURITY)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/nginx/nginx.conf`, `infrastructure/docker/nginx/nginx.prod.conf`, `backlog-devops.md:99`
- **Estado:** verificado por ejecución (imagen `web` de producción con la config del compose, sondeada con `curl`)

**Evidencia de la prueba:**

| Pedido | Respuesta observada | Esperable |
| --- | --- | --- |
| `GET /` | `200`, `Server: nginx/1.31.10`, sin `Cache-Control` ni headers de seguridad | Sin versión; `no-cache`; `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` |
| `GET /assets/index-*.js` con `Accept-Encoding: gzip` | `200`, **741 817 bytes sin comprimir**, sin `Cache-Control` | Comprimido (~¼ del tamaño); `Cache-Control: public, max-age=31536000, immutable` |
| `GET /cotizaciones/123` | `200` (fallback a `index.html`, correcto) | Igual |
| `GET /mockServiceWorker.js` | `200` (se publica en prod) | Inocuo, pero no hace falta |
| `GET /api/health/db` sin backend | `502`, y Nginx arranca igual (bien: `resolve` tolera que el backend no exista todavía) | Igual |

**Concepto.** Helmet agrega headers de seguridad, pero **solo a las respuestas del backend** (`/api/...`). La
página que carga el usuario (`index.html`) y los assets los sirve Nginx, que hoy no agrega ninguno: la SPA no
tiene `X-Frame-Options`/`frame-ancestors` (clickjacking), ni `X-Content-Type-Options`, ni CSP.

**Descripción.** Faltan: `server_tokens off`; `gzip`; caché larga e inmutable para `/assets/*` (nombres con
hash) y `no-cache` para `index.html`; headers de seguridad; `client_max_body_size` explícito (default 1 MB;
hoy los archivos van directo a S3 con URL prefirmada, pero cualquier JSON grande fallaría con 413); timeouts de
proxy; healthcheck del contenedor `web`.

**Ejemplo.**

```nginx
server_tokens off;
gzip on;
gzip_types text/css application/javascript application/json image/svg+xml;

location /assets/ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}
location = /index.html {
  add_header Cache-Control "no-cache";
  add_header X-Content-Type-Options "nosniff" always;
  add_header X-Frame-Options "DENY" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
```

> Trampa clásica para aprender: en Nginx, si un `location` define **algún** `add_header`, **no hereda** los
> del `server`. Por eso los headers se repiten (o se usa un `include`).

CSP: recomendable, pero hacerla en modo `Content-Security-Policy-Report-Only` primero (las presigned URLs del
storage y estilos inline pueden romperse).

**Prioridad.** Antes del primer despliegue (salvo CSP, que puede ir después).

**Fundamento.** OWASP Secure Headers Project; Nginx docs `add_header` (herencia).

---

### [AUD-16] Observabilidad mínima: logs de texto, sin request id, sin métricas ni alertas

- **Categoría:** MISSING
- **Severidad:** MEDIUM (para producción; INFO para dev)
- **Confianza:** alta
- **Archivos:** `backend/src/main.ts` (logger por defecto), `docs/decisiones/009-deploy-infrastructure.md` (CloudWatch, Sentry), `backlog-devops.md:101,122`
- **Estado:** verificado

**Concepto — los tres pilares, a escala chica.** Logs (qué pasó), métricas (cuánto/cuán seguido) y trazas (por
dónde pasó un pedido). Para una app de una instancia no hacen falta Prometheus ni Grafana: alcanza con **logs
estructurados (JSON) con un id por pedido**, un **monitor externo** de disponibilidad y **alertas** para lo que
no puede fallar en silencio (backup, disco, certificado).

**Descripción.** El backend usa el logger por defecto de Nest (texto), sin log de cada request, sin
correlation id; no hay seguimiento de errores (ADR-009 propone Sentry), ni métricas de host, ni alertas. El
único health es `/health/db`.

**Recomendación (en orden de valor):**
1. Rotación de logs (AUD-11).
2. `nestjs-pino` (o el logger de Nest en modo JSON) con `requestId`, redactando `authorization`, `cookie` y
   `password`.
3. Monitor externo gratuito de `https://<dominio>/api/health/db` cada 5 min con aviso por mail.
4. Alertas de: backup que no llegó (AUD-01), disco > 80 %, certificado por vencer.
5. Sentry (o similar) cuando haya usuarios reales. CloudWatch Agent: opcional, más adelante.

**Prioridad.** 1 y 3 antes del primer despliegue; el resto, Professional.

---

### [AUD-17] No hay forma documentada de crear el primer administrador en producción

- **Categoría:** MISSING
- **Severidad:** MEDIUM
- **Confianza:** media
- **Archivos:** `backend/prisma/seed/minimal.sql` (solo estados), `backend/prisma/populate.ts:209-210` (bloqueado en producción), `backend/src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts`
- **Estado:** probable (no encontré código ni documentación; puede existir un plan fuera del repo)

**Descripción.** El seed mínimo (el único que corre en producción) carga estados; los usuarios de prueba solo
existen vía `populate`, que se niega a correr con `NODE_ENV=production` (bien). Entonces, en una base de
producción nueva **no hay ningún usuario** y crear usuarios requiere estar logueado como AS. Es un problema
de *bootstrap* clásico.

**Recomendación.** Un comando de un solo uso, idempotente, incluido en la imagen de producción:
`docker compose ... run --rm backend node dist/src/cli/create-admin.js` que lea usuario/contraseña de
variables (o los pida), se niegue a correr si ya existe un AS activo y registre el evento. Documentarlo en el
runbook de primer despliegue. Es trabajo de backend: requiere una HU/ticket.

**Prioridad.** Antes del primer despliegue.

---

### [AUD-18] La CI y la verificación local no ejecutan lo mismo

- **Categoría:** MISSING (secundaria: INCONSISTENCIA)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `.github/workflows/ci.yaml`, `scripts/verificar.mjs:35-54,246-263`, `.claude/hooks/fronteras.mjs`
- **Estado:** verificado

**Concepto — paridad local/CI.** Lo ideal es que la CI corra **lo mismo** que el dev corre localmente (idealmente
el mismo script), para que "verde local" signifique "verde en CI" y viceversa.

**Descripción.**

| Verificación | `verificar.mjs` (local) | CI |
| --- | :-: | :-: |
| `tsc` del código (backend) | ✅ | ✅ (vía `build`) |
| `tsc` de los tests (`test/tsconfig.json`) | ✅ | ❌ |
| lint + format (backend) | ✅ | ✅ |
| unitarios | ✅ | ✅ |
| integración | ✅ (`test:int:all`) | ⚠️ solo PR a `main` (`test:int`) |
| fronteras de arquitectura (`fronteras.mjs --todo`) | ✅ | ❌ |
| lint + build (frontend) | ✅ | ✅ |
| **E2E frontend (Playwright + MSW)** | ✅ | ❌ (ADR-010 lo deja como "evolución futura") |
| formato del frontend | ❌ | ❌ (no hay Prettier en el front; backlog P2) |
| `docker compose config` | ❌ | ❌ (backlog P3) |
| build de imágenes | ❌ | ⚠️ solo PR a `main` |

Hoy la verificación local es **más estricta** que la CI. Eso funciona mientras todos usen el harness; falla en
cuanto alguien pushea sin él.

**Recomendación.**
1. Job `frontend-e2e`: `npx playwright install --with-deps chromium` + `npx playwright test` (los E2E no
   necesitan backend: corren contra MSW). Subir el reporte como artifact si falla.
2. Agregar al job `backend`: `npx tsc --noEmit -p test/tsconfig.json` y `node .claude/hooks/fronteras.mjs --todo`
   (si el script no depende de estado local; verificarlo).
3. `docker compose ... config --quiet` para los tres entornos con un `.env` ficticio (detecta YAML roto,
   variables sin definir, redes inexistentes).
4. A mediano plazo: que la CI llame a los mismos comandos que `verificar.mjs` (por ejemplo, extrayendo la
   lista de pasos a un módulo compartido) para que no diverjan.

**Prioridad.** Professional. El punto 1 tiene el mejor valor.

---

### [AUD-19] Deriva entre la documentación de infraestructura y la realidad

- **Categoría:** INCONSISTENCIA
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** ver tabla
- **Estado:** verificado

**Concepto — la documentación también es código.** Una guía desactualizada es peor que ninguna: el lector
confía en ella. La regla del proyecto (`.claude/rules/docs.md`) ya separa normativa (se propone el cambio) de
descriptiva (se actualiza en la misma tarea). Esta tabla es la deuda acumulada.

| # | Dónde | Qué dice | Realidad | Tipo |
| --- | --- | --- | --- | --- |
| 1 | `infrastructure/docker/README.md:35,95,371-377,473,525-532,641` | Existe `nginx/frontend.conf`, se copia en la imagen, el contexto del front es la raíz del repo, troubleshooting de `COPY frontend/package*.json` | No existe; el contexto es `../../frontend`; la config se monta desde `nginx.prod.conf` | descriptiva |
| 2 | `infrastructure/docker/README.md:86-89,418` | Servicio `frontend` "torneria-frontend", alcanzable en `frontend:80` | En prod no hay servicio `frontend`: lo sirve `web`; en dev es `torneria-frontend-dev:5173` | descriptiva |
| 3 | `infrastructure/docker/README.md:348,364,424,641` | Producción "sin puertos expuestos; el reverse proxy está planeado" | `web` publica `80:80` en prod y ya es el reverse proxy | descriptiva |
| 4 | `infrastructure/docker/README.md:270` | `migrate` corre `deploy && generate` | Corre `deploy && db seed && generate` | descriptiva |
| 5 | `infrastructure/docker/README.md:172` | Contrato montado en `/docs/openapi` | `/docs/api-contract/openapi` | descriptiva |
| 6 | `infrastructure/docker/README.md:202-205` vs `:599` y `docs/SETUP.md:224,482` | "Try it out" por defecto va a `http://localhost/api` / el `servers` "debe ser `localhost:3000` sin `/api`" | Las dos versiones se contradicen entre sí | descriptiva |
| 7 | `infrastructure/docker/README.md:571` | "To backup data: `docker volume inspect`" | Eso no hace un backup | descriptiva |
| 8 | `infrastructure/docker/README.md:559` | "Port in use → `docker compose down` (all projects)" | Consejo peligroso y ambiguo | descriptiva |
| 9 | `infrastructure/docker/README.md:462-466` | Comandos manuales sin `--env-file` | Sin `--env-file` las `POSTGRES_*` quedan vacías (lo dice el mismo README en `:123`) | descriptiva |
| 10 | `infrastructure/docker/README.md:643` | "MinIO, scripts de backup... pendientes" | SeaweedFS y backup (dev) existen | descriptiva |
| 11 | `docs/SETUP.md:169`, `backend/README.md:37` | Link a `docs/uso-ORM-DB/Migrations.md` | No existe; está en `docs/database/Prisma/Migrations.md` | descriptiva |
| 12 | `docs/SETUP.md:32-35` | Inicio rápido: `dev-build` + `migrate-dev` + `seed` + `populate` | `migrate` ya aplica migraciones y seed; `migrate-dev` es `prisma migrate dev` (interactivo, puede proponer un reset si detecta drift) | descriptiva |
| 13 | `docs/SETUP.md:13,379-383` | Node "20 o superior"; `npm install` | CI y Docker usan 22; Vite 8 exige ≥ 20.19/22.12; usar `npm ci` (no modifica el lockfile) | descriptiva |
| 14 | `backend/README.md:33` | `npm run test:api` | No existe en `package.json` | descriptiva |
| 15 | `docs/decisiones/010-*.md:69,97`, `docs/seguimiento/pendientes-actuales.md:54` | `make test-int`, `make test-api` | Se llaman `backend-test-int`; `test-api` no existe | **normativa** (ADR) |
| 16 | `.github/PULL_REQUEST_TEMPLATE.md:13`, ADR-010, `CONTRIBUTING.MD:70` | Contrato en `docs/openapi/` / `openapi/` | `docs/api-contract/openapi/`; y según `CLAUDE.md` la fuente de verdad es el contrato Markdown | mixta |
| 17 | `docs/decisiones/009-*.md` | Respaldo semanal; HTTPS; CloudWatch; Sentry; servicio Python | Diario según RNF14; nada de lo demás existe aún | **normativa** (ya registrada parcialmente) |
| 18 | `.claude/CLAUDE.md:3-5` | "servicio auxiliar de PDF en Python", "S3" | No hay ningún archivo Python en el repo; S3 solo en el diseño | descriptiva del harness |
| 19 | `test/shared/harness/global-setup.ts:12-13` | "Los secretos JWT no los usa nadie todavía (no hay módulo de auth)" | El módulo `identity` existe | comentario |
| 20 | `Makefile:235-236,267,329` | `migrate-deploy` "(deploy/prod)"; `test-clean` "removes orphaned images" | Corre contra **dev**; no borra imágenes | comentario |

**Recomendación.** Una tarea de documentación dedicada para la descriptiva (1–14, 18–20). Para la normativa
(15–17), registrar en `docs/seguimiento/inconsistencias-documentales.md` y proponer el cambio al equipo, como
indica `.claude/rules/docs.md`. Para evitar recaídas: un check de links rotos en CI (por ejemplo `lychee` o
`markdown-link-check` en modo offline sobre rutas relativas).

**Prioridad.** Los ítems 1–3, 11 y 12 son quick wins (confunden a alguien nuevo).

---

### [AUD-20] Problemas de correctitud en el Makefile

- **Categoría:** BUG
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `Makefile`
- **Estado:** verificado por lectura

| Línea | Problema | Arreglo sugerido |
| --- | --- | --- |
| `:71` | `backend-test-module` está en `.PHONY` pero no existe | Quitarlo o implementarlo |
| `:235-236` | `migrate-deploy` dice "deploy/prod" y usa `DC_DEV` | Renombrar a lo que hace o crear `prod-migrate` con `DC_PROD` |
| `:241-242` | `migrate-create` no valida `name`; `make migrate-create` sin nombre corre `--name ` vacío | `$(if $(name),,$(error Falta name=<nombre>))` |
| `:62` | `-include $(ENV_DEV)` interpreta el `.env` **como sintaxis de Make**: un valor con `$`, `#` o espacios se corrompe, y cualquier clave pasa a ser variable de Make (podría pisar una del Makefile) | Para `shell-db`, leer las variables dentro del contenedor: `exec postgres sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'` y eliminar el `include` |
| `:253-258` | `db-reset` destruye datos sin confirmación y además corre `populate` (la descripción no lo menciona) | Pedir `CONFIRM=1` o un prompt; documentar `populate` |
| `:334-344` | Los `prod-*` no comprueban que exista `.env.prod` | Target de precondición `check-env-prod` |
| `:32` | `ENV_TEST` alineado con tabs y el resto con espacios | Cosmético |
| `:41` + `docker-compose.test.yaml:10,39` | Los `test-*` exigen `.env.test` (también como `env_file` fijo dentro del compose), pero `dev-env` no lo crea y nada lo documenta en SETUP: en un clon nuevo `make test-up` falla (verificado con `config`) | Un `test-env` análogo a `dev-env`, o que `dev-env` cree también `.env.test` |

**Concepto que conviene aprender acá:** idempotencia y precondiciones. Un target bien hecho se puede correr dos
veces sin daño y falla temprano con un mensaje claro si le falta algo.

**Prioridad.** Quick wins agrupables en un solo PR.

---

### [AUD-21] Versión de Node inconsistente y no declarada

- **Categoría:** INCONSISTENCIA
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `.github/workflows/ci.yaml` (22), Dockerfiles (`node:22-alpine`), host del dev (24.14, según el hook de inicio), `docs/SETUP.md:379` ("20 o superior"), `backend/package.json:65` y `frontend/package.json:33` (`@types/node` ^24)
- **Estado:** verificado

**Descripción.** Los E2E del frontend corren en el **host** (Node 24), la CI y Docker en Node 22, la
documentación pide ≥ 20, y los tipos son de Node 24 (permiten usar APIs que en runtime 22 no existen). No hay
`.nvmrc`/`.node-version` ni `engines`.

**Recomendación.** Una sola fuente de verdad: `.nvmrc` con `22` (o migrar todo a 24, que es la LTS activa;
Node 22 sale de mantenimiento en abril 2027), `engines.node` en los `package.json`, `setup-node` con
`node-version-file: .nvmrc`, y `@types/node` alineado con la versión de runtime.

**Prioridad.** Baja, pero conviene planificar el salto a Node 24 antes de abril 2027.

---

### [AUD-22] GitHub Actions fijadas por tag mayor

- **Categoría:** BEST PRACTICE
- **Severidad:** LOW
- **Confianza:** alta (práctica) · pendiente (existencia de `@v7`)
- **Archivos:** `.github/workflows/ci.yaml:24-25,40-41,57-58,81-82,99`
- **Estado:** verificado (pinning) · pendiente (no consulté si `actions/checkout@v7` y `setup-node@v7` existen; si el workflow corre en verde, existen)

**Concepto.** Un tag (`@v7`) puede moverse a otro commit; un SHA no. Para actions **oficiales de GitHub** el
riesgo es bajo; para actions de terceros es importante (hubo incidentes reales de tags reapuntados a código
malicioso). Con Dependabot, fijar por SHA no cuesta mantenimiento.

**Recomendación.** Fijar por SHA con comentario de versión (`actions/checkout@<sha> # v7.x.y`) cuando se
active Dependabot (AUD-14). Mientras solo haya actions oficiales, es opcional.

---

### [AUD-23] Detalles de los Dockerfiles

- **Categoría:** BEST PRACTICE
- **Severidad:** LOW
- **Confianza:** alta (salvo donde se indica)
- **Archivos:** `backend/Dockerfile`, `frontend/Dockerfile`, `backend/prisma.config.ts:1`
- **Estado:** verificado

| Punto | Detalle | Recomendación |
| --- | --- | --- |
| Dependencia implícita | `prisma.config.ts` importa `dotenv/config`; `dotenv` no está en `package.json` (llega transitivo). La imagen de producción lo necesita para `migrate` | Declararlo (backlog P2, abierto) |
| Ruido | `RUN echo "DATABASE_URL=$DATABASE_URL"` (`:26`) no aporta | Borrar |
| `docker-cli` en `base` | Se instala también en `build` (no en `production`, bien) | Instalarlo solo en `development` |
| `prisma generate` en `production` (`:67`) | El cliente ya está compilado en `dist/`. **Verificado:** en la imagen, con `src/` renombrado, `dist/src/generated/prisma/client.js` carga igual | Quitar el paso (y el `COPY` de lo que solo él necesita); confirmar con un arranque completo contra una base |
| Tamaño | Imagen final **838 MB** (`node_modules` de producción 422 MB: CLI de Prisma con sus engines, AWS SDK, etc.) | Aceptable hoy; si molesta, separar una imagen `migrate` (con el CLI de Prisma) de la imagen `backend` (sin él) |
| `npm ci` de producción | Ejecuta scripts de instalación (`bcrypt` compila nativo) como root | Aceptable; documentar por qué no se usa `--ignore-scripts` |
| Frontend `production` | `nginx:alpine` sin config propia dentro de la imagen; master como root. **Verificado:** corrida sola (sin el montaje del compose) una ruta de la SPA como `/cotizaciones/123` da **404** | Copiar `nginx.prod.conf` a la imagen (ver AUD-12); `nginxinc/nginx-unprivileged` es opcional |
| `mockServiceWorker.js` | Se publica en `dist/` de producción aunque los mocks nunca se activan (bien protegidos por `import.meta.env.DEV`) | Inocuo; opcional excluirlo del build |
| Multi-arch | Producción es arm64; nada lo prueba | Ver AUD-12 |

---

### [AUD-24] Higiene del repositorio: archivos ignorados pero versionados, artefactos de herramientas personales

- **Categoría:** BEST PRACTICE
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `.gitignore:129-139`, `.claude/audit/*` (13 archivos), `.engram/`, raíz `build/`
- **Estado:** verificado (`git ls-files -ci --exclude-standard`)

**Concepto.** `.gitignore` solo afecta archivos **no versionados**. Si un archivo ya está en el índice, git lo
sigue versionando aunque una regla lo ignore. Eso confunde: el `.gitignore` "dice" una cosa y el repo hace otra.

**Descripción.**
- `.claude/audit/` está ignorado pero sus 13 archivos están versionados: decidir si se versionan (quitar la
  regla) o no (`git rm --cached -r .claude/audit`).
- `.engram/` (memoria exportada de una herramienta de IA de un dev) está versionado; contiene rutas locales de
  Windows de un integrante. No encontré secretos, pero es un artefacto personal en el repo compartido.
- Entradas personales en el `.gitignore` compartido (`/tema-login`, `/odd/`, `.atl`): para eso existe
  `.git/info/exclude` (local, no se versiona).
- `build/` en la raíz contiene salidas viejas de `openapi-build` (`index.html`); está ignorado, sin problema.

**Prioridad.** Baja; un PR de limpieza.

---

### [AUD-25] Sin `.editorconfig`; archivos con BOM UTF-8

- **Categoría:** INCONSISTENCIA
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `backend/.env.example:1`, `backend/src/config/*.ts:1`, `docs/CONTRIBUTING.MD:1` (empiezan con BOM `U+FEFF`); `scripts/verificar.mjs` (tabs y comillas dobles) vs. el resto de `scripts/` (espacios y comillas simples)
- **Estado:** verificado

**Concepto.** El BOM es un carácter invisible al principio del archivo. En un `.env`, si la primera línea fuera
una variable, su nombre quedaría como `﻿NODE_ENV` y no se leería (hoy se salva porque la primera línea es
un comentario). `.gitattributes` ya fija `eol=lf` (bien); falta lo equivalente para el editor.

**Recomendación.** `.editorconfig` en la raíz (`charset = utf-8`, `end_of_line = lf`, `indent_style = space`,
`indent_size = 2`, `insert_final_newline = true`), quitar los BOM, y extender Prettier a `scripts/` y `frontend/`.

---

### [AUD-26] nginx de desarrollo sin soporte de WebSocket (HMR de Vite por `:80`)

- **Categoría:** BEST PRACTICE
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/nginx/nginx.dev.conf:18-25`, `backlog-devops.md:108`
- **Estado:** verificado por lectura

**Concepto.** El *hot module replacement* de Vite usa un WebSocket. Un proxy HTTP/1.0 sin los headers
`Upgrade`/`Connection` lo corta: la página por `http://localhost` no se actualiza sola.

```nginx
location / {
  proxy_pass http://vite_frontend;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  # ...headers actuales
}
```

---

### [AUD-27] La comprobación de dependencias de `verificar.mjs --front` es engañosa; `node_modules` del host divergen

- **Categoría:** INCONSISTENCIA (Developer Experience)
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `scripts/verificar.mjs:233-238`, `docker-compose.dev.yaml:72-73`
- **Estado:** verificado (en esta máquina `frontend/node_modules` existe y tiene **0 entradas** en el host, mientras que dentro del contenedor tiene 179; `backend/node_modules` del host no tiene `@aws-sdk/client-s3` y tiene paquetes extraños como `@nestjs/swagger`)

**Concepto — volumen anónimo sobre un bind mount.** El compose monta `frontend/` en `/app` y luego un volumen
anónimo en `/app/node_modules` para que el contenedor use sus propias dependencias. Efecto colateral: Docker
crea la carpeta `node_modules` **vacía** en el host. `verificar.mjs` solo pregunta si la carpeta existe, así que
sigue de largo y falla con "`eslint` no se reconoce", un mensaje que no explica la causa.

Además, el editor del dev (VS Code en el host) lee el `node_modules` del host, que no es el del contenedor:
errores de tipos falsos o ausentes en el editor.

**Recomendación.** Comprobar un archivo concreto (`node_modules/.bin/eslint` o `node_modules/.package-lock.json`)
y comparar su fecha con `package-lock.json`; mensaje: "Faltan o están desactualizadas las dependencias:
`npm ci` en frontend/". Documentar en `SETUP.md` que el IDE necesita un `npm ci` en el host (o usar Dev
Containers).

---

### [AUD-28] El backlog de ingeniería está desactualizado y reserva un número de ADR ya usado

- **Categoría:** INCONSISTENCIA
- **Severidad:** LOW
- **Confianza:** alta
- **Archivos:** `docs/seguimiento/devops/backlog-devops.md`
- **Estado:** **resuelto el 2026-12-08**: el backlog se revisó ítem por ítem y se actualizó (sección 10 con los
  hallazgos de esta auditoría). Queda como hábito revisarlo periódicamente.

**Descripción (al momento de la auditoría).** "Última actualización: 2026-10-15". Ítems resueltos pero sin marcar: `ValidationPipe`
registrado dos veces (hoy `main.ts` solo llama a `configureApp`), tipado de `import.meta.env` (`vite-env.d.ts`
existe), "hacer commit de este backlog" (está versionado), backups (existen en dev). Ítems que hablan de MinIO
(se usa SeaweedFS). Propone "ADR-011 — Despliegue continuo", pero ADR-011 es *frontend-api-mocks*; el próximo
libre es **ADR-017**.

**Recomendación.** Actualizarlo y usar este informe como fuente: cada `AUD-nn` que se acepte puede convertirse en
un ítem del backlog (o en Jira) con su responsable. Un backlog vivo vale más que una auditoría perfecta.

---

### [AUD-29] Healthcheck único usado como liveness y readiness

- **Categoría:** IMPROVEMENT
- **Severidad:** INFO
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.yaml:16-21`, `backend/src/health/*`
- **Estado:** verificado

**Concepto — liveness vs readiness, y qué hace Docker con "unhealthy".**
- *Liveness*: "¿el proceso está vivo?" (si no, reiniciarlo). *Readiness*: "¿puede atender pedidos?" (si no,
  no mandarle tráfico).
- **Docker Compose no reinicia contenedores `unhealthy`** (Swarm y Kubernetes sí). El healthcheck en Compose
  sirve para `depends_on: condition: service_healthy` y para mirar el estado; no autocura.

**Descripción.** `/health/db` mezcla ambas cosas (si la DB cae, el backend figura `unhealthy` aunque el proceso
esté bien). A esta escala **es una decisión razonable**: simple y suficiente. Lo dejo como observación para que
sepas por qué en Kubernetes se separan y por qué acá no hace falta todavía. Si algún día se necesita
autorreinicio, la opción simple es `restart: unless-stopped` + que el proceso termine ante errores fatales
(Nest ya sale con código 1 si falla el bootstrap).

---

### [AUD-30] Integración contra `postgres:16` (Debian) y producción en `postgres:16-alpine`

- **Categoría:** RELIABILITY
- **Severidad:** MEDIUM (subida desde LOW tras la prueba)
- **Confianza:** alta
- **Archivos:** `backend/test/shared/harness/global-setup.ts:23`, `infrastructure/docker/postgres/Dockerfile:5`
- **Estado:** verificado en ejecución

**Concepto — paridad dev/prod (Twelve-Factor X) y collation.** La *collation* es la regla con la que la base
compara y ordena texto. Postgres la delega en la biblioteca C del sistema: Alpine usa `musl`, que ordena por
bytes, y Debian usa `glibc`, que ordena "como un diccionario". Las dos bases dicen `en_US.utf8`, pero no ordenan
igual.

**Evidencia (misma consulta, mismos datos):**

```text
SELECT string_agg(x, ' ' ORDER BY x) FROM (VALUES ('a'),('B'),('á'),('Z'),('ñ'),('n'),('_x'),('Ángel'),('o')) t(x);

postgres:16-alpine (dev y prod):    B Z _x a n o Ángel á ñ
postgres:16 Debian (tests de integración): a á Ángel B n ñ o _x Z
```

**Por qué importa.** Un listado ordenado por nombre (fábricas, proveedores, materiales) puede pasar un test de
integración en Debian y salir en otro orden en producción: mayúsculas antes que minúsculas, y los nombres con
acento al final. Los tests protegen un comportamiento que producción no tiene.

**Recomendación.**
1. **Obligatorio:** que los tests usen la misma imagen que producción (`postgres:16-alpine`, mejor con la misma
   versión menor y leída de un único lugar).
2. **De diseño (decisión del equipo):** si se quiere orden "humano" en producción, no depender de la libc:
   usar una collation ICU explícita (`CREATE COLLATION es_ar (provider = icu, locale = 'es-AR')` y
   `ORDER BY name COLLATE es_ar`) o crear la base con `--locale-provider=icu`. Hoy el orden en prod es por bytes.

---

### [AUD-31] Contraseñas de demo en el código, incluidas en la imagen de producción

- **Categoría:** TECHNICAL DEBT
- **Severidad:** INFO
- **Confianza:** alta
- **Archivos:** `backend/src/subsystems/identity/infrastructure/bootstrap/dev-users.seed.ts:34-88`, `frontend/src/features/catalogs/users/api/users.db.ts:16,70`, `backend/prisma/populate.ts:209-210`
- **Estado:** verificado

**Descripción.** Son públicas y están documentadas como tales (`SETUP.md`), y `populate` se niega a correr en
producción: decisión válida. Como `dev-users.seed.ts` está en `src/`, igual se compila dentro de la imagen de
producción. Riesgo bajo (no se ejecuta). Si se quiere el cinturón y los tiradores: mover los datos de demo a
`prisma/` (fuera de `src/`) para que no viajen a producción.

---

### [AUD-32] Existe un `.env.prod` en una copia de trabajo de desarrollo

- **Categoría:** TECHNICAL DEBT (gestión de secretos)
- **Severidad:** INFO
- **Confianza:** baja
- **Archivos:** `infrastructure/docker/.env.prod` (local, ignorado por git, fechado 2026-08-22)
- **Estado:** parcialmente verificado. No leí valores. Al validar el compose de producción, Compose resolvió su `env_file` y mostró los **nombres** de las variables: son 7 y faltan las agregadas desde agosto (ver AUD-40). Parece un borrador viejo; igual confirmá si los secretos son reales

**Descripción.** Está correctamente ignorado. No sé si contiene secretos reales o un borrador. Si son reales:
los secretos de producción no deberían vivir en notebooks de desarrollo (ADR-009 dice "vive solo en la
instancia EC2"). **Acción:** confirmalo vos; si eran reales, rotarlos al desplegar.

---

### [AUD-33] Identidades de git duplicadas y ramas remotas viejas

- **Categoría:** TECHNICAL DEBT
- **Severidad:** INFO
- **Confianza:** alta
- **Estado:** verificado (`git log --format=%an`, `git branch -a`)

**Descripción.** La misma persona aparece con varios nombres (p. ej. "Facundo Fiorani"/"FacuFiorani",
"magali"/"MAGALI"), lo que distorsiona `git shortlog` y `blame`. Hay ramas remotas antiguas (backlog I-04).
**Recomendación:** un `.mailmap` en la raíz y activar "Automatically delete head branches" en GitHub.
Las 5 ramas remotas que quedan (`feat/proyectBackend`, `feature/DTC-53-client-catalog-frontend`,
`feature/basic-config-frontend`, `feature/frontend-foundations`, `feature/openapi-tooling`) **ya están
mergeadas en `develop`** (`git branch -r --merged origin/develop`): se pueden borrar sin perder nada.

---

> **Hallazgos AUD-34 a AUD-40:** surgieron en la tercera pasada (con el entorno levantado), en la auditoría
> de documentación y en la revisión del manejo de variables de entorno que pediste después. Se numeran a
> continuación para no renumerar los anteriores.

### [AUD-34] La restauración de un backup pierde el índice único de nombre de fábrica

- **Categoría:** BUG
- **Severidad:** HIGH
- **Confianza:** alta
- **Archivos:** `backend/prisma/migrations/20261207162058_factories_unaccent_indexes/migration.sql:9-17`
- **Estado:** verificado en ejecución (simulacro de restauración en dev)

**Concepto — `search_path` y funciones usadas en índices.** Postgres busca los objetos sin esquema
(`unaccent(...)`) en la lista `search_path`. `pg_dump` genera un archivo que, por seguridad, restaura con
`search_path` **vacío**. Toda función que se use dentro de un índice (o de un CHECK, o de una columna generada)
tiene que nombrar sus dependencias con el esquema (`public.unaccent`) o fijar su propio `search_path`. Si no,
funciona en el día a día y **falla justo al restaurar**.

**Descripción.** La función `immutable_unaccent(text)` llama a `unaccent('unaccent', $1)` sin esquema, y el
índice único parcial `factory_customer_name_active_key` (nombre de fábrica activa, sin mayúsculas ni acentos)
la usa. Al restaurar el dump:

```text
pg_restore: error: could not execute query: ERROR:  function unaccent(unknown, text) does not exist
Command was: CREATE UNIQUE INDEX factory_customer_name_active_key ON public.factory_customer
  USING btree (lower(public.immutable_unaccent((name)::text))) WHERE (is_active = true);
pg_restore: warning: errors ignored on restore: 1
```

La base restaurada tiene 31 tablas (igual que la original) y **75 índices en vez de 76**.

**Por qué importa.** Es el peor tipo de falla: **silenciosa**. `pg_restore` termina con un *warning*, la
aplicación arranca, y la base restaurada ya no impide dos fábricas activas con el mismo nombre (regla de
negocio que el índice garantizaba frente a pedidos concurrentes). Nadie lo nota hasta que aparecen duplicados.
Lo mismo pasaría con `pg_upgrade` o una migración de servidor.

**Recomendación.** Una **migración nueva** (las aplicadas no se editan; la generás y aplicás vos):

```sql
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
SET search_path = public, pg_catalog
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

REINDEX INDEX factory_customer_name_active_key;
```

Y para que no vuelva a pasar: agregar el **simulacro de restauración** (restaurar el dump en una base
descartable y comparar tablas e índices) como verificación periódica, idealmente automatizada en CI contra una
base efímera después de `migrate deploy`. Este bug lo hubiera detectado el primer día.

**Prioridad.** Alta y barata: corregirlo antes de que existan backups de producción que dependan de esto.

**Fundamento.** PostgreSQL docs, "CREATE FUNCTION → Writing SECURITY DEFINER Functions Safely" y la nota de
seguridad de `pg_dump` sobre `search_path` (CVE-2018-1058).

---

### [AUD-35] Archivos con CRLF en la copia de trabajo hacen fallar la verificación local

- **Categoría:** INCONSISTENCIA (Developer Experience)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `.gitattributes`, configuración de git del sistema (`C:/Program Files/Git/etc/gitconfig` → `core.autocrlf=true`), 36 archivos de la copia de trabajo
- **Estado:** verificado en ejecución

**Concepto — índice vs copia de trabajo.** Git guarda el contenido en el **índice** y lo escribe en disco al
hacer checkout. `.gitattributes` con `eol=lf` dice "en disco, LF", pero **solo se aplica cuando git escribe el
archivo**. Los archivos que ya estaban en disco antes de agregar la regla (o escritos con `core.autocrlf=true`,
el default de Git for Windows) quedan con CRLF hasta que se vuelvan a escribir. `git status` no lo muestra,
porque compara el contenido normalizado.

**Descripción.** `git ls-files --eol` muestra **36 archivos `i/lf w/crlf`**: LF en el índice, CRLF en disco.
`node scripts/verificar.mjs` falla en `format:check` por 8 de ellos (Prettier exige LF), **aunque el código
commiteado está bien formateado** y la CI (Linux) daría verde. Resultado: la verificación no deja la marca y el
harness bloquea el cierre de turnos con cambios en `backend/`.

**Recomendación.**
1. En cada clon de Windows: `git config core.autocrlf false` (a nivel repositorio) y reescribir la copia de
   trabajo de esos 36 archivos (borrarlos y volver a hacer checkout de cada uno; con el árbol limpio, también
   sirve `git rm --cached -r . && git reset --hard`, que **descarta cambios sin commitear**: hacerlo solo con
   `git status` limpio).
2. Documentarlo en `SETUP.md` (sección Windows) y en el troubleshooting.
3. Opcional: que `verificar.mjs` detecte `w/crlf` y lo explique en vez de mostrar 8 *warnings* de Prettier.

---

### [AUD-36] 50 links rotos en 14 documentos

- **Categoría:** INCONSISTENCIA (documentación)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** ver Anexo F
- **Estado:** verificado (script de verificación de links relativos y anclas sobre los 130 `.md` versionados, excluidos prototipo, OpenAPI y planes del harness)

**Descripción.** Las reorganizaciones de carpetas dejaron referencias viejas: `uso-ORM-DB/` (hoy
`database/Prisma/`), `openapi/` (hoy `api-contract/openapi/`), `glosario.md` (hoy `dominio/08-glosario.md`,
que además tiene **24 links internos rotos** porque se movió sin ajustar sus rutas), `.claude/rules/flujo-hu-backend.md`
(se movió a `.claude/plans/_historico/`), `decisiones/` relativo desde `database/Prisma/`. Detalle y
corrección por archivo en el Anexo F.

**Recomendación.** Arreglarlos en un PR de documentación y sumar un **check de links en CI** (el script del
Anexo F o `lychee --offline`), para que una reorganización futura falle en el PR y no en el lector.

---

### [AUD-37] Gobernanza de ADRs: casi ninguno aprobado, y dos contradicen el código o a otro ADR

- **Categoría:** INCONSISTENCIA (documentación normativa)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `docs/decisiones/*.md`, `docs/arquitectura/overview.md:105-119`, `docs/arquitectura/backend.md:445-475`
- **Estado:** verificado

**Concepto — para qué sirve el estado de un ADR.** Un ADR "Propuesto" es una pregunta abierta; uno "Aceptado"
es una regla que el código tiene que cumplir; uno "Reemplazado" apunta al que lo sustituyó. Si todo queda
"Propuesto" para siempre, nadie sabe qué es obligatorio, y la regla del proyecto ("si una decisión contradice un
ADR, se frena") pierde sentido.

**Descripción.**
- **14 de 16 ADRs** siguen en "Decisión pendiente", "Recomendado" o "Propuesta", incluidos los que describen
  tecnología en uso hace meses (NestJS, PostgreSQL, Prisma, React, MSW, Playwright, hexágono, subsistemas).
  Solo 010 y 015 están aceptados. (Ya registrado como DOC-01, abierto desde octubre.)
- **ADR-005 está superado por la implementación:** dice "JWT sin estado", "tabla de tokens revocados" y "RBAC
  por roles, **no permisos granulares**". El código tiene sesiones de servidor (`user_session`, claim `sid`,
  inactividad), *refresh tokens* rotativos en cookie `HttpOnly`, bloqueo progresivo de login (`login_attempt`) y
  RBAC **por permisos** en tablas (`role`, `permission`, `role_permission`). Esas decisiones están en el
  contrato (D-04, D-45…) pero ningún ADR las recoge.
- **ADR-015 contradice a ADR-014 y al código:** ADR-015 (aceptado) dice que `part` es "una tabla de `quoting`";
  ADR-014 la asigna a `customers`, y el código coincide con ADR-014
  (`customers/.../prisma-part.repository.ts` es el único que la escribe).
- **ADR-014 desactualizado:** la columna "Estado" dice que `identity` está "sin implementar"; tiene login,
  sesiones, usuarios, empleados y cambio de contraseña.
- **ADR-013** dice que el `CLAUDE.md` "todavía describe módulos de controller más service" (ya no) y que las
  fronteras se controlan con ESLint (hoy las controla el hook `fronteras.mjs`).
- Las tablas de ADRs de `overview.md` (dice "Aprobado" a casi todos) y de `backend.md` (llega hasta el 014)
  no coinciden entre sí ni con los ADRs.

**Recomendación.** Una sesión corta del equipo para **cerrar estados** (aceptar lo implementado, marcar 004/007/008
como pendientes reales) y una única tabla de ADRs (en `docs/decisiones/README.md`), enlazada desde `overview.md`
y `backend.md` en vez de copiada. Corregir ADR-015 (`part` es de `customers`) y escribir el ADR que reemplace a
ADR-005. Como es documentación normativa, se propone y lo decide el equipo (Anexo G).

---

### [AUD-38] Decisiones de arquitectura tomadas e implementadas que no tienen ADR

- **Categoría:** MISSING (documentación)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** ver Anexo G
- **Estado:** verificado (búsqueda de cada decisión en `docs/decisiones/`)

**Descripción.** Ocho decisiones con impacto en todo el equipo viven solo en el código, en el contrato, en el
`CLAUDE.md` o en comentarios: modelo de sesión y RBAC por permisos; fuente de verdad del contrato de la API;
harness de IA y `verificar.mjs` como única verificación; flujo de ramas real (`develop` directo, `main`
congelada); SeaweedFS + subida directa con URL firmada + buckets/credenciales separados; estrategia de backups;
Testcontainers dentro del contenedor con `docker.sock`; y control de fronteras por hook en vez de ESLint. Lista
priorizada, con propuesta de título y contenido, en el **Anexo G**.

**Por qué importa.** Un integrante nuevo (o el cliente, o un tribunal de cátedra) no puede reconstruir por qué
el sistema es como es, y las alternativas descartadas se vuelven a discutir.

---

### [AUD-39] Dos documentos se declaran "fuente de verdad" del contrato de la API

- **Categoría:** INCONSISTENCIA (documentación normativa)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `docs/CONTRIBUTING.MD:68-70`, `backend/test/README.md:59`, `.github/PULL_REQUEST_TEMPLATE.md:13`, frente a `.claude/CLAUDE.md` ("El OpenAPI no se consulta") y `.claude/rules/docs.md` ("El OpenAPI no es fuente de verdad: manda el contrato vigente")
- **Estado:** verificado

**Descripción.** `CONTRIBUTING.MD` dice *"El contrato OpenAPI es la fuente de verdad: el backend lo implementa"*
y el README de tests dice que una prueba queda en rojo "donde el backend se desvía del **OpenAPI**". El
`CLAUDE.md` y la regla de documentación dicen lo contrario: manda `API_CONTRACT_SPRINT_<n>.md` y el OpenAPI
no se consulta. La CI, mientras tanto, valida **solo** el OpenAPI.

**Por qué importa.** Un dev humano y la IA trabajan contra contratos distintos. Si el OpenAPI no es la fuente
de verdad, nada garantiza que esté al día, y entonces la CI valida (y Swagger muestra) un documento que puede
estar desactualizado.

**Recomendación.** Decidirlo en un ADR (es el Anexo G, ítem 2). Las dos salidas coherentes:
(a) el Markdown manda y el OpenAPI se **genera** o se declara "referencia derivada", con un check que detecte
endpoints que estén en uno y no en el otro; (b) el OpenAPI manda y el Markdown queda como notas de decisión
(D-xx). Hoy conviven las dos y se contradicen.

---

### [AUD-40] Variables de entorno y secretos: cada contenedor recibe de más, los secretos viajan como variables y nada detecta la deriva

- **Categoría:** SECURITY (secundarias: BEST PRACTICE, RELIABILITY)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.yaml:3-4`, `docker-compose.prod.yaml:6-7`, `docker-compose.dev.yaml:7-8`, `docker-compose.test.yaml:9-10,38-39`, `infrastructure/docker/.env.example`, `Makefile:62`
- **Estado:** verificado (`docker compose ... config` de producción; ver la nota sobre `.env.prod`)

> **Antes de leer la recomendación, intentá responder** (es el ejercicio 15 del Anexo D): ¿qué variables recibe el
> backend de producción que no necesita? Clasificá cada variable de `.env.example` en *configuración*, *secreto*
> o *build*. ¿Cuáles moverías a archivos de secretos, y por qué no todas?

**Concepto — los tres niveles y por qué los secretos son un caso aparte.**
- **Build** (`ARG`, `ENV` del Dockerfile, `VITE_*`): queda dentro de la imagen o del bundle. Nunca secretos.
- **Interpolación del compose** (`${VAR}` con `--env-file`): completa el **archivo** compose en la máquina que
  ejecuta Compose. No llega al contenedor salvo que se pase explícitamente.
- **Entorno del contenedor** (`environment:` y `env_file:`): lo que ve `process.env`. `env_file:` copia **el
  archivo entero**.
- Una variable de entorno se filtra por `docker inspect`, `docker compose config`, `/proc/<pid>/environ`, los
  procesos hijos y los volcados de error. Para **configuración** está bien (Twelve-Factor III). Para **secretos**,
  la alternativa profesional es un **archivo** montado (`secrets:` de Compose → `/run/secrets/<nombre>`).
  La imagen oficial de Postgres ya lo soporta con `POSTGRES_PASSWORD_FILE`.

**Lo que está bien y conviene mantener:** separar `.env.storage.dev` para que el backend no vea las credenciales
de backup y admin; armar `DATABASE_URL` en el compose en lugar de escribirla a mano; validar todo al arrancar;
`.env.example` versionado con valores que pasan la validación; `.dockerignore` sin `.env*`; historial de git limpio.

**Descripción.**

1. **El backend recibe de más (todos los entornos).** `env_file: ./.env.<entorno>` le pasa al backend el archivo
   completo, incluidos `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB`, que no usa (ya recibe
   `DATABASE_URL`). Verificado con `config` del compose de producción: el backend recibe
   `DATABASE_URL, JWT_*, NODE_ENV, PORT, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER`. Es el mismo problema
   que el equipo ya resolvió para las credenciales de storage, pero sin aplicar a la base. Lo mismo le pasa al
   servicio `seed` del compose de test.
2. **Los secretos de producción viajan como variables de entorno.** `JWT_SECRET`, `JWT_REFRESH_SECRET`,
   `POSTGRES_PASSWORD` y la contraseña dentro de `DATABASE_URL` se ven con `docker inspect torneria-backend-prod`.
   Cualquiera con acceso al socket de Docker en la EC2 los lee sin entrar al contenedor.
3. **La contraseña se interpola dentro de una URL.** `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres…`:
   una contraseña con `@`, `:`, `/`, `#` o `%` rompe la URL sin un error claro (Prisma falla al conectar con un
   mensaje confuso). Las generadas con `openssl rand -hex` son seguras; una elegida a mano, no. Nada lo valida
   ni lo documenta (contraste: `seaweed/start.sh` sí valida el formato de sus credenciales).
4. **Nada detecta la deriva entre `.env.example` y los `.env` reales.** El backend valida las variables que
   **existen** en `env.validation.ts`, pero no avisa si a un `.env` real le faltan opcionales importantes
   (`TRUST_PROXY`, `STORAGE_DRIVER`, `S3_*`).
   **Evidencia:** al resolver el `env_file` del compose de producción, Compose leyó el `.env.prod` local de esta
   máquina. Solo vi los **nombres** de las variables, no los valores. Tiene **7 variables**; le faltan todas las de
   S3, `STORAGE_DRIVER`, `TRUST_PROXY`, `APP_TIMEZONE` y `EXCHANGE_RATE_API_URL`. Con ese archivo, el backend
   arrancaría **sano** (todas son opcionales) y fallaría al primer archivo (AUD-13) y con el bloqueo por IP roto
   (AUD-04). Es un borrador de agosto (ver AUD-32), pero muestra que la deriva no se detecta.
5. **El Makefile lee `.env.dev` como sintaxis de Make** (`-include`, AUD-20): una contraseña con `$` o `#` se
   corrompe para `make shell-db`.
6. **Falta un único lugar que diga qué variable va a qué contenedor.** La regla está repartida entre comentarios
   del compose, `.env.example`, la tabla del README de Docker y `env.validation.ts`, y las cuatro no coinciden
   (AUD-04).

**Por qué importa.** Por mínimo privilegio: si se filtra el entorno del backend (un volcado de error, una
dependencia comprometida, un `docker inspect` de alguien con acceso a la EC2), hoy se lleva la contraseña de
superusuario de la base (AUD-05) **por dos caminos**, además de los secretos JWT. Y la deriva de los `.env` reales
es la causa más común de "en mi máquina funciona" y de despliegues que arrancan sanos pero rotos.

**Recomendación.** Se separa lo obligatorio de lo opcional:

| # | Cambio | Obligatorio | Esfuerzo |
| --- | --- | :-: | --- |
| 1 | **Inventario único**: una tabla (en el README de Docker) con cada variable, su tipo (configuración / secreto / build), qué servicio la recibe, si es obligatoria y su valor de producción recomendado. `.env.example` sigue el mismo orden | Sí | Bajo |
| 2 | **Cada servicio recibe solo lo suyo**: en el backend, reemplazar `env_file:` por `environment:` con la lista explícita (o un archivo propio del backend sin `POSTGRES_*`), como ya se hizo con storage | Sí | Bajo |
| 3 | **Chequeo de deriva**: un script (`scripts/check-env.mjs`, o un `make check-env`) que compare **solo los nombres** de un `.env` real con su `.example` y liste lo que falta o sobra, sin imprimir valores. Correrlo antes de cada `prod-up` | Sí | Bajo |
| 4 | **Validar el formato de las contraseñas** que van dentro de URLs (solo `[A-Za-z0-9]`, como hace `start.sh`) o construir la URL en el código codificando los componentes (`encodeURIComponent`) | Sí | Bajo |
| 5 | **Secretos de producción como archivos**: `secrets:` de Compose para `POSTGRES_PASSWORD` (`POSTGRES_PASSWORD_FILE`), `JWT_SECRET` y `JWT_REFRESH_SECRET`; el backend lee `*_FILE` si existe. Archivos con permisos `600`, dueño root, fuera del repo | Recomendado antes de producción | Medio (toca el backend) |
| 6 | **Gestor de secretos** (SSM Parameter Store, gratis en su nivel estándar) que el despliegue vuelca a los archivos del punto 5 | Opcional; tiene sentido con despliegue automatizado (ADR-017) | Medio |
| 7 | Sacar el `-include .env.dev` del Makefile (AUD-20) | Sí | Bajo |

**Cuándo NO hace falta todo esto:** en **desarrollo**, con valores descartables y públicos, pasar secretos por
variable de entorno está bien. Los puntos 5 y 6 son para producción. Los puntos 1 a 4 valen para todos los
entornos porque previenen errores, no solo fugas.

**Ejemplo de solución (puntos 2 y 5).**

```yaml
# docker-compose.prod.yaml (fragmento)
services:
  backend:
    # sin env_file: lista explícita de lo que el backend usa
    environment:
      NODE_ENV: production
      PORT: 3000
      TRUST_PROXY: 'true'
      STORAGE_DRIVER: s3
      S3_REGION: ${S3_REGION}
      S3_BUCKET: ${S3_BUCKET}
      S3_BUCKET_UPLOADS: ${S3_BUCKET_UPLOADS}
      APP_TIMEZONE: ${APP_TIMEZONE}
      JWT_SECRET_FILE: /run/secrets/jwt_secret
      JWT_REFRESH_SECRET_FILE: /run/secrets/jwt_refresh_secret
      DATABASE_URL_FILE: /run/secrets/database_url
    secrets: [jwt_secret, jwt_refresh_secret, database_url]

  postgres:
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_PASSWORD_FILE: /run/secrets/postgres_password
    secrets: [postgres_password]

secrets:
  jwt_secret:         { file: /etc/torneria/secrets/jwt_secret }
  jwt_refresh_secret: { file: /etc/torneria/secrets/jwt_refresh_secret }
  database_url:       { file: /etc/torneria/secrets/database_url }
  postgres_password:  { file: /etc/torneria/secrets/postgres_password }
```

```ts
// Idea para el backend: leer VAR_FILE si existe (antes de validar el entorno)
for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'DATABASE_URL']) {
  const file = process.env[`${key}_FILE`];
  if (file) process.env[key] = readFileSync(file, 'utf8').trim();
}
```

> El punto 5 cambia el backend y el contrato de configuración: va en su propia tarea, con plan, y conviene
> registrarlo en el ADR de despliegue (ADR-017).

**Verificación.**
- `docker inspect torneria-backend-prod --format '{{json .Config.Env}}'` **no** muestra contraseñas ni secretos JWT.
- `docker exec torneria-backend-prod printenv POSTGRES_PASSWORD` no devuelve nada.
- `make check-env ENV=prod` lista cero variables faltantes antes del despliegue.
- Una contraseña de prueba con `@` es rechazada al arrancar con un mensaje claro (o funciona, si se codifica la URL).

**Prioridad.** Puntos 1–4 y 7: Fase 0/1 (baratos). Punto 5: antes de datos reales. Punto 6: con el despliegue
automatizado.

**Fundamento.** Twelve-Factor III; Docker docs "Manage secrets securely in Docker Compose"; OWASP Secrets
Management Cheat Sheet; *Least Privilege*; *Fail Fast*.

---

### [AUD-41] El backend de desarrollo no detecta los cambios hechos desde Windows

- **Categoría:** BUG (Developer Experience)
- **Severidad:** MEDIUM
- **Confianza:** media-alta
- **Archivos:** `infrastructure/docker/docker-compose.dev.yaml:2-15` (backend sin variables de *polling*; contraste: `frontend` con `VITE_WATCH_POLLING=true` en `:80`)
- **Estado:** verificado con `touch` desde el host (60 s sin `File change detected`); confirmalo editando un archivo de verdad

**Concepto — por qué el *watch* falla en Docker Desktop con Windows.** Un watcher (Nest, Vite, tsc) se entera de
los cambios por **eventos del sistema de archivos** (`inotify` en Linux). El código vive en un disco de
Windows (`C:`/`D:`) y el contenedor corre en la VM Linux de WSL2. Docker Desktop monta esa carpeta a través de la
frontera entre los dos sistemas, y los eventos de Windows **no cruzan** esa frontera de forma confiable. Por
eso el compose ya activa *polling* para Vite (comentario en `docker-compose.dev.yaml:78-79`). El backend no
tiene nada equivalente.

**Descripción.** Hice `touch` (cambio de fecha, sin tocar el contenido) sobre `backend/src/health/health.service.ts`
desde Git Bash y miré los logs del backend durante 60 s: no apareció `File change detected` ni una recompilación.
Dentro del contenedor no están definidas `TSC_WATCHFILE` ni `CHOKIDAR_USEPOLLING`.

**Por qué importa.** Si se confirma con una edición real, la recarga automática del backend no funciona en
Windows y cada cambio exige `make backend-restart`, que tarda **~3 minutos** (AUD-42). Es el costo más alto del
día a día de un dev de backend, y `SETUP.md` dice lo contrario ("los cambios de código del backend pueden
detectarse sin reconstruir").

**Recomendación (dos caminos):**
1. **Definitivo:** trabajar con el repo dentro del sistema de archivos de WSL2 (ver AUD-42, punto 1). Los
   eventos funcionan y no hace falta *polling* ni en el back ni en el front.
2. **Si el repo se queda en Windows:** activar *polling* en el watcher de TypeScript **solo en el compose de
   desarrollo**, por ejemplo:

   ```yaml
   # docker-compose.dev.yaml → backend.environment
   - TSC_WATCHFILE=DynamicPriorityPolling
   - TSC_WATCHDIRECTORY=DynamicPriorityPolling
   ```

   Verificar que el CLI de Nest (con el *builder* de `tsc`) respete esas variables: editá un archivo y medí
   cuánto tarda en aparecer `File change detected`. El *polling* gasta CPU (ver el frontend en AUD-42).

---

### [AUD-42] Rendimiento del entorno: ~3 minutos para arrancar el backend, CPU desperdiciada y builds sin caché

- **Categoría:** IMPROVEMENT
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `infrastructure/docker/docker-compose.dev.yaml`, `frontend/vite.config.ts:152-154`, `backend/nest-cli.json`, `backend/Dockerfile`, `scripts/verificar.mjs:35-40`, `backend/test/tsconfig.json`
- **Estado:** medido en esta máquina (Docker Desktop sobre WSL2, 4 CPU y 7,7 GB asignados, repo en disco de Windows)

**Concepto — dónde se va el tiempo.** Hay tres "impuestos" distintos y conviene no mezclarlos: **CPU**
(compilar TypeScript, *type-check*, lint), **E/S de disco** (leer y escribir miles de archivos a través del
puente Windows↔WSL2) y **trabajo repetido** (cosas que se recalculan aunque no cambiaron). Cada uno tiene su
remedio.

**Mediciones (sin otra carga en la máquina):**

| Qué | Tiempo | Comentario |
| --- | --- | --- |
| `docker restart` del backend → `healthy` | **175 s** | Arranque de npm/Nest ~28 s + compilación completa con `tsc` **81 s** + carga de `dist/` y Prisma **65 s** |
| `migrate` en cada `dev-up` | 23,5 s | `migrate deploy` + `db seed` + `prisma generate`, siempre |
| Margen del healthcheck de dev | 210 s | `start_period` 90 s + 12 × 10 s: 35 s de margen; una notebook más lenta queda `unhealthy` y `web` no arranca |
| Frontend **en reposo** | **~54 % de CPU** | *Polling* de Vite con el intervalo por defecto (~100 ms) sobre todo el árbol |
| `tsc --noEmit`: bind mount vs disco del contenedor | 26 s vs 23 s | La E/S pesa poco: el costo es CPU |
| `prettier --check`: bind mount vs disco del contenedor | 35 s vs 21 s | Acá la E/S sí pesa (+65 %) |
| `verificar.mjs` | `tsc` dos veces (~50 s) | `test/tsconfig.json` ya incluye `../src`: el primer `tsc` es redundante |
| Build de la imagen de producción del backend | 2 min 54 s | Dos `npm ci` (build y production) sin caché de npm; `prisma generate` redundante (AUD-23) |
| Imagen final del backend | 838 MB | 422 MB de `node_modules` de producción |

> Las primeras mediciones de la verificación (tsc 76 s, lint 87 s) coincidieron con un build arm64 emulado en
> segundo plano y están **infladas**: tomá estas como referencia.

**Recomendación**, ordenada por beneficio/costo:

| # | Cambio | Ataca | Ganancia esperada | Costo |
| --- | --- | --- | --- | --- |
| 1 | **Repo dentro de WSL2** (`\\wsl$\Ubuntu\home\…`), abierto con VS Code Remote-WSL; Claude Code y `make` también desde WSL | E/S, watch roto (AUD-41), *polling*, CRLF (AUD-35) | La mayor de todas (sin medir acá: probalo con un clon de prueba) | Cambio de hábito; aprender lo básico de WSL |
| 2 | `dist/` fuera del bind mount en dev: volumen anónimo `- /app/dist`, como `node_modules` | Los 65 s de carga | Probable reducción grande del tercer tramo | Una línea en el compose |
| 3 | *Builder* SWC para `start:dev` (`nest start --watch -b swc`, *type-check* aparte) | Los 81 s de compilación | De minutos a segundos | Instalar `@swc/cli` y `@swc/core` (pide aprobación); `tsc` sigue en `verificar.mjs` |
| 4 | Intervalo de *polling* de Vite en 1000 ms (`watch.interval`), o sin *polling* si aplicás el punto 1 | 54 % de CPU en reposo | CPU libre para todo lo demás | Una línea |
| 5 | `verificar.mjs`: un solo `tsc -p test/tsconfig.json`; `eslint --cache` y `prettier --cache` (caché en `node_modules/.cache`, que vive en el volumen) | Trabajo repetido | ~25 s menos por verificación rápida; lint y formato casi instantáneos en la segunda corrida | Bajo (ojo: `scripts/` pide aprobación) |
| 6 | Dockerfile: `RUN --mount=type=cache,target=/root/.npm npm ci`; en `production`, copiar `node_modules` del build y hacer `npm prune --omit=dev` en vez de un segundo `npm ci`; quitar el `prisma generate` redundante | Builds | Rebuilds mucho más rápidos cuando cambia el lockfile | Bajo |
| 7 | CI: `docker/build-push-action` con caché de GitHub Actions (`cache-from/cache-to: type=gha`) | Build de imágenes en CI | Ya está en el backlog (§2) | Bajo |
| 8 | Revisar los recursos de Docker Desktop (`.wslconfig`): si la máquina tiene más de 4 núcleos u 8 GB, asignar más | CPU | Variable | Nulo |

**Cuándo no vale la pena:** jest con SWC (`@swc/jest`), *workspaces* de npm o Turborepo resuelven problemas que
hoy no medí como cuello de botella. Primero los puntos 1 a 5, después volver a medir. **Optimizar sin medir es
adivinar.**

**Verificación.** Repetir la tabla de mediciones: `docker restart torneria-backend` hasta `healthy`,
`docker stats --no-stream` del frontend en reposo, y el tiempo de `node scripts/verificar.mjs --rapido`.
Objetivo razonable: backend sano en menos de 60 s, frontend en reposo por debajo del 5 % de CPU y recarga tras
editar en menos de 5 s.

---

### [AUD-43] No hay una guía de cómo programar con el almacenamiento (S3/SeaweedFS), y el ADR solo cubre una parte

- **Categoría:** MISSING (documentación)
- **Severidad:** MEDIUM
- **Confianza:** alta
- **Archivos:** `docs/decisiones/009-…`, `014-subsistemas.md:62-66`, `015-archivos-de-cotizacion.md`, `docs/arquitectura/backend.md` ("Archivos"), `docs/dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md`, `infrastructure/docker/README.md` (tabla de variables), `docs/SETUP.md`
- **Estado:** **en curso desde el 2026-12-18**.
  - **Guía:** resuelta, en [almacenamiento.md](../../arquitectura/almacenamiento.md), enlazada desde `backend.md`,
    `SETUP.md` y `pruebas-backend.md`. El paso 2 de "Archivos" en `backend.md` ya coincidía con ADR-015.
  - **ADR:** escrito como ADR-024 (rama `docs/storage-adr`), en estado Propuesta; falta que lo apruebe el equipo.
  - **Sin documentar:** cómo simular la expiración en local, porque hoy solo se puede en los tests (`ageFile`).
- **Verificación original:** búsqueda en toda la documentación y los ADRs. Lo que sigue describe el estado al
  momento de la auditoría.

**Son dos preguntas distintas y tienen respuestas distintas.**

**1) ¿Está documentado cómo tienen que programar con el storage? → No como guía; está disperso en 7 lugares.**

| Lo que un dev necesita saber | ¿Dónde está hoy? |
| --- | --- |
| Que se usa el puerto `FileStoragePort` y el adaptador `S3FileStorage`, y que nadie llama al SDK de AWS fuera de `files` | Una frase en ADR-014 (`:62`) |
| Que la subida a S3 va **fuera** de la transacción | ADR-014 (`:66`), `backend.md` |
| El flujo: pedir subida → URL firmada → el navegador sube directo → confirmar | Contrato y la tarea DTC-245; ADR-015 lo menciona |
| Qué bucket es cuál: archivos (permanente), subidas (**se borran solas al día**), backups (el backend no tiene acceso) | Solo en comentarios de `.env.example` y en `seaweed/lifecycle-subidas.json` |
| `S3_ENDPOINT` vs `S3_PUBLIC_ENDPOINT`, `S3_FORCE_PATH_STYLE`, CORS (`S3_CORS_ORIGINS`) | Tabla de variables del README de Docker (en inglés) |
| Cómo mirar los buckets en local (AWS CLI con `--endpoint-url http://localhost:8333` y una credencial) | **En ningún lado** |
| Cómo se simula el storage en los tests (`test/shared/factories/file.factory.ts` reemplaza `FileStoragePort`) | **En ningún lado** (`pruebas-backend.md` no lo menciona) |
| Convención de claves (`s3Key`), vencimiento de las URLs firmadas, qué pasa con los archivos tras `make db-reset` | Vencimiento en la tarea DTC-245; huérfanos en `SETUP.md`; claves en ningún lado |
| Permisos en producción (IAM Role de la EC2, política mínima) | Una línea en `.env.example` |

Además hay una **contradicción**: `backend.md` ("Archivos", paso 2) dice que el dueño "sube el contenido a S3 por
medio de `files`", mientras que ADR-015 (aceptado) y el contrato dicen que **el navegador sube directo** con una
URL firmada y el backend nunca recibe los bytes.

**2) ¿Hay un ADR? → Parcial.**

| Decisión | ¿Tiene ADR? |
| --- | --- |
| Usar S3 en producción para los archivos | Sí: ADR-009 (pendiente de aprobación) |
| `files` como subsistema dueño de `file` y del puerto | Sí: ADR-014 |
| Subida directa con URL firmada, pertenencia y asociación a piezas | Sí: ADR-015 (aceptado) |
| **SeaweedFS** como S3 local (y por qué no MinIO ni LocalStack) | **No**: una frase en ADR-014, sin alternativas |
| Tres buckets y la expiración de las subidas | **No** |
| Una credencial por servicio en dev, IAM Role sin claves en prod | **No** |
| Vencimiento de las URLs firmadas y convención de claves | **No** (está en la tarea, no en una decisión) |

**Recomendación.**
- **Guía de uso** (documentación descriptiva, la puede escribir el equipo sin votación): `docs/arquitectura/almacenamiento.md`
  con las filas de la primera tabla, un diagrama del flujo de subida y una sección "probar en local" (comandos
  para listar un bucket, ver un objeto, simular la expiración). Enlazarla desde `backend.md`, `SETUP.md` y
  `pruebas-backend.md`. Corregir el paso 2 de `backend.md`.
- **ADR** (normativa, la decide el equipo): el **ADR-024** propuesto en el Anexo G, ampliado con emulador local
  (SeaweedFS vs MinIO vs LocalStack, con el motivo), estructura de buckets y expiración, modelo de credenciales
  (una identidad por servicio, IAM Role en prod), vencimiento de URLs firmadas y convención de claves.

---

## 8. Cross-Component Consistency Review

| Relación | Estado | Detalle |
| --- | --- | --- |
| Makefile ↔ Compose (servicios, perfiles, archivos) | ✅ Consistente | Todos los servicios nombrados en targets existen; los perfiles `storage`/`tools` están bien reflejados en `DC_STORAGE/DC_TOOLS/DC_ALL` |
| Makefile ↔ env files | ⚠️ | `DC_DEV` exige `.env.storage.dev` (AUD-09); `-include .env.dev` como sintaxis Make (AUD-20) |
| Makefile ↔ `scripts/lib/docker.mjs` | ✅ con duplicación | Mismo comando compose en dos lugares, documentado en ambos ("es el mismo que DC_DEV"); aceptable |
| Makefile ↔ guardia del harness | ❌ | G2 nombra targets inexistentes (AUD-08) |
| Makefile ↔ documentación | ⚠️ | `make test-int`, `make test-api`, `migrate-deploy` (AUD-19) |
| Compose ↔ Dockerfiles (targets) | ✅ | `development`, `build`, `production`, `server`, `backup` existen donde se usan |
| Compose ↔ nginx (nombres y puertos) | ✅ | `backend:3000`, `frontend:5173`, resolver de Docker con `resolve` (bien: tolera IP nuevas) |
| Compose ↔ healthchecks ↔ `depends_on` | ✅ | Cadena postgres→migrate→backend→web correcta en dev y prod; test usa forma corta en `web` (AUD-10) |
| Proyecto Compose entre entornos | ❌ | Mismo `name` (AUD-10) |
| Backend env validation ↔ `.env.example` ↔ docs | ❌ | 13 variables sin documentar (AUD-04); `STORAGE_DRIVER=local` fantasma, `S3_ENDPOINT` sin uso (AUD-13) |
| Cookie `Path=/api/auth` ↔ prefijo de nginx/Vite | ✅ | El prefijo `/api` existe en todos los caminos de navegador; Swagger directo a `:3000` documenta la limitación |
| Nginx (sin TLS) ↔ cookie `Secure` | ❌ | AUD-02 |
| Versiones de Node (CI ↔ Docker ↔ host ↔ docs ↔ tipos) | ⚠️ | AUD-21 |
| Versión de Postgres (server ↔ backup ↔ tests) | ⚠️ | Server y backup comparten `ARG` (excelente); tests usan otra variante (AUD-30) |
| CI ↔ verificación local | ❌ | AUD-18 |
| CI ↔ flujo real de ramas | ❌ | AUD-03 |
| `.gitignore` ↔ archivos versionados | ⚠️ | AUD-24 |
| `.dockerignore` ↔ secretos | ✅ | `.env` y `.env.*` excluidos del contexto (salvo `.example`); `node_modules`/`dist` fuera |
| OpenAPI tooling ↔ rutas del repo | ✅ | `redocly.yaml`, `package.json` y el montaje del compose apuntan a `docs/api-contract/openapi` y validan en verde |
| Credenciales de storage ↔ servicios | ✅ | Cada servicio recibe solo su credencial; el backend no ve backup/admin |

---

## 9. Docker and Containerization Review

**Lo que está bien hecho (mantener):** multi-stage en backend y frontend con caché de dependencias antes del
`COPY .`; imagen de producción del backend corriendo como `node`; `init: true` en backend y backup (señales y
procesos zombi resueltos); `exec` en `start.sh` para que SeaweedFS sea PID 1; healthchecks con `start_period` y
`start_interval`; `migrate` y `storage-init` como *one-shot* con `service_completed_successfully`; perfiles para
no levantar todo; `.dockerignore` correctos; `pg_dump` con la misma versión que el servidor por diseño;
volumen anónimo para `node_modules` con `-V` documentado; validación de entradas en `start.sh` antes de
generar el JSON de credenciales.

**Problemas:** pinning (AUD-14), puertos (AUD-06), `docker.sock` (AUD-07), proyecto compartido (AUD-10), logs
(AUD-11), build en servidor y sin multi-arch (AUD-12), detalles de Dockerfile (AUD-23), producción sin backup
(AUD-01), Nginx sin endurecer (AUD-15).

**Concepto para llevarte — capas y caché.** Cada instrucción de un Dockerfile es una capa; Docker reutiliza
capas mientras sus entradas no cambien. Por eso `COPY package*.json` + `npm ci` va **antes** de `COPY . .`: un
cambio de código no reinstala dependencias. Este repo lo hace bien en los tres Dockerfiles.

**Benchmark:**

| Dimensión | Evaluación |
| --- | --- |
| Correctness | Buena en dev; prod sin probar de punta a punta (el backlog tiene abierto "levantar el stack de producción localmente") |
| Engineering quality | Buena: patrones correctos, comentarios que explican el porqué |
| Operational maturity | Baja en prod: sin backup, logs, TLS, versiones ni rollback |

---

## 10. Build, Makefile and Tooling Review

El `Makefile` es de lo mejor del repo: autodocumentado (`make help`), soporte para Windows sin Git Bash,
nombres "agresivos" a propósito para lo destructivo (`nuke`), comentarios que explican **por qué** cada flag
(`--wait`, `-V`, `--no-deps`). Problemas puntuales en AUD-20.

**Concepto — el Makefile como "interfaz del proyecto".** No importa que por debajo haya Compose, npm o scripts:
el dev aprende `make <verbo>`. Eso es *Convention over Configuration* aplicado al flujo de trabajo. La regla de
oro: un target = una intención, idempotente, con precondiciones explícitas.

Tooling de calidad: ESLint con `--max-warnings 0` (lint binario, excelente decisión de ADR-010), Prettier solo
en backend (falta en frontend y `scripts/`), Redocly `recommended-strict` + Spectral con ignorados justificados
uno por uno (práctica de primer nivel). Versiones de ESLint distintas entre front (10) y back (9) — aceptable,
anotado en el backlog.

---

## 11. Scripts and Automation Review

| Script | Evaluación |
| --- | --- |
| `backup.sh` | Muy bueno: `set -eu`, validación de variables con `:?`, sin pipe para que `set -e` funcione, `trap` de limpieza, chequeo de dump vacío, nombre ISO ordenable. Falta: verificación con `pg_restore --list`, claves opcionales (IAM), alerta (AUD-01) |
| `backup-entrypoint.sh` | Bueno: resuelve el problema real de que `crond` no hereda el entorno (`umask 077` para el archivo con la contraseña). Detalle: crond corre como root; aceptable en un contenedor de un solo propósito |
| `seaweed/start.sh` | Muy bueno: valida formato de cada variable antes de usarla en `sed` (evita inyección en la plantilla), `umask 077`, `chown`, chequeo de variables sin reemplazar, `exec` |
| `seaweed/init.sh` | Bueno: idempotente, con reintentos acotados (15 s) y mensaje claro |
| `scripts/init.mjs` | Bueno: solo lectura, timeouts, salida corta |
| `scripts/verificar.mjs` | Bueno y ambicioso: detecta cambios durante la verificación (hash antes/después), informa lo **no** verificado (honestidad poco común), cuenta tests reintentados. Mejorables: chequeo de `node_modules` (AUD-27), formato distinto al resto |
| `scripts/lib/fuentes.mjs` | Correcto para su propósito |
| `.claude/hooks/*` | Suite de 266 casos en verde; hueco en G2 (AUD-08) |

**Concepto — `set -eu` y por qué el pipe es peligroso.** `set -e` corta el script si un comando falla, pero en
`pg_dump | gzip > f` el código de salida es el de `gzip`: si `pg_dump` falla, el pipe "funciona" y subís un
archivo roto. `backup.sh` lo evita a propósito (comentario en `:34`). En Bash existe `set -o pipefail`; en
`sh` (Alpine/BusyBox) no siempre: por eso evitar el pipe es la solución portable.

---

## 12. Git Configuration and Repository Hygiene Review

- `.gitignore`: único, comentado, con explicación de cómo funcionan las excepciones; cubre `.env*` con
  excepciones para los `.example`. ✅
- **Ningún `.env` real fue commiteado nunca** (revisé el historial de altas de archivos). ✅
- `.gitattributes`: `* text=auto eol=lf` — correcto y suficiente para un repo multi-OS (git detecta binarios
  como el PDF de `docs/seguimiento/`). ✅
- Problemas: AUD-24 (ignorados versionados, `.engram`, entradas personales), AUD-25 (BOM/EditorConfig), AUD-33
  (mailmap, ramas viejas).
- Flujo de ramas: el CLAUDE.md y CONTRIBUTING no coinciden en el patrón (`feature/DTC-xx-...` vs
  `<type>/-<desc>` — este último con un guion de más). Unificar en CONTRIBUTING.

---

## 13. CI/CD Review

**Bien:** `permissions: contents: read` a nivel workflow (mínimo privilegio para el `GITHUB_TOKEN`);
`timeout-minutes` en todos los jobs; caché de npm con `cache-dependency-path` por proyecto; `npm ci`; jobs
paralelos e independientes; `needs` para no gastar minutos; lint binario.

**Problemas:** AUD-03 (triggers y Nivel 2 inalcanzable), AUD-18 (paridad con local), AUD-14 (sin Dependabot ni
auditoría), AUD-22 (pinning por tag), AUD-12 (no hay CD), arm64 no validado. Sin `workflow_dispatch` (para correr
la CI en cualquier rama a mano).

**Concepto — CI vs CD.** *Continuous Integration*: cada cambio se integra y se verifica automáticamente.
*Continuous Delivery*: cada cambio verificado produce un artefacto desplegable. *Continuous Deployment*: ese
artefacto se despliega solo. Para este proyecto, la meta razonable es **Delivery** (imágenes versionadas listas)
con despliegue **manual de un comando**; Deployment automático no aporta a esta escala.

---

## 14. Security Review

### 14.1 Modelo de amenazas (threat model) simplificado

**Activos:** datos comerciales de clientes (CUIT, precios, cotizaciones), credenciales de usuarios, archivos
(planos), secretos JWT, credenciales de DB y de AWS, disponibilidad del sistema para el taller.

**Límites de confianza:**

```mermaid
flowchart LR
  Internet((Internet)) -->|"(1) HTTP hoy / HTTPS mañana"| Nginx
  Nginx -->|"(2) red Docker"| API
  API -->|"(3) superusuario"| DB[(Postgres)]
  API -->|"(4) IAM Role"| S3[(S3)]
  Navegador -->|"(5) URLs prefirmadas"| S3
  Dev[Notebook del dev] -->|"(6) socket Docker, puertos 0.0.0.0"| Contenedores
  CI[GitHub Actions] -->|"(7) futuro: deploy"| EC2
```

| # | Vector | Control actual | Brecha |
| --- | --- | --- | --- |
| 1 | Intercepción en tránsito | Ninguno | TLS (AUD-02) |
| 1 | Fuerza bruta de login | Bloqueo progresivo por usuario+IP y por usuario | `TRUST_PROXY` (AUD-04) |
| 1 | Clickjacking / MIME sniffing en la SPA | Helmet solo en `/api` | Headers en Nginx (AUD-15) |
| 2–3 | Compromiso de la app → DB | Prisma parametrizado, validación de DTO con whitelist | Rol no superusuario (AUD-05) |
| 4 | Credenciales AWS filtradas | IAM Role previsto (sin claves estáticas en prod) | Política mínima del rol: no verificable |
| 5 | Subidas abusivas | URLs prefirmadas, bucket de subidas con expiración de 1 día | Tamaño/tipo máximo en la firma: no verificado |
| 6 | Dependencia npm maliciosa en dev | — | `docker.sock` (AUD-07), puertos (AUD-06) |
| 6 | Secretos en el repo | `.gitignore`, `.dockerignore`, historial limpio, `deny Read` de `.env` para la IA | ✅ |
| 7 | Supply chain de CI | `permissions: read` | Pinning, Dependabot (AUD-14, AUD-22) |
| — | Pérdida de datos / ransomware | — | Backups inmutables (AUD-01) |

### 14.2 Controles preventivos vs detectivos

El repo tiene buenos controles **preventivos** (validación de entorno, separación de credenciales, guardias del
harness, bloqueo de login). Casi no tiene controles **detectivos**: nada avisa si alguien intenta fuerza bruta,
si un backup falla, si el disco se llena o si una dependencia tiene una CVE. La madurez de seguridad sube mucho
con pocas alertas bien elegidas (AUD-16).

> No declaro cumplimiento con ningún estándar (CIS, OWASP ASVS): la auditoría no recorrió sus requisitos
> completos. Los uso como referencia de buenas prácticas.

---

## 15. Reliability and Operational Readiness Review

| Escenario | ¿Cómo se comporta hoy? | Veredicto |
| --- | --- | --- |
| Postgres arranca después que el backend | `depends_on: service_healthy` en `up`; tras un reboot del host, Docker reinicia todo sin orden, el backend puede fallar y `restart: unless-stopped` lo reintenta | ✅ aceptable |
| Variable de entorno faltante/ inválida | El backend no arranca y lista los errores | ✅ excelente |
| `STORAGE_DRIVER` ausente | Arranca y falla en el primer uso | ❌ AUD-13 |
| `docker stop` / despliegue | `init: true` + `enableShutdownHooks()` ⇒ apagado ordenado | ✅ |
| Migración fallida en prod | `migrate` sale con error ⇒ backend no arranca (fail fast); sin backup previo ni rollback | ⚠️ AUD-12 |
| Disco lleno por logs | Sin rotación | ❌ AUD-11 |
| Pérdida del volumen o de la instancia | Sin backup en prod | ❌ AUD-01 |
| API externa del dólar caída | No auditado en profundidad (hay tabla `exchange_rate` con último valor: degradación elegante probable) | ℹ️ pendiente |
| SeaweedFS lento al crear buckets | `init.sh` reintenta 15 veces | ✅ |
| Expiración del certificado | No hay certificado todavía | ❌ AUD-02/AUD-16 |
| Recuperación documentada (runbook) | No existe | ❌ AUD-01, AUD-17 |

**Production readiness — qué es imprescindible y qué no (para una EC2 con pocos usuarios internos):**

| Imprescindible antes de datos reales | Muy recomendable | Solo a mayor escala |
| --- | --- | --- |
| Backups diarios + restauración probada (AUD-01) | Imágenes versionadas y rollback (AUD-12) | Alta disponibilidad / multi-AZ |
| HTTPS (AUD-02) | Logs JSON + request id (AUD-16) | Kubernetes / ECS |
| `TRUST_PROXY` y variables de seguridad (AUD-04) | Rol de DB no superusuario (AUD-05) | Prometheus/Grafana |
| Rotación de logs (AUD-11) | Nginx endurecido (AUD-15) | Terraform completo |
| Primer admin (AUD-17) | Dependabot + pinning (AUD-14) | Secrets Manager (opcional antes) |
| Monitor externo de disponibilidad (AUD-16) | CI en PRs y paridad local (AUD-03, AUD-18) | Trazas distribuidas |
| Security Group restrictivo (fuera del repo) | | |

---

## 16. Documentation Review

**Fortalezas:** volumen y calidad poco comunes: SETUP con tabla "Estoy… → comando", troubleshooting real
(síntomas que el equipo vivió), ADR con alternativas y consecuencias, comentarios en Compose/Makefile que
explican el porqué, separación normativa/descriptiva.

> La auditoría completa de la documentación (estructura, inventario, links rotos, inconsistencias y propuesta
> de organización) está en el **Anexo F**; los ADRs, en el **Anexo G**. El backlog DevOps se revisó ítem
> por ítem y se actualizó en [`backlog-devops.md`](backlog-devops.md).

**Debilidades:** deriva acumulada (AUD-19, 20 ítems; AUD-36, 50 links rotos), gobernanza de ADRs (AUD-37,
AUD-38), dos fuentes de verdad del contrato (AUD-39), variables sin documentar (AUD-04), backlog viejo (AUD-28),
README raíz roto (AUD-09). Falta documentación **operativa**: runbook de primer despliegue, de restauración, de
rotación de secretos, y de "qué hacer si el sistema no responde".

**Concepto — tipos de documentación (Diátaxis).** Tutorial (aprender), how-to (lograr algo), referencia
(consultar), explicación (entender). El repo tiene mucha explicación y referencia, y casi nada de *how-to*
operativo. Los runbooks son how-tos: pasos numerados, comandos copiables, cómo verificar cada paso.

---

## 17. Missing Components and Recommended Controls

| Componente / control | Para qué | Hallazgo | Fase |
| --- | --- | --- | --- |
| Backup prod + retención + restore drill | Recuperar datos | AUD-01 | Baseline |
| TLS + redirección + HSTS | Confidencialidad, sesión funcional | AUD-02 | Baseline |
| CI en PRs a `develop` / Nivel 2 alcanzable | Quality gate real | AUD-03 | Baseline |
| Documentación de variables de seguridad | Configuración correcta | AUD-04 | Baseline |
| Rotación de logs | Disponibilidad | AUD-11 | Baseline |
| Comando de primer admin | Bootstrap | AUD-17 | Baseline |
| Runbooks (deploy, restore, incidente) | Operación sin conocimiento tribal | §16 | Baseline |
| Monitor externo + alertas mínimas | Detectar caídas | AUD-16 | Baseline |
| Registro de imágenes + tags + rollback | Despliegues reversibles | AUD-12 | Professional |
| Rol de DB de aplicación | Mínimo privilegio | AUD-05 | Professional |
| Dependabot + `npm audit` | Supply chain | AUD-14 | Professional |
| E2E y fronteras en CI | Paridad local/CI | AUD-18 | Professional |
| `.nvmrc` / `engines` / `.editorconfig` | Reproducibilidad | AUD-21, AUD-25 | Professional |
| Logs JSON + request id + error tracking | Diagnóstico | AUD-16 | Professional |
| Test que compara `env.validation` con `.env.example` | Convertir regla manual en gate | AUD-04 | Professional |
| Terraform de la cuenta | Recrear en la cuenta del cliente | backlog §9 | Advanced |
| Secrets Manager / SSM | Secretos fuera de archivos | ADR-009 | Advanced |

---

## 18. Positive Findings

Cosas que están bien y **conviene mantener tal cual** (y entender por qué están bien):

1. **Validación de entorno al arrancar** (`env.validation.ts`), incluida la regla "los dos secretos JWT
   distintos" y "SameSite=None exige Secure". Es *fail fast* de manual (comprobado: la imagen de producción
   sin variables no arranca y lista cada error).
2. **Separación de credenciales de storage**: el backend no ve las claves de backup/admin; cada identidad de
   SeaweedFS tiene solo los permisos de su bucket. *Least privilege* aplicado de verdad.
3. **Apagado ordenado** (`init: true` + `enableShutdownHooks`) y **cadena de arranque** con healthchecks y
   `service_completed_successfully`.
4. **`pg_dump` y servidor con la misma versión por construcción** (un único `ARG` en el Dockerfile).
5. **Scripts de shell defensivos** (`set -eu`, validaciones, `trap`, sin pipes peligrosos, `exec`).
6. **Mocks del frontend imposibles de activar en producción** (`import.meta.env.DEV` + variable), y el README
   explica por qué las `VITE_*` son públicas.
7. **Historial de git sin secretos**; `.dockerignore` excluye `.env*`; la IA tiene prohibido leer `.env`.
8. **CI con `permissions: read`, timeouts, `npm ci` y lint binario**; contrato OpenAPI validado y en verde.
9. **Makefile autodocumentado y multiplataforma**, con comentarios que enseñan.
10. **Cultura de ADR y de backlog de ingeniería**, y un harness con 266 pruebas de sus propios controles.
11. **Honestidad del tooling**: `verificar.mjs` imprime lo que **no** verificó. Pocas herramientas lo hacen.
12. **Imágenes de terceros críticas (SeaweedFS, aws-cli) fijadas por digest**: el patrón correcto ya existe en
    el repo; solo falta generalizarlo.

---

## 19. Quick Wins

Cambios de menos de una hora cada uno, con buen impacto:

| # | Cambio | Hallazgo | Archivo(s) |
| --- | --- | --- | --- |
| 1 | ~~`pull_request: [develop, main]`~~, `workflow_dispatch`, ~~`cancel-in-progress` solo en PR~~ Hecho el 2026-12-10 (PR #2), salvo `workflow_dispatch` | AUD-03 | `ci.yaml` |
| 2 | ~~Arreglar el inicio rápido (`make dev-env`) y quitar el comentario de plantilla~~ Hecho el 2026-12-08 (`ad1c0ae`) | AUD-09 | `README.md` |
| 3 | Publicar puertos de dev en `127.0.0.1` | AUD-06 | `docker-compose.dev.yaml` |
| 4 | `extra_hosts: host.docker.internal:host-gateway` | AUD-07 | `docker-compose.dev.yaml` |
| 5 | ~~Documentar `TRUST_PROXY` y demás variables~~ Hecho el 2026-12-10 en `.env.example`; falta la tabla del README de Docker | AUD-04 | `.env.example`, README de Docker |
| 6 | Proyecto propio para test (`-p torneria-test`) | AUD-10 | `Makefile` |
| 7 | Actualizar G2 + caso de prueba que lea el Makefile (pide confirmación) | AUD-08 | `.claude/hooks/` |
| 8 | Quitar `backend-test-module` de `.PHONY`, validar `name` en `migrate-create` | AUD-20 | `Makefile` |
| 9 | WebSocket en `nginx.dev.conf` | AUD-26 | `nginx.dev.conf` |
| 10 | Arreglar links rotos y la ruta de `docs/openapi/` en la plantilla de PR | AUD-19 | docs |
| 11 | `.nvmrc` + `engines` | AUD-21 | raíz, `package.json` |
| 12 | Declarar `dotenv` | AUD-23 | `backend/package.json` |
| 13 | ~~Migración que califica `public.unaccent` en `immutable_unaccent` + `REINDEX` (la generás y aplicás vos)~~ Hecho el 2026-12-10 (`b2a2113`) | AUD-34 | migración nueva |
| 14 | ~~`git config core.autocrlf false` y reescribir los 36 archivos con CRLF~~ Hecho el 2026-12-08 en el clon del responsable de DevOps; cada clon de Windows lo aplica (`SETUP.md`) | AUD-35 | tu clon |
| 15 | Arreglar los 50 links rotos (siete causas, Anexo F.4) | AUD-36 | docs |
| 16 | Borrar las 5 ramas remotas ya mergeadas | AUD-33 | GitHub |
| 17 | ~~Aplicar la actualización del backlog~~ Hecho el 2026-12-08 | AUD-28 | `backlog-devops.md` |

---

## 20. Recommended Remediation Roadmap

Ordenado por **dependencias** (qué habilita qué) y luego por riesgo.

```mermaid
flowchart TD
  A["Fase 0 · Higiene y gates<br/>AUD-34, AUD-35, AUD-03, AUD-09, AUD-06, AUD-07, AUD-08, AUD-10, AUD-20, AUD-04"] --> B["Fase 1 · Bloqueantes de producción<br/>AUD-02 TLS (ADR), AUD-01 backups, AUD-11 logs, AUD-17 admin, AUD-15 nginx, AUD-13 storage, AUD-40 variables y secretos"]
  B --> C["Fase 1b · Primer despliegue controlado<br/>runbook + restore drill + monitor externo"]
  A --> D["Fase 2 · Profesionalización<br/>AUD-14 pinning/Dependabot, AUD-18 paridad CI, AUD-21, AUD-25, AUD-30, AUD-41/42 rendimiento<br/>Docs: AUD-19, AUD-28, AUD-36, AUD-37, AUD-38, AUD-39, AUD-43"]
  C --> E["Fase 3 · Entrega continua<br/>AUD-12 registro+tags+rollback (ADR-017), AUD-05 roles DB, AUD-16 logs JSON/Sentry"]
  D --> E
  E --> F["Fase 4 · Avanzado (si hace falta)<br/>Terraform, Secrets Manager, CloudWatch"]
```

| Fase | Objetivo | Hallazgos | Criterio de salida |
| --- | --- | --- | --- |
| **0** (1–2 semanas) | Que los backups se puedan restaurar, que la CI proteja y que el entorno local sea seguro y correcto | AUD-34, AUD-35, AUD-03, AUD-04, AUD-06, AUD-07, AUD-08, AUD-09, AUD-10, AUD-20 | Simulacro de restauración sin errores; `verificar.mjs` en verde en Windows; CI corre en PRs a `develop`; `make test-up` no toca dev; guardia con test de regresión |
| **1** (antes del primer deploy) | Que producción sea segura y recuperable | AUD-01, AUD-02, AUD-11, AUD-13, AUD-15, AUD-17, AUD-40 | ADR de TLS aprobado; restore drill exitoso documentado; `make prod-build` local sano (ítem abierto del backlog); `docker inspect` del backend sin secretos; `make check-env` sin faltantes |
| **1b** | Primer despliegue | runbooks, monitor | Cliente usa HTTPS; backup llegó 3 días seguidos; alerta probada |
| **2** (en paralelo a 1) | Reproducibilidad, rendimiento, paridad y documentación al día | AUD-14, AUD-18, AUD-19, AUD-21, AUD-22, AUD-23, AUD-24, AUD-25, AUD-26, AUD-27, AUD-28, AUD-30, AUD-36, AUD-37, AUD-38, AUD-39, AUD-41, AUD-42, AUD-43 | Dependabot activo; E2E en CI; check de links en verde; estados de ADR cerrados; ADRs nuevos del Anexo G escritos; backlog al día |
| **3** | Entrega continua y endurecimiento | AUD-12, AUD-05, AUD-16 | Deploy y rollback de un comando con imágenes `sha-*` |
| **4** | Solo si aparece la necesidad | Terraform, Secrets Manager, CloudWatch Agent | — |

---

## 21. Verification Checklist

| Hallazgo | Cómo comprobar que quedó resuelto |
| --- | --- |
| AUD-01 | `aws s3 ls s3://<backups>/` muestra un dump por día; la regla de lifecycle aparece en `aws s3api get-bucket-lifecycle-configuration`; un restore en base descartable devuelve conteos esperados; el *heartbeat* avisa si se apaga el contenedor `backup` |
| AUD-02 | `curl -sI http://<dominio>` → `301` a https; `curl -sI https://<dominio>` → `200` con `strict-transport-security`; en DevTools → Application → Cookies, `refresh_token` aparece con `Secure`; la sesión sobrevive > 15 min |
| AUD-03 | Abrir un PR a `develop` dispara los jobs; dos pushes seguidos a `develop` dejan **dos** ejecuciones completas; `backend-integration` y `docker-build` aparecen en un push/PR real |
| AUD-04 | Desde dos IPs distintas, 5 fallos desde la IP A no bloquean el login desde la IP B (nivel usuario+IP); el test de paridad env ↔ `.env.example` falla si se borra una línea |
| AUD-05 | `make shell-db` → `\du` muestra el rol de la app sin `Superuser`; el backend funciona; `migrate` sigue pudiendo crear tablas |
| AUD-06 | `netstat -ano \| findstr :5432` (Windows) o `ss -ltn` (Linux) muestra `127.0.0.1:5432`, no `0.0.0.0:5432` |
| AUD-07 | En un host Linux, `make backend-test-int` pasa |
| AUD-08 | `node .claude/hooks/pruebas/correr.mjs` incluye casos para `nuke-v`, `db-reset`, `test-clean` y pasa; renombrar un target en el Makefile hace fallar el test |
| AUD-09 | Clonar en una carpeta nueva, seguir el README literalmente: `make ps` muestra todo sano |
| AUD-10 | Con dev levantado, `make test-up` y luego `make ps`: los contenedores de dev siguen intactos |
| AUD-11 | `docker inspect --format '{{.HostConfig.LogConfig}}' <contenedor>` muestra el driver y límites |
| AUD-12 | `docker compose pull && up -d` con `APP_VERSION=sha-<anterior>` vuelve a la versión previa en < 5 min |
| AUD-13 | Arrancar el backend sin `S3_BUCKET` falla al inicio con un mensaje claro |
| AUD-14 | Aparecen PRs de Dependabot; `grep -R "FROM .*:latest\|FROM [a-z/-]*:[a-z]*$"` no encuentra nada |
| AUD-15 | `curl -sI https://<dominio>/` muestra los headers; `curl -sI .../assets/<archivo>` muestra `immutable`; `curl -sI ... \| grep -i server` no muestra versión |
| AUD-16 | Un request genera una línea JSON con `requestId`; el monitor externo envía un aviso al detener `web` |
| AUD-17 | En una base vacía, el comando crea un AS; correrlo otra vez no crea otro |
| AUD-18 | Romper un E2E en una rama hace fallar la CI |
| AUD-19 | Check de links en verde; seguir SETUP de cero funciona |
| AUD-20 | `make migrate-create` sin `name` falla con mensaje claro; `make -n prod-up` sin `.env.prod` falla antes de llamar a compose |
| AUD-21 | `node -v` en CI, Docker y host coinciden con `.nvmrc` |

---

## 22. Final Assessment

**Diagnóstico.** El proyecto está **bien configurado para desarrollar** y **no está listo para producción**.
La diferencia no es de calidad de código ni de herramientas: es de **operación**. Lo que falta —backups,
HTTPS, despliegue versionado, logs, alertas, runbooks— es precisamente la parte de DevOps que no se ve
mientras todo funciona en la notebook.

Lo bueno: la base es sólida y está pensada (se nota en los comentarios: casi cada línea rara explica por qué
existe). La mayoría de las correcciones son **pequeñas y locales**; no hace falta rediseñar nada ni adoptar
Kubernetes, Terraform o un stack de observabilidad para llegar a un nivel profesional.

**Limitaciones de esta auditoría** (repetidas para que no se pierdan):
- No pude ejecutar Docker: nada de lo de Compose está verificado **en ejecución**.
- No leí los `.env` locales (política del proyecto) ni accedí a GitHub o AWS.
- No ejecuté los E2E del frontend (sin navegadores ni dependencias en el host). Los tests del backend sí
  (§2.1 y §2.3).
- El código de negocio no fue auditado: esta auditoría no reemplaza una revisión de seguridad de la aplicación
  (autorización por endpoint, validaciones de dominio, etc.).

**Próximos pasos inmediatos:**
1. Leer §6 y decidir con el equipo AUD-03 (qué rama es "la estable").
2. Hacer la Fase 0 (§20) como primer bloque de práctica guiada (§27).
3. Escribir el ADR de TLS y el de entrega continua (ADR-017).
4. Actualizar `docs/seguimiento/devops/backlog-devops.md` con los `AUD-nn` aceptados.

---

## 23. Anexo A — DevOps Maturity Assessment y benchmark de calidad

Escala: **1** inexistente · **2** inicial/ad hoc · **3** definido pero incompleto · **4** sólido y automatizado ·
**5** ejemplar. Medido **para la escala del proyecto** (no contra una empresa grande).

| Área | Puntaje | Fundamento |
| --- | :-: | --- |
| Automatización del ciclo de desarrollo | **4** | Makefile completo, `verificar.mjs`, harness con hooks; falta que la CI lo refleje |
| Consistencia entre entornos | **3** | Compose base + overrides es el patrón correcto; colisión de proyecto, Node y Postgres distintos |
| Reproducibilidad de builds | **2.5** | Lockfiles + `npm ci` (bien); imágenes flotantes, build en el servidor, sin multi-arch |
| Calidad y confiabilidad de CI/CD | **2** | CI bien escrita pero con triggers que dejan el Nivel 2 inalcanzable; CD inexistente |
| Automatización de validaciones | **3** | Lint binario, OpenAPI, unit; faltan E2E, fronteras y compose en CI |
| Gestión de configuración | **3.5** | Validación excelente; documentación incompleta de variables |
| Seguridad de infraestructura y dependencias | **2.5** | Buenas separaciones de credenciales; sin TLS, superusuario, puertos abiertos, sin Dependabot |
| Gestión de secretos | **3** | Nada en git, `.dockerignore` correcto, credenciales separadas; archivos planos en el host (aceptado por ADR) |
| Observabilidad | **1.5** | Logs de texto y un health; nada más |
| Estrategia de testing | **3.5** | Unit + integración con DB real + E2E con mocks + contrato: muy buena pirámide; la CI no la aprovecha |
| Gestión de errores (startup/runtime) | **4** | Fail fast, filtro global de excepciones, health sin filtrar detalles |
| Recuperación ante fallos | **1.5** | Restart policies y apagado ordenado; sin backup prod ni runbooks |
| Documentación operativa | **2** | Mucha documentación de desarrollo; casi nada de operación |
| Onboarding | **3.5** | SETUP muy completo y `make dev-env`; README raíz roto, deriva en el README de Docker |
| Mantenimiento y troubleshooting | **3** | Troubleshooting real documentado; sin logs estructurados |
| Evolución sin regresiones | **3** | Buena base de tests y ADRs; gates que no corren |

**Benchmark de tres dimensiones por área (10.9):**

| Área | Correctness | Engineering Quality | Operational Maturity |
| --- | --- | --- | --- |
| Compose / contenedores | Alta en dev, sin probar en prod | Alta | Baja |
| Makefile / tooling | Alta (con detalles) | Alta | Media |
| Scripts de shell | Alta | Alta | Media (sin alertas) |
| CI | Media (triggers) | Alta | Baja (no protege el flujo real) |
| Configuración / secretos | Media (variables fantasma/no documentadas) | Alta | Media |
| Nginx | Alta en lo que hace | Media | Baja (sin TLS/headers) |
| Backups | Alta en dev | Alta | Muy baja en prod |
| Documentación | Media (deriva) | Alta | Baja (sin runbooks) |

> Observación de criterio: casi todas las áreas tienen **Engineering Quality alta y Operational Maturity
> baja**. Es el perfil típico de un equipo que diseña bien pero todavía no operó un sistema en producción. No
> se arregla con más diseño: se arregla **operando** (desplegando, restaurando, rompiendo a propósito).

---

## 24. Anexo B — Propuesta de evolución profesional

### Qué mantendría exactamente como está
- La estructura base + overrides de Compose y los perfiles.
- La validación de entorno y su estilo de mensajes.
- La separación de credenciales de storage y los scripts de SeaweedFS/backup.
- El lint binario y la validación del contrato OpenAPI.
- La cultura de ADR + backlog, y el criterio de comentar el **porqué**.
- Una sola EC2 con Compose (ADR-009): es la decisión correcta para esta escala.

### Qué corregiría inmediatamente
AUD-03, AUD-09, AUD-04, AUD-06, AUD-08, AUD-10 (Fase 0).

### Qué refactorizaría
- El modelo de despliegue: de `build:` en el servidor a `image:` versionadas (AUD-12).
- El `seed` del entorno de test (eliminarlo; AUD-10).
- La lista de pasos de verificación: un único lugar que usen la CI y `verificar.mjs` (AUD-18).

### Qué simplificaría
- Quitar `STORAGE_DRIVER=local` (YAGNI, AUD-13).
- Quitar el `-include .env.dev` del Makefile (AUD-20).
- Unificar la documentación de Docker: el README de `infrastructure/docker/` repite mucho de `SETUP.md`;
  dejar SETUP para "cómo trabajar" y el README de Docker para "referencia de la infraestructura", con links
  cruzados en vez de duplicación (*Single Source of Truth*).

### Qué estandarizaría
- Versiones (Node en `.nvmrc`, Postgres en un solo `ARG` usado también por los tests).
- Pinning de imágenes (versión menor + digest en producción).
- Formato (`.editorconfig` + Prettier en todo el repo).
- Publicación de puertos en `127.0.0.1` por defecto.

### Qué automatizaría
- Dependabot; `docker compose config` en CI; E2E en CI; check de links; test de paridad de variables;
  backup + verificación + heartbeat; build multi-arch y publicación de imágenes.

### Qué mecanismos agregaría
- Runbooks (deploy, restore, incidente, rotación de secretos).
- Comando de primer admin.
- Monitor externo y 3 alertas (caída, backup, disco/certificado).

### Patrones/convenciones que adoptaría (y qué problema resuelven)
| Patrón | Problema que resuelve acá |
| --- | --- |
| Artefactos inmutables + tag por SHA | Rollback y "lo probado es lo desplegado" |
| Expand/contract en migraciones | Poder volver atrás la app sin romper el esquema |
| Dead man's switch para jobs programados | Enterarse de que un backup **no** ocurrió |
| Fail fast en configuración (ya existe) — extenderlo a storage | Errores en el arranque, no en producción |
| Runbook como código (pasos copiables + verificación) | Operar sin conocimiento tribal |

### Qué tecnologías evitaría (por ahora)
- **Kubernetes/ECS**: no hay requerimiento de escala ni HA que lo justifique (ADR-009 lo argumenta bien).
- **Stack Prometheus/Grafana/Loki** propio: más infraestructura para mantener que la aplicación misma.
- **Vault**: Secrets Manager/SSM alcanzan cuando llegue el momento.
- **Terraform completo antes del primer despliegue manual estable**: primero entender cada pieza a mano y
  documentarla; después codificarla (el backlog ya lo plantea así: bien).

### Baseline · Professional · Advanced

| Nivel | Contenido |
| --- | --- |
| **Baseline** (mínimo aceptable para producción) | CI que corre en el flujo real; TLS; backups diarios con retención y restauración probada; variables de seguridad documentadas y correctas; rotación de logs; primer admin; monitor externo; runbooks básicos; Security Group mínimo |
| **Professional** (proyecto sólido) | Imágenes versionadas en registro + rollback; rol de DB de aplicación; Dependabot + pinning; E2E y fronteras en CI; Nginx endurecido; logs JSON con request id; error tracking; paridad de versiones; documentación sin deriva |
| **Advanced** (si crecen las necesidades) | Terraform de la cuenta; Secrets Manager/SSM; CloudWatch Agent con dashboards; snapshots EBS automatizados; staging separado; escaneo de imágenes (Trivy) en CI; firma de imágenes |

---

## 25. Anexo C — Roadmap de aprendizaje

Ordenado por **dependencias conceptuales** (no por severidad). Cada módulo dice qué hallazgos te va a permitir
resolver solo.

```mermaid
flowchart TD
  M0["M0 · Linux, procesos y shell"] --> M1["M1 · Imágenes Docker"]
  M1 --> M2["M2 · Docker Compose"]
  M0 --> M3["M3 · Configuración y secretos"]
  M2 --> M4["M4 · Redes, proxies y TLS"]
  M3 --> M4
  M2 --> M5["M5 · Datos: Postgres, roles, backups"]
  M1 --> M6["M6 · CI con GitHub Actions"]
  M6 --> M7["M7 · Entrega continua y releases"]
  M5 --> M7
  M4 --> M8["M8 · Observabilidad y operación"]
  M7 --> M8
  M4 --> M9["M9 · Seguridad y threat modeling"]
  M5 --> M9
```

| Módulo | Fundamentos (primero) | Práctica en este repo | Hallazgos que vas a poder resolver |
| --- | --- | --- | --- |
| **M0** Linux, procesos, shell | Procesos, PID 1, señales (SIGTERM/SIGKILL), códigos de salida, permisos y `umask`, `set -eu`, quoting | Leer `backup.sh`, `start.sh`, `backup-entrypoint.sh` y explicar cada línea | AUD-20, base de AUD-01 |
| **M1** Imágenes Docker | Capas, caché, multi-stage, `USER`, tags vs digests, contexto de build y `.dockerignore`, multi-arch | `backend/Dockerfile` | AUD-14, AUD-23 |
| **M2** Docker Compose | Proyecto, servicios, redes, volúmenes (named vs anónimos vs bind), perfiles, healthchecks, `depends_on`, overrides, interpolación | Los 4 compose y el Makefile | AUD-06, AUD-07, AUD-10, AUD-11 |
| **M3** Configuración y secretos | Twelve-Factor III, `--env-file` vs `env_file`, validación al arranque, secretos en archivos vs gestores | `env.validation.ts`, `.env.example` | AUD-04, AUD-13 |
| **M4** Redes, proxies y TLS | Puertos e interfaces, reverse proxy, `X-Forwarded-For`, `trust proxy`, TLS y certificados, cookies (`Secure`, `SameSite`, `Path`), headers de seguridad | `nginx.*.conf`, `main.ts`, `refresh-cookie.options.ts` | AUD-02, AUD-04, AUD-15, AUD-26 |
| **M5** Datos | Roles y privilegios en Postgres, backup lógico vs físico, RPO/RTO, restauración, migraciones expand/contract | `postgres/`, `prisma/migrations` | AUD-01, AUD-05, AUD-30 |
| **M6** CI | Eventos y triggers, jobs/needs, concurrencia, caché, permisos del token, pinning, required checks | `ci.yaml`, ADR-010 | AUD-03, AUD-18, AUD-22 |
| **M7** Entrega continua | Registros (GHCR), versionado de imágenes, buildx multi-arch, despliegue y rollback, gestión de dependencias | Diseñar ADR-017 | AUD-12, AUD-14 |
| **M8** Observabilidad y operación | Logs estructurados, rotación, métricas básicas, alertas, runbooks, postmortems | `main.ts`, compose de prod | AUD-11, AUD-16, AUD-17 |
| **M9** Seguridad | Threat modeling (activos, límites de confianza, vectores), mínimo privilegio, defensa en profundidad, supply chain | §14 de este informe | AUD-05, AUD-06, AUD-07, revisión general |

**Qué podés dejar para más adelante:** Terraform, Kubernetes, service mesh, trazas distribuidas, Secrets
Manager. Son valiosos, pero no tienen problemas reales de este proyecto que los motiven todavía.

**Recursos (oficiales, en orden de uso):** Docker docs (*Get started*, *Compose file reference*, *Build best
practices*); The Twelve-Factor App (12factor.net); PostgreSQL docs cap. "Database Roles" y "Backup and Restore";
Nginx docs (`ngx_http_core_module`, `ngx_http_headers_module`); GitHub Actions docs (*Workflow syntax*,
*Security hardening*); OWASP Cheat Sheets (*Docker Security*, *Session Management*, *HTTP Headers*); Google SRE
Book, cap. "Monitoring Distributed Systems" (los conceptos aplican a escala chica).

---

## 26. Anexo D — Ejercicios prácticos

Progresivos. **Intentá cada uno antes de mirar el hallazgo relacionado.** Cuando termines, la pregunta de
control es la que vamos a usar para ver si el concepto quedó.

| # | Nivel | Ejercicio | Pregunta de control |
| --- | --- | --- | --- |
| 1 | M0 | Explicá línea por línea por qué `backup.sh` **no** usa `pg_dump \| aws s3 cp -`. ¿Qué pasaría con un pipe? | ¿Cómo lo resolverías en Bash? ¿Y por qué acá no sirve? |
| 2 | M2 | Sin ejecutar nada: predecí qué contenedores existen después de `make dev-up` y luego `make test-up`. Después ejecutalo y compará | ¿Qué identifica a un contenedor para Compose? |
| 3 | M2 | Con `docker compose ... config`, encontrá el valor final de `DATABASE_URL` del backend en dev | ¿Quién interpola `${POSTGRES_USER}`: Compose o el contenedor? ¿Y `$${POSTGRES_USER}`? |
| 4 | M2/M9 | Desde otra máquina de tu red, intentá conectarte a tu Postgres de dev. Después aplicá el arreglo de AUD-06 y repetí | ¿Por qué SeaweedFS ya estaba protegido y el resto no? |
| 5 | M3 | Arrancá el backend sin `STORAGE_DRIVER` y subí un archivo. Explicá dónde y por qué falla | ¿Cómo se ve "fail fast" acá? |
| 6 | M4 | Levantá el stack de producción localmente y logueate por `http://<tu-ip-LAN>`. Mirá la cookie en DevTools | ¿Por qué en `localhost` funciona y en la IP no? |
| 7 | M4 | Hacé 5 logins fallidos por `http://localhost/api` y uno correcto desde otra IP con y sin `TRUST_PROXY` | ¿Qué IP ve Express en cada caso y por qué? |
| 8 | M5 | Hacé un backup manual (`make backup`), borrá una tabla en una base de prueba y restaurala | ¿Cuál es tu RTO real medido? |
| 9 | M6 | Abrí un PR a `develop` con un error de lint. ¿Corrió la CI? Aplicá AUD-03 y repetí | ¿Qué control existía "en el papel" y no en la práctica? |
| 10 | M6 | Agregá el job de E2E en una rama y hacelo fallar a propósito | ¿Qué artifact subirías para diagnosticar? |
| 11 | M7 | Escribí el borrador de ADR-017 (entrega continua) con alternativas y consecuencias | ¿Cómo hacés rollback si la migración ya corrió? |
| 12 | M8 | Simulá disco lleno con un contenedor que loguee sin parar (en una VM, no en tu notebook) y aplicá AUD-11 | ¿Por qué un disco lleno tira abajo Postgres? |
| 13 | M9 | Completá la tabla de §14.1 con un vector que yo no puse | ¿Qué control preventivo y qué control detectivo le corresponden? |
| 14 | Diagnóstico | Rompé a propósito el `.env.dev` (secretos JWT iguales) y diagnosticá solo con `make backend-logs` | ¿Por qué la app se niega a arrancar en vez de arrancar con un warning? |
| 15 | M3/M9 | Clasificá cada variable de `infrastructure/docker/.env.example` en *configuración*, *secreto* o *build*, y marcá qué servicio la necesita. Después compará con lo que recibe el backend (`docker inspect torneria-backend --format '{{json .Config.Env}}'`, **sin pegar los valores en ningún lado**) | ¿Qué variables recibe el backend sin necesitarlas, y qué ganaría alguien que lea su entorno? (AUD-40) |
| 16 | M3 | Escribí `scripts/check-env.mjs`: compara los **nombres** de un `.env` real con su `.example` y lista lo que falta y lo que sobra, sin imprimir valores | ¿Por qué un script que imprime valores sería un problema aunque corra solo en tu máquina? |
| 17 | M3/M4 | Poné en un `.env` de prueba una contraseña de Postgres con `@` y levantá el backend | ¿Dónde se rompe y por qué? ¿Validar o codificar? (AUD-40, punto 4) |

---

## 27. Anexo E — Cómo seguimos trabajando (mentoría)

**Modo de trabajo propuesto** (alineado con cómo ya pediste trabajar el backlog de ingeniería):

1. Elegís un hallazgo (sugerido: el orden de la Fase 0).
2. Antes de ver la solución, te hago una o dos preguntas sobre el concepto, ancladas en el escenario concreto
   del proyecto. Si te trabás tres veces seguidas, te doy una pista; si me pedís la respuesta, te la doy con
   el porqué.
3. Vos proponés el cambio y lo escribís. Yo lo reviso, señalo errores y casos borde.
4. Definimos juntos cómo verificarlo (§21) y lo verificás vos.
5. Cerramos con la "pregunta de control": lo damos por aprendido cuando podés explicar el problema, justificar
   la solución, decir su limitación y aplicarla a un caso parecido sin ayuda.
6. Actualizás el registro de abajo.

Respetando las reglas del proyecto: cada corrección va en su propia rama, con plan aprobado y paso a paso;
cambios de backend/frontend en HUs o tareas separadas; la documentación normativa (ADR, contrato, dominio) se
propone, no se edita sola; las migraciones las corrés vos.

### Registro de progreso

| ID | Decisión (aceptado / descartado / diferido) | Responsable | Rama / PR | Verificado | Concepto aprendido (sí/no) | Notas |
| --- | --- | --- | --- | --- | --- | --- |
| AUD-01 | | | | | | |
| AUD-02 | | | | | | |
| AUD-03 | Aceptado | Mateo Montovani | PR #2 (`4ddbc22`) | Sí (2026-12-10): el PR a `develop` disparó los 5 jobs, todos en verde; primera ejecución de `backend-integration` y `docker-build` | Pendiente (falta la pregunta de control) | Decisión del equipo: PRs livianos hacia `develop` con la CI obligatoria y sin aprobaciones. Flujo documentado en `CONTRIBUTING` (PR #4): a `develop` mergea el autor con la CI en verde; a `main` solo el PO o el Scrum Master. Falta la regla en GitHub (admin: `config-repo-pendiente.md`) y `workflow_dispatch`. |
| AUD-04 | Aceptado | Mateo Montovani | `fix/trust-proxy-env` | Sí (2026-12-10): login fallido por nginx registrado con la IP del host (`172.18.0.1`) en vez de la de nginx (`172.18.0.7`) | Sí (explicó el bloqueo de cuentas sin `TRUST_PROXY` y la falsificación de IP si se confía en todo el header) | Las 13 variables documentadas en `infrastructure/docker/.env.example`. Pendiente: test de paridad con `env.validation.ts` (con AUD-40) y tabla del README de Docker. |
| AUD-05 | | | | | | |
| AUD-06 | | | | | | |
| AUD-07 | | | | | | |
| AUD-08 | | | | | | |
| AUD-09 | Aceptado | Mateo Montovani | `docs/fix-descriptive-docs` (`ad1c0ae`) | Sí (2026-12-08) | | README en español, con inicio rápido `dev-env` → `dev-build`. |
| AUD-10 | Aceptado, con `name:` en los compose en lugar de `-p` | Mateo Montovani | `feature/DTC-283-compose-project-names` | Sí (2026-12-21): test levantado con dev corriendo; los 6 contenedores de dev conservaron su ID y los dos entornos respondieron 200. Producción: solo la configuración combinada (se levanta en DTC-286) | Sí (eligió `name:` y explicó por qué se comparan los ID y no los nombres) | El hallazgo no mencionaba dos choques más: el `container_name` de `migrate`, que era el mismo en los tres entornos, y el puerto 80. Pendiente: simplificar `seed` de test. |
| AUD-11 | Aceptado | Mateo Montovani | `feature/DTC-282-docker-log-rotation` | Sí (2026-12-21): en dev, `docker inspect` muestra `max-size=10m` y `max-file=5` en `backend`, `postgres` y `web`; la config combinada de producción lo muestra también en `migrate`. Falta verlo en el stack de producción levantado (DTC-286) | Sí (explicó qué pasa con los logs al recrear el contenedor, el riesgo de un límite chico y por qué el compose y no solo el daemon) | Límite en el compose base. El del daemon de la EC2, como red de seguridad, va en DTC-287. |
| AUD-12 | | | | | | |
| AUD-13 | | | | | | |
| AUD-14 | | | | | | |
| AUD-15 | | | | | | |
| AUD-16 | | | | | | |
| AUD-17 | | | | | | |
| AUD-18 | | | | | | |
| AUD-19 | | | | | | |
| AUD-20 | | | | | | |
| AUD-21 | | | | | | |
| AUD-22 | | | | | | |
| AUD-23 | | | | | | |
| AUD-24 | | | | | | |
| AUD-25 | | | | | | |
| AUD-26 | | | | | | |
| AUD-27 | | | | | | |
| AUD-28 | Aceptado | Mateo Montovani | — | Sí (2026-12-08) | | Backlog revisado ítem por ítem contra el código, renombrado a `devops/backlog-devops.md`; ADR de despliegue renumerado a ADR-017. |
| AUD-29 | | | | | | |
| AUD-30 | | | | | | |
| AUD-31 | | | | | | |
| AUD-32 | | | | | | |
| AUD-33 | | | | | | |
| AUD-34 | Aceptado | Mateo Montovani | `fix/factory-unaccent-restore` | Sí (2026-12-10): simulacro de restauración en dev, `pg_restore` sin errores y 77/77 índices | Pendiente (falta la pregunta de control) | Migración `20261211003350_fix_immutable_unaccent_search_path`. También se calificó el diccionario (`'public.unaccent'::regdictionary`), que tenía el mismo problema. Falta automatizar el simulacro (AUD-01). |
| AUD-35 | Aceptado | Mateo Montovani | — (clon local) + `SETUP.md` | Sí (2026-12-08): `verificar.mjs` completo en verde | | Las 5 migraciones con CRLF quedaron sin tocar a propósito (checksum de Prisma). Cada clon de Windows tiene que aplicarlo. |
| AUD-36 | | | | | | |
| AUD-37 | | | | | | |
| AUD-38 | | | | | | |
| AUD-39 | | | | | | |
| AUD-40 | | | | | | |
| AUD-41 | | | | | | |
| AUD-42 | | | | | | |
| AUD-43 | | | | | | |

---

## 28. Anexo F — Auditoría de la documentación

Escrito para quien es responsable de la documentación del proyecto. Responde: dónde está cada cosa, si la
estructura tiene sentido, qué está mal y qué falta.

### F.1 Mapa: dónde vive la documentación

| Lugar | Qué hay | Para quién | Tipo (según `.claude/rules/docs.md`) |
| --- | --- | --- | --- |
| `README.md` (raíz) | Inicio rápido (roto, AUD-09) | Cualquiera que llega al repo | Descriptiva |
| `docs/README.md` | Índice de toda la documentación | Equipo | Descriptiva |
| `docs/vision-general.md` | Propósito, alcance, actores, recorrido | Equipo, cátedra, cliente | Descriptiva |
| `docs/SETUP.md` | Entorno local, comandos, troubleshooting | Devs | Descriptiva |
| `docs/CONTRIBUTING.MD` | Ramas, commits, PRs, variables, ADRs | Devs | Normativa de proceso (no figura en la regla) |
| `docs/dominio/` (10 + 35 HU) | ERS: reglas, requisitos, CU, modelo, estados, RBAC, glosario, historias de usuario | Analistas, devs | **Normativa** |
| `docs/api-contract/` | Contrato por sprint (`API_CONTRACT_SPRINT_<n>.md`) + OpenAPI modular | Back y front | **Normativa** (con AUD-39) |
| `docs/decisiones/` (16) | ADRs | Equipo | **Normativa** |
| `docs/arquitectura/` (6) | Visión general, backend, frontend (+ 3 guías) | Devs | Descriptiva (con principios) |
| `docs/testing/` (2) | Pruebas back y front | Devs | Descriptiva |
| `docs/database/` (5) | Cambios y DER por sprint, migraciones con Prisma | Devs | Descriptiva (instantáneas por sprint) |
| `docs/funcionalidades/` (6), `docs/conceptos-transversales/` (1) | Explicación por área, enlazando al dominio | Equipo | Descriptiva |
| `docs/seguimiento/` (3 + 1 PDF) y `docs/seguimiento/devops/` (2) | Pendientes, inconsistencias, análisis SDD; en `devops/`, el backlog DevOps (lista de trabajo) y esta auditoría (referencia) | Equipo | Seguimiento (editable siempre) |
| `docs/plantillas/` (5) | Plantillas de ADR, funcionalidad, arquitectura, visión, flujo | Quien escribe docs | Referencia |
| `docs/prototipo/` | 3 versiones del prototipo HTML + `fuente/` (desactualizada según el `CLAUDE.md`) + `LEEME.md` | Front | Normativa de UI |
| `docs/rubros-desvios-contrato.md` | Desvíos de un módulo | Front | Seguimiento (mal ubicado: suelto en la raíz de `docs/`) |
| `infrastructure/docker/README.md` | Referencia de la infraestructura | DevOps, devs | Descriptiva (**en inglés**) |
| `backend/README.md`, `backend/test/README.md` | Comandos del back, convenciones de tests | Devs back | Descriptiva |
| `frontend/README.md`, `frontend/src/features/**/README.md` (6) | Primeros pasos, notas por feature | Devs front | Descriptiva |
| `.claude/CLAUDE.md`, `.claude/README.md`, `.claude/rules/` | Instrucciones de la IA y guía del harness para personas | IA, devs | Normativa de proceso |
| `.github/PULL_REQUEST_TEMPLATE.md` | Checklist de PR | Devs | Proceso |

Son **~130 documentos Markdown versionados** (sin contar el OpenAPI, el prototipo ni los planes del harness).

### F.2 Evaluación de la estructura

**Lo que está bien y conviene mantener:**
- La separación **normativa / descriptiva / seguimiento** (regla `docs.md`) es una idea de primer nivel: dice
  qué documento manda y cuál se adapta.
- `dominio/` numerado (`00-…` a `08-…`) con índice y convenciones; HU por sprint.
- `inconsistencias-documentales.md` con IDs (`DOC-nn`) y estado: es exactamente el mecanismo correcto.
- Plantillas para cada tipo de documento.
- Troubleshooting basado en problemas reales.

**Problemas de estructura:**

| # | Problema | Ejemplo | Propuesta |
| --- | --- | --- | --- |
| E1 | Idioma de carpetas mezclado | `decisiones/`, `dominio/`, `arquitectura/` frente a `api-contract/`, `database/`, `testing/`; y `docs/README.md` las enlaza con nombres en inglés (`architecture/`, `decisions/`, `domain/`) | Elegir uno (español, por la regla de idioma) y renombrar en un solo PR con todos los links; o documentar la excepción |
| E2 | Mayúsculas y espacios en nombres | `CONTRIBUTING.MD` (extensión en mayúsculas), `database/Prisma/`, `dominio/Matriz de permisos.md`, prototipos `… V3.1.html` frente a `… 3.2.html` | `kebab-case` en minúsculas; versiones del prototipo con un formato único (`v3.2`) |
| E3 | **Dos matrices de permisos** | `dominio/07-matriz-rbac.md` y `dominio/Matriz de permisos.md` (las dos actualizadas el 07/12) | Una sola fuente; la otra, eliminada o convertida en vista derivada |
| E4 | Documentación de base por sprint, sin "estado actual" | `cambios-bdd-sprint2.md`, `der-sprint-1-2.md`, `der-sprint-3.md`; `docs/README.md` todavía dice que el del Sprint 2 es "propuesta, sin aplicar" | Un `database/README.md` que diga que `schema.prisma` es la verdad y que los demás son históricos; un DER vigente |
| E5 | Documentos sueltos en la raíz de `docs/` | `rubros-desvios-contrato.md` | Moverlo a `seguimiento/` |
| E6 | Índices duplicados de ADRs | Tablas en `overview.md` y `backend.md`, con estados distintos (AUD-37) | `docs/decisiones/README.md` como único índice |
| E7 | Instrucciones de setup en cuatro lugares | `README.md`, `SETUP.md`, `infrastructure/docker/README.md`, `backend/README.md`, `frontend/README.md` | `SETUP.md` es el único "cómo arrancar"; el resto enlaza. El README de Docker queda como referencia de infraestructura |
| E8 | README de infraestructura en inglés | `infrastructure/docker/README.md` (y `PULL_REQUEST_TEMPLATE.md`) | Regla del proyecto: documentación en español. Traducir cuando se corrija AUD-19 |
| E9 | Binario en `docs/` | `seguimiento/propuesta-harness-backend.pdf` | Aceptable; conviene una versión Markdown si se va a mantener |
| E10 | Falta documentación operativa | No hay runbooks | `docs/operacion/` con: primer despliegue, restauración, rotación de secretos, incidente |

### F.3 Archivos importantes, uno por uno

| Archivo | Estado | Problemas concretos | Prioridad |
| --- | --- | --- | --- |
| `README.md` | ❌ Débil | No describe el proyecto; inicio rápido roto (AUD-09); comentario de plantilla; Swagger con `dev-up` (falso); no enlaza `docs/README.md`, `CONTRIBUTING` ni `.claude/README.md`; sin badge de CI | Alta: es la puerta de entrada |
| `docs/README.md` | ⚠️ | 4 links rotos (`glosario.md`, `openapi/`); "ADR-001 a ADR-014" (hay 16); nombres de carpetas en inglés; no menciona `testing/pruebas-frontend.md` en la fila de testing, ni los docs de base del Sprint 3; dice que el doc del Sprint 2 es "propuesta, sin aplicar"; no menciona `.claude/README.md` | Alta |
| `docs/CONTRIBUTING.MD` | ⚠️ | Patrón de ramas `<type>/-<desc>` (guion de más) que contradice `feature/DTC-<xx>-<slug>-<frontend|backend>` del `CLAUDE.md`; "Cada PR se utilizar al subir cambios a main" (redacción); exige PR con revisión, pero `develop` recibe pushes directos (ADR-010); declara el OpenAPI como fuente de verdad (AUD-39); no menciona el harness ni `verificar.mjs`; commits "en inglés", pero el *scope* varía (`back`/`backend`, `front`/`frontend`) | Alta |
| `docs/SETUP.md` | ✅ con deriva | Muy completo. Problemas: AUD-19 ítems 11–13; tabla de usuarios "Qué puede usar hoy" con datos del Sprint 1; falta sección Windows (CRLF, AUD-35; Git Bash y `make`; Node en el host para los hooks); falta la parte de producción de variables de seguridad (AUD-04) | Media |
| `infrastructure/docker/README.md` | ❌ Deriva alta | AUD-19 ítems 1–10; en inglés | Alta |
| `docs/arquitectura/overview.md` | ❌ Desactualizado | "Actualmente estamos en el sprint 2"; tabla de módulos con `employees` (no existe, es parte de `identity`) y sin `quoting`/`files`; tabla de ADRs con estados inventados (AUD-37); 2 links rotos; presenta como hechos el servicio Python, CloudWatch y Sentry | Alta |
| `docs/arquitectura/backend.md` | ⚠️ | Muy bueno en contenido. Problemas: dice que las migraciones las bloquea `settings.local.json` (es `settings.json` + el guardia); DA-04 y DA-07 ya están resueltas en el código y siguen como "pendientes"; tabla de ADRs hasta el 014; enlaza el contrato del Sprint 2 para auth (la regla dice "el contrato vigente"); 4 links rotos | Media |
| `docs/vision-general.md` | ⚠️ | 3 links rotos | Baja |
| `docs/dominio/08-glosario.md` | ❌ | 24 links rotos (se movió desde `docs/` sin ajustar rutas); no tiene la correspondencia español→inglés que pide `backend.md` | Media |
| `backend/README.md` | ⚠️ | `npm run test:api` no existe; 2 links rotos; enseña `make migrate-deploy` como si fuera de producción | Baja |
| `backend/test/README.md` | ⚠️ | Habla de desvíos "del OpenAPI" (AUD-39) | Baja |
| `frontend/README.md` | ⚠️ | Node 20+ (CI/Docker usan 22); `npm install` en vez de `npm ci`; "tres capas" cuando `src/` tiene además `api-contract/`, `domain/`, `styles/`, `assets/`; enlaza la arquitectura general en vez de `arquitectura/frontend.md` | Baja |
| `docs/seguimiento/devops/backlog-devops.md` | ✅ | Revisado ítem por ítem y actualizado el 2026-12-08: 6 ítems marcados como hechos, 2 descartados, 3 textos corregidos, 1 prioridad subida y una sección 10 con los hallazgos de esta auditoría | — |
| `docs/seguimiento/inconsistencias-documentales.md` | ✅ | Bien llevado. Detalle: DOC-23 existe pero no está en la tabla de resumen | Baja |
| `.github/PULL_REQUEST_TEMPLATE.md` | ⚠️ | Ruta `docs/openapi/`; no pide `verificar.mjs` ni actualizar docs descriptivas | Baja |
| `.claude/README.md` | ✅ | Guía del harness para personas, clara | — |

### F.4 Links rotos (AUD-36), agrupados por causa

| Causa | Archivos afectados | Corrección |
| --- | --- | --- |
| `uso-ORM-DB/Migrations.md` → se movió | `SETUP.md`, `vision-general.md`, `overview.md`, `backend/README.md` | `database/Prisma/Migrations.md` (con la ruta relativa de cada uno) |
| `openapi/openapi.yaml` → se movió | `docs/README.md` (×2), `vision-general.md`, `overview.md`, `backend.md` (×2), `testing/pruebas-backend.md`, `analisis-documentacion-sdd.md`, `backend/README.md` | `api-contract/openapi/openapi.yaml` |
| `glosario.md` → se movió a `dominio/08-glosario.md` | `docs/README.md` (×2), `vision-general.md`, `dominio/00-…`, `dominio/01-…`, `analisis-documentacion-sdd.md` | `dominio/08-glosario.md` |
| Links internos del glosario escritos como si estuviera en `docs/` | `dominio/08-glosario.md` (24) | Quitar el prefijo `dominio/` y cambiar `conceptos-transversales/` por `../conceptos-transversales/` |
| `.claude/rules/flujo-hu-backend.md` → pasó a `.claude/plans/_historico/` | `backend.md` (×2), `analisis-documentacion-sdd.md` | Enlazar las skills `implementar-hu-*` (lo vigente) |
| Ruta relativa equivocada | `database/Prisma/Migrations.md` → `../decisiones/…` | `../../decisiones/…` |
| Anclas que no existen | `funcionalidades/ordenes-de-trabajo.md`, `inconsistencias-documentales.md` | Actualizar al título actual |

El script que usé está en el scratchpad de la sesión; si querés incorporarlo, la forma correcta es
`scripts/check-links.mjs` + un paso en CI (y sumarlo a `verificar.mjs`).

### F.5 Inconsistencias nuevas (para registrar en `inconsistencias-documentales.md`)

Las ya registradas (DOC-01 a DOC-23) no se repiten. Propuestas de registro, con la numeración que sigue:

| ID propuesto | Inconsistencia | Lado A | Lado B |
| --- | --- | --- | --- |
| DOC-24 | Dueño de la tabla `part` | ADR-014 y el código: `customers` | ADR-015: "una tabla de `quoting`" |
| DOC-25 | Modelo de sesión y RBAC | ADR-005: JWT sin estado, RBAC por roles sin permisos granulares | Código y contrato: sesiones de servidor, refresh rotativo, RBAC por permisos |
| DOC-26 | Fuente de verdad del contrato | `CONTRIBUTING.MD`, `backend/test/README.md`: el OpenAPI | `CLAUDE.md`, `rules/docs.md`: el contrato Markdown vigente |
| DOC-27 | Patrón de nombres de rama | `CONTRIBUTING.MD`: `<type>/-<desc>` | `CLAUDE.md`: `feature/DTC-<xx>-<slug>-<frontend\|backend>` |
| DOC-28 | Proceso de PR | `CONTRIBUTING.MD`: PR con revisión hacia `main` | ADR-010 y la práctica: push directo a `develop`; `main` sin cambios desde 2026-08-20 |
| DOC-29 | Estado de `identity` | ADR-014: "sin implementar" | Código: implementado |
| DOC-30 | Decisiones pendientes ya resueltas | `backend.md` DA-04 (guards) y DA-07 (fronteras con ESLint) | Código: guards y `PermissionsGuard` implementados; fronteras controladas por `fronteras.mjs` |
| DOC-31 | Dos matrices de permisos | `dominio/07-matriz-rbac.md` | `dominio/Matriz de permisos.md` |
| DOC-32 | Variables de entorno de seguridad | `CONTRIBUTING.MD` (toda variable va al `.env.example`) | 13 variables solo en `env.validation.ts` (AUD-04) |

### F.6 Qué falta escribir

| Documento | Para qué | Prioridad |
| --- | --- | --- |
| Runbook de primer despliegue | Pasos para EC2, variables, primer admin (AUD-17), verificación | Alta (antes del deploy) |
| Runbook de backup y restauración | Cómo restaurar, cómo verificar, RTO medido (AUD-01, AUD-34) | Alta |
| `docs/decisiones/README.md` | Índice único de ADRs con estado | Media |
| ADRs del Anexo G | Decisiones implementadas sin registro | Media |
| Glosario español→inglés | Pedido por `backend.md` (riesgo R-04) | Media |
| `database/README.md` | Qué es vigente y qué histórico | Baja |
| Sección Windows en `SETUP.md` | CRLF, Git Bash, Node en el host | Media |

### F.7 Cómo evitar que vuelva a pasar

1. **Check de links en CI** (y en `verificar.mjs`): la deriva de rutas es la causa más frecuente.
2. **Una sola fuente por tema**, y el resto enlaza (*Single Source of Truth*): setup en `SETUP.md`, ADRs en su
   índice, permisos en una matriz.
3. La regla `docs.md` ya dice "la descriptiva se actualiza en la misma HU": sumarlo a la **plantilla de PR**
   como casilla.
4. Revisión trimestral corta de `docs/README.md` y del backlog (15 minutos, con dueño fijo).

---

## 29. Anexo G — ADRs: estado, contradicciones y decisiones sin documentar

### G.1 Estado de cada ADR frente a la realidad

| ADR | Tema | Estado registrado | Realidad (código, 2026-12-08) | Acción propuesta |
| --- | --- | --- | --- | --- |
| 001 | NestJS | Decisión pendiente | En uso (NestJS 11) | **Aceptar** |
| 002 | PostgreSQL | Recomendado | En uso (16) | **Aceptar** |
| 003 | Prisma | Decisión pendiente | En uso (Prisma 7 con driver adapter `pg` y cliente generado en `src/generated`) | **Aceptar** y sumar una nota sobre Prisma 7 (adaptador, cliente generado, `prisma.config.ts`) |
| 004 | PDF en Python | Recomendado | No implementado | Dejar "Propuesto" (honesto) o decidir antes del sprint que lo necesite |
| 005 | Autenticación | Decisión pendiente | **Implementado distinto** | **Reemplazar** por un ADR nuevo (G.2, ítem 4) y marcar 005 "Reemplazado por ADR-0xx" |
| 006 | Stack frontend | Decisión pendiente | En uso (React 19, Vite 8, TanStack Query, RHF + Zod, Axios, React Router) | **Aceptar** |
| 007 | Correo | Orientación definida | No implementado | Sin cambios |
| 008 | WhatsApp | Orientación definida | No implementado | Sin cambios |
| 009 | Despliegue | Pendiente de aprobación | Parcial (Compose sí; TLS, CloudWatch, Sentry y backups de prod no) | Aceptar la parte de Compose/EC2 y sacar a ADRs propios TLS, backups y CD (G.2) |
| 010 | CI | Aceptado | Implementado, pero el Nivel 2 es inalcanzable (AUD-03) | **Enmendar**: triggers y rama estable |
| 011 | Mocks MSW | Propuesta | En uso desde el Sprint 1 | **Aceptar** |
| 012 | E2E Playwright | Propuesta | En uso | **Aceptar** (y anotar que no corren en CI) |
| 013 | Hexágono por subsistema | Propuesta | En uso y controlado por hook | **Aceptar** y corregir las dos frases viejas (`CLAUDE.md`, ESLint) |
| 014 | Subsistemas | Propuesta | En uso | **Aceptar** y actualizar la columna "Estado" |
| 015 | Archivos de cotización | Aceptada | En implementación | **Corregir** `part` → `customers` (DOC-24) |
| 016 | Tabla de estados | Propuesta | **Implementado** (migración `status_table`, `minimal.sql`) | **Aceptar** |

**Concepto para aprender acá:** los ADRs no se editan para cambiar la decisión, se **reemplazan**. Un ADR
aceptado queda como registro histórico; si la decisión cambia, se escribe uno nuevo que dice "reemplaza a
ADR-005" y el viejo pasa a "Reemplazado por…". Así se conserva el *por qué* de cada etapa.

### G.2 Decisiones tomadas (o necesarias) sin ADR

Numeración sugerida a partir del 017 (el 017 ya lo usa AUD-12 para la entrega continua). Ordenadas por
prioridad.

| # | ADR propuesto | Qué decide | Por qué hace falta | Evidencia | Prioridad |
| --- | --- | --- | --- | --- | --- |
| 1 | **ADR-017 · Entrega continua y despliegue** | Registro (GHCR), tags por SHA, build arm64, despliegue por `pull`, backup previo, rollback, migraciones *expand/contract* | Hoy se construye en el servidor y no hay vuelta atrás | AUD-12 | Alta (antes del deploy) |
| 2 | **ADR-018 · Terminación TLS / proxy de borde** | Nginx + Certbot, Caddy, ALB o Cloudflare | La cookie `Secure` lo exige; es infraestructura nueva | AUD-02 | Alta (antes del deploy) |
| 3 | **ADR-019 · Backups y recuperación** | `pg_dump` diario a S3, retención ≥ 15 copias, adjuntos (versionado S3), simulacro, alertas | Resuelve DOC-02 (RNF14 vs ADR-009) y AUD-01/AUD-34 | `docker-compose.dev.yaml` (`backup`), RNF14 | Alta |
| 4 | **ADR-020 · Sesión, autenticación y autorización** (reemplaza a ADR-005) | Sesiones de servidor + JWT corto con `sid`; refresh rotativo por familia en cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth`; inactividad; bloqueo progresivo usuario+IP y usuario; RBAC **por permisos** en tablas; `TRUST_PROXY` | La implementación contradice al ADR vigente; las decisiones están dispersas en el contrato (D-04, D-45…) | `identity/`, `refresh-cookie.options.ts`, `env.validation.ts` | Alta |
| 5 | **ADR-021 · Fuente de verdad del contrato de la API** | Markdown por sprint vs OpenAPI; cómo se mantiene el otro | Dos documentos dicen ser la verdad | AUD-39 | Alta |
| 6 | **ADR-022 · Flujo de ramas, revisión y rama estable** | `develop`/`main`, PRs, checks obligatorios, nombres de rama | CONTRIBUTING, CLAUDE.md, ADR-010 y la práctica no coinciden | DOC-27, DOC-28, AUD-03 | Media |
| 7 | **ADR-023 · Harness de IA y verificación** | Claude Code con hooks como parte del flujo; `verificar.mjs` como única verificación; qué no hace la IA (migraciones, commits); paso a paso con aprobación | Cambia cómo trabaja todo el equipo y quién es responsable de qué; hoy solo está en `.claude/` | `.claude/README.md`, `scripts/` | Media |
| 8 | **ADR-024 · Almacenamiento de objetos** | SeaweedFS como S3 local (y por qué no MinIO); buckets separados (archivos, subidas, backups); credencial por servicio; subida directa con URL firmada; expiración de subidas | Parte está en ADR-015; el resto (emulador, buckets, credenciales) no | `seaweed/`, `.env.storage.example` | Baja |
| — | Enmienda de ADR-013 | Fronteras controladas por `fronteras.mjs` (resuelve DA-07 de `backend.md`) | El ADR dice ESLint | `.claude/hooks/fronteras.mjs` | Baja |
| — | Nota en `backend.md` (o ADR chico) | Collation: orden por bytes en Alpine; decidir si se quiere ICU | AUD-30 | Prueba en vivo | Baja |
| — | Nota en ADR de pruebas o en `pruebas-backend.md` | Testcontainers dentro del contenedor con `docker.sock` y su riesgo | AUD-07 | `docker-compose.dev.yaml` | Baja |

Las "decisiones pendientes" DA-01 a DA-08 de `backend.md` siguen siendo el lugar correcto para lo **no**
decidido. Revisión rápida: DA-04 y DA-07 están resueltas en el código (registrarlas); DA-01, DA-02 y DA-06 siguen
abiertas y son de dominio; DA-03, DA-05 y DA-08 conviene revisarlas con quien las escribió.

> Todo esto es documentación **normativa**: según la regla del proyecto, lo propone quien lo detecta y lo
> decide el equipo. No edité ningún ADR.

---

## 30. Anexo H — Los scripts de `scripts/`: qué hacen, por qué y si están bien ahí

Los cuatro los creó **MateoCastro304** el 2026-11-23, en los commits del harness de IA
(`a46c66f feat(harness): closure and verification hooks` y `1e898c2 feat(harness): skill + templates + session
start`). Después los ajustaron Facundo (frontend, prototipo, E2E reintentados) y Montse (HUs con sub-número).

### I.1 Qué hace cada uno

| Script | Qué hace | Quién lo usa | Por qué existe |
| --- | --- | --- | --- |
| `scripts/verificar.mjs` | **La verificación oficial.** Backend (dentro del contenedor `backend`): `tsc` del código y de los tests, lint, formato, unitarios, integración y fronteras de arquitectura; `--rapido` saltea lint, formato e integración. Frontend (`--front`, en el host): lint, build y E2E contra los mocks. Si todo da verde, guarda una **marca** en `.claude/state/` con el hash de los cambios; si los archivos cambiaron durante la verificación, no la guarda. Al final lista lo que **no** verificó | Devs, la IA, el hook de cierre (`verificacion-pendiente.mjs`), las skills | Que "está verificado" sea un hecho comprobable (hay una marca con el hash exacto) y no una afirmación de la IA o de una persona |
| `scripts/init.mjs` | Diagnóstico al abrir una sesión de Claude Code (hook `SessionStart`): Docker arriba, contrato vigente, backend sano, migraciones al día, HUs en curso y áreas con cambios sin verificar. **Solo lee** | Hook de la IA | Que cada sesión arranque sabiendo el estado del entorno, en pocas líneas |
| `scripts/lib/docker.mjs` | El comando `docker compose` de desarrollo en un solo lugar (igual a `DC_DEV` del Makefile) y helpers para correr cosas dentro del backend y ver si está sano | `verificar.mjs`, `init.mjs` | No repetir los `-f` y `--env-file` en cada script |
| `scripts/lib/fuentes.mjs` | Resuelve los documentos "que cambian con cada sprint": el contrato vigente (el `API_CONTRACT_SPRINT_<n>` más alto), la ruta de una HU por número y el prototipo vigente (el HTML de versión más alta); además **busca texto** dentro del prototipo, que es enorme | Devs, la IA, agentes, skills | Que nada del harness nombre a mano "el contrato del Sprint 3": cuando aparezca el 4, todo lo encuentra solo |

### I.2 ¿Están bien hechos?

En general **sí**, y en varias cosas son mejores que lo habitual:
- No tienen dependencias (Node puro, `.mjs`): no hay `package.json` que mantener en la raíz.
- Tienen timeouts, devuelven códigos de salida correctos y separan lo que se verificó de lo que no.
- `verificar.mjs` detecta cambios **durante** la verificación (compara el hash antes y después). Es un detalle
  de alguien que pensó en las condiciones de carrera.
- `fuentes.mjs` elimina una fuente clásica de deriva documental (rutas fijas a "el sprint actual").

Lo que mejoraría:

| Problema | Detalle | Propuesta |
| --- | --- | --- |
| Acoplamiento invertido | `scripts/` (herramientas de todo el proyecto) importa de `.claude/hooks/lib/estado.mjs` (interno del harness de IA). Si mañana se quita o se cambia el harness, se rompe la verificación de las personas | Mover `estado.mjs` a `scripts/lib/` y que los hooks importen de ahí (la dependencia apunta de lo específico a lo general) |
| `init.mjs` es del harness, no del proyecto | Solo lo llama el hook `SessionStart` y su salida está pensada para la IA | Moverlo a `.claude/hooks/` (o dejarlo, documentando que es de la IA) |
| Duplicación con el Makefile | `ARGUMENTOS_COMPOSE` repite `DC_DEV` | Aceptable (está comentado en los dos lados); alternativa: que `verificar.mjs` llame a `make` |
| Asimetría back/front | El back se verifica en el contenedor; el front, en el host. El host del front puede tener `node_modules` vacío (AUD-27) y otra versión de Node (AUD-21) | Documentarlo o correr lint/build del front también en su contenedor, y dejar en el host solo los E2E |
| Chequeo de dependencias del front | Solo mira si existe la carpeta `node_modules` | Chequear `node_modules/.bin/eslint` (AUD-27) |
| CRLF | Falla con un mensaje de Prettier que no explica la causa (AUD-35) | Detectar `w/crlf` y explicarlo |
| La CI no los usa | La CI corre otros comandos (AUD-18) | Que la CI corra los mismos pasos (idealmente, el mismo módulo de pasos) |
| Formato | `verificar.mjs` usa tabs y comillas dobles; el resto, espacios y comillas simples | Prettier sobre `scripts/` (AUD-25) |

### I.3 ¿Están en el lugar correcto?

`scripts/` en la raíz es el lugar convencional para herramientas que **no son de una app** (ni del back ni del
front): bien. Lo discutible es la frontera con `.claude/`:
- `verificar.mjs`, `lib/docker.mjs` y `lib/fuentes.mjs` sirven a **personas y a la IA** → bien en `scripts/`.
- `init.mjs` sirve **solo a la IA** → encaja mejor en `.claude/hooks/`.
- `estado.mjs` (marcas de verificación) lo escribe `verificar.mjs` → debería estar en `scripts/lib/`.

**Concepto para llevarte:** la dirección de las dependencias importa también en el tooling. Lo general (verificar
el proyecto) no debería depender de lo particular (cómo trabaja un asistente de IA). Es la misma regla que
ADR-013 aplica al código: las dependencias apuntan hacia lo más estable.
