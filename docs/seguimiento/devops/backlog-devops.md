# Backlog DevOps — CI/CD, infraestructura, herramientas y calidad de código

Trabajo pendiente sobre el pipeline de entrega, las herramientas y la deuda de calidad de código detectada al configurar la CI. Las funcionalidades de negocio se siguen en Jira; esta lista es para trabajo de ingeniería que todavía no tiene ticket.

**Última actualización:** 2026-12-21 (AUD-10 y AUD-11 resueltos; los ítems que bloquean el despliegue tienen su subtarea en Jira, DTC-282 a DTC-289, dentro de [DTC-227](https://matumontovani.atlassian.net/browse/DTC-227)). Antes, 2026-12-10 (AUD-34, AUD-03 y AUD-04 resueltos; flujo de PRs en `CONTRIBUTING`; la revisión ítem por ítem contra el código, con la [auditoría DevOps](auditoria-devops.md), es del 2026-12-08). Al terminar un ítem, marcalo y agregá el commit o PR. Al empezar uno, poné tu nombre en **Responsable**. Pasá los ítems a Jira si el equipo prefiere seguirlos ahí.

Este backlog es **la lista de trabajo**: qué falta, con qué prioridad y quién lo hace. La [auditoría DevOps](auditoria-devops.md) es **la referencia**: el porqué, la evidencia y cómo resolver cada ítem. Los ítems que tienen un hallazgo de la auditoría lo citan como `AUD-nn`.

Los cambios de configuración del repo en GitHub (los hace un admin) están en [config-repo-pendiente.md](config-repo-pendiente.md).

Lo que falta del conversor de vistas previas para producción está en [conversor-pendiente.md](conversor-pendiente.md).

Prioridad: **P1** = bloquea algo u oculta problemas reales · **P2** = debería hacerse en este sprint · **P3** = mejora, cuando haya tiempo.

---

## 0. Preparación para producción (bloquea el primer despliegue en AWS)

Detectado al preparar el despliegue en EC2. Hacerlos en orden: cada uno es chico y se puede comprobar localmente.

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [x]  | P1  | **Evitar que el `Makefile` filtre variables de desarrollo a los comandos de producción.** `-include $(ENV_DEV)` + un `export` sin argumentos pone todos los valores de `.env.dev` en el entorno de _cada_ receta, y Compose da prioridad a las variables del shell sobre `--env-file`. Resultado: `make prod-*` interpola `${POSTGRES_USER}`/`${POSTGRES_PASSWORD}` con los valores de desarrollo. Comprobación: ejecutar `docker compose ... config` a través de Make y revisar `DATABASE_URL`. |       |
| [x]  | P1  | **Agregar `restart: unless-stopped` a `web`.** Sin eso, nginx no vuelve a levantarse cuando se reinicia el host, mientras que el backend y la base sí. |       |
| [x]  | P1  | **Apagado ordenado del backend.** Llamar a `app.enableShutdownHooks()` en `main.ts` (hoy `PrismaService.onModuleDestroy` nunca se ejecuta) y agregar `init: true` al servicio, para que Node no sea el PID 1 y `docker stop` no termine en SIGKILL a los 10 s. |       |
| [x]  | P1  | **Health check.** `/health/db` devuelve al cliente el mensaje de error crudo de la base de datos: registrarlo en el log y devolver solo el estado. Agregar a `backend` un `healthcheck` de compose que lo llame, y hacer que `web` dependa de `backend` con `condition: service_healthy`. |       |
| [x]  | P1  | **Rotar los logs de Docker.** Agregar `logging` (`json-file`, `max-size`, `max-file`) a todos los servicios mediante un ancla `x-logging`. Un disco lleno detiene PostgreSQL. (AUD-11, DTC-282) **Hecho el 2026-12-21** (rama `feature/DTC-282-docker-log-rotation`): `x-logging` en el compose base, con 10 MB × 5 archivos por contenedor para `backend`, `postgres`, `web` y `migrate`. Verificado en dev con `docker inspect`. El límite por defecto en el daemon de la EC2 va en DTC-287. | Mateo Montovani |
| [x]  | P2  | **Registrar `ValidationPipe` una sola vez.** `main.ts` lo registra de nuevo después de que `configureApp()` ya lo hizo. Verificado el 2026-12-08: solo lo registra `app.setup.ts`; `main.ts` llama a `configureApp()`. |       |
| [x]  | P2  | **Usar valores de ejemplo en `infrastructure/docker/.env.example`.** Tiene un secreto JWT con aspecto real, el mismo valor para ambos secretos, y no incluye `JWT_EXPIRATION` / `JWT_REFRESH_EXPIRATION`. Hecho: valores de ejemplo que pasan la validación, y `env.validation.ts` ahora exige que los dos secretos sean distintos. |       |
| [ ]  | P1  | **Levantar el stack de producción localmente** (DTC-286) (`make prod-build`) cuando estén hechos los ítems anteriores: todos los contenedores sanos, `migrate` terminado con código 0 y `http://localhost` sirviendo la aplicación. Avance (2026-12-08): las imágenes de producción del backend y del frontend construyen (también el backend para `linux/arm64`) y la imagen `web` sirve la SPA; falta levantar el stack completo. |       |

## 1. CI en verde y confiable

La CI está integrada en `develop`, pero el job `backend` está en rojo, por lo que los jobs del Nivel 2 (`backend-integration`, `docker-build`) **nunca llegaron a ejecutarse**. Hasta completar esta sección no es posible un PR a `main` en verde.

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [x]  | P1  | **Arreglar la compilación rota del backend:** `src/factory/domain/factory.ts` importa `../../shared/domain/cuit`, que no existe (`cuit.ts` está en `suppliers/domain/`). Verificado el 2026-10-15: `cuit.ts` ahora está en `shared/domain/` y `tsc` compila sin errores. |        |
| [x]  | P1  | **Corregir los errores de lint del backend** (`npm run lint` en `backend/`). Verificado el 2026-12-08: `npm run lint` (con `--max-warnings 0`) en verde en `ae8b158`. Incluye problemas reales: casos de uso de `customers` y `factory` que importan DTO HTTP (violación de capas), import sin usar de `prismaConfig` en `app.module.ts`, `@Transform` que llama a `.trim()` sobre valores que no son strings, `no-base-to-string` en los repositorios Prisma, `Object` en lugar de `object` en los filtros de excepciones. Corregido en `ce302fb`; confirmar que el job `backend` esté en verde en `develop` antes de marcarlo. |        |
| [x]  | P1  | **Formatear el backend** (`npm run format`, 41 archivos). Coordinarlo antes con el equipo: un único commit dedicado y anunciado, para evitar conflictos con las ramas abiertas. Hecho en `141d272`; `format:check` pasa. |        |
| [x]  | P1  | **Seguir la primera ejecución real del Nivel 2** cuando `backend` esté en verde: confirmar que Testcontainers inicia PostgreSQL en el runner y que ambas imágenes se construyen. Nunca se ejecutó: el Nivel 2 corre en PR a `main`, y `main` no recibe cambios desde el 2026-08-20 (AUD-03). **Hecho el 2026-12-10:** primera ejecución en el PR #2 (hacia `develop`), con los 5 jobs en verde, incluidos `backend-integration` y `docker-build`. |        |
| [ ]  | P1  | **Seleccionar las verificaciones obligatorias en `main`** (Settings → Branches): `frontend`, `backend`, `openapi-contract`, `backend-integration`, `docker-build`. Solo aparecen en la lista después de ejecutarse una vez en un PR. Avance (2026-12-10): los 5 ya corrieron (PR #2), así que ya se pueden elegir. Pedido a Castro en [config-repo-pendiente.md](config-repo-pendiente.md) (ítems 1 y 2), junto con la aprobación del PO o del Scrum Master para `main`. | Castro |
| [ ]  | P1  | **Ejecutar la CI también en los PR a `develop`** (`pull_request: branches: [develop, main]`). Hoy solo la disparan los pushes a `develop` y los PR a `main`, por lo que un PR hacia `develop` no recibe verificaciones. Relacionado: el equipo todavía tiene que definir la regla de revisión para `develop` (I-02). Subido de P2 a P1 el 2026-12-08: con `main` congelada, es el único camino para que la CI verifique antes del merge (AUD-03). **Hecho el 2026-12-10** (PR #2, `4ddbc22`). El equipo acordó PRs livianos hacia `develop` con la CI obligatoria y sin aprobaciones obligatorias; falta que un admin active la regla en GitHub ([config-repo-pendiente.md](config-repo-pendiente.md), ítem 1). |        |
| [x]  | P2  | **Cancelar ejecuciones reemplazadas solo en los PR**, no en `develop`. Con pushes directos, cancelar una ejecución deja ese commit sin resultado, y cuando `develop` se pone en rojo no se puede saber qué commit lo rompió. Cambiar a `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. (AUD-03) **Hecho el 2026-12-10** (PR #2, `4ddbc22`). |        |
| [ ]  | P2  | **Test de integración inestable: `quoting/list-quotation-requests.int.spec.ts`.** Visto el 2026-12-10: en la suite completa (`verificar.mjs`, 707 tests, unos 10 minutos en Windows) falla porque el `afterAll` (`clearQuotingTables` + `stopTestApp`) supera los 30 s del timeout de Jest. Corrido solo, pasan sus 27 tests. Con la integración ya en la CI, puede bloquear PRs sanos y acostumbrar al equipo a ignorar el rojo. Averiguar por qué la limpieza tarda tanto con carga antes de subir el timeout. Relacionado con AUD-42 (rendimiento). |        |
| [x]  | P2  | **Cerrar las pruebas de integración intencionalmente en rojo** (desvíos del backend respecto del contrato OpenAPI, ver `backend/test/README.md`). Bloquean cada publicación en `main`. Verificado el 2026-12-08: `npm run test:int:all` pasa completa (503 pruebas, ninguna en rojo). |        |

## 2. Robustez de la CI

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P2  | **Agregar Dependabot** (`.github/dependabot.yml`) para `github-actions`, para npm en `frontend/`, `backend/` y `tooling/openapi/`, y para `docker` (imágenes base de los Dockerfiles y archivos compose). Hoy nada avisa cuando una action o una dependencia tiene una corrección de seguridad. Configurar `target-branch: develop` mientras `main` esté congelada. (AUD-14) |       |
| [ ]  | P3  | **Fijar las actions de terceros a un SHA de commit** en lugar de un tag (`actions/checkout@<sha> # v7`). Los tags pueden moverse; los SHA no. Dependabot mantiene actualizados los SHA. (AUD-22) |       |
| [ ]  | P3  | **Cachear las capas Docker** en `docker-build` (Buildx + caché de GitHub Actions). Hoy cada PR reconstruye ambas imágenes desde cero. |       |
| [ ]  | P3  | **Agregar `workflow_dispatch`** para ejecutar la CI manualmente en cualquier rama. Quedó afuera del PR #2 (AUD-03), que cubrió solo los disparadores de PR. |       |
| [ ]  | P3  | **Agregar un badge de estado de la CI** a `README.md`. |       |
| [ ]  | P3  | **Eliminar los pasos de preparación duplicados** (checkout + setup-node repetidos en cada job) con una composite action, si el workflow sigue creciendo. |       |

## 3. Despliegue continuo (rama propia, ADR propio)

Definido a alto nivel en [ADR-009](../../decisiones/009-deploy-infrastructure.md) (paso 4). Necesita un ADR propio antes de implementarse: **ADR-017** (el número 011 ya lo usa el ADR de los mocks del frontend). Detalle en AUD-12.

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P2  | **Escribir ADR-017 — Despliegue continuo.** Decisiones: registro de contenedores (GHCR o ECR), etiquetado de imágenes (SHA del commit, sin `latest` en producción), qué dispara un despliegue (merge a `main`, tag, aprobación manual), cómo llega GitHub a EC2 (SSH o SSM), dónde se guardan los secretos, cómo se ejecutan las migraciones (`prisma migrate deploy` antes de que arranque el backend nuevo), estrategia de rollback. |       |
| [ ]  | P2  | **Construir y publicar las imágenes** desde el commit validado en `main`. Las imágenes deben ser `linux/arm64` (la instancia EC2 es una t4g). |       |
| [ ]  | P2  | **Cambiar el compose de producción de `build:` a `image:`** e incluir `nginx.prod.conf` en la imagen web, para que el servidor no necesite ni el código fuente ni el repositorio. Verificado el 2026-12-08: sin la config montada, la imagen `web` responde 404 en las rutas de la SPA (AUD-12, AUD-23). |       |
| [ ]  | P2  | **Desplegar en EC2** con `docker-compose.prod.yaml`, descargando las imágenes publicadas. |       |
| [ ]  | P3  | **Validar los archivos compose en la CI** con `docker compose config` (habría detectado, por ejemplo, una red usada por un servicio pero no definida en `networks:`). Puede usar los `.env.example` como archivo de entorno ficticio: así se validó localmente el 2026-12-08, con dev y prod válidos y el compose de test fallando porque exige `.env.test` (AUD-18, AUD-20). Sumar un control que falle si un servicio que se despliega no define `logging` (AUD-11). |       |

## 4. Frontend

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P2  | **Completar las pruebas.** Ya hay pruebas E2E con Playwright en `frontend/e2e/`, que corren contra los mocks de MSW (`npm run test:e2e:sprint1` y `test:e2e:sprint2`; ver `docs/testing/pruebas-frontend.md`). Falta: pruebas unitarias de la lógica suelta (Vitest + Testing Library es la opción habitual con Vite) y sumar las pruebas al job `frontend` de la CI. |       |
| [ ]  | P2  | **Agregar Prettier** (misma configuración que el backend) y `format:check` a la CI. Hoy el formato es inconsistente (punto y coma e indentación mezclados). Formatear en un único commit dedicado. |       |
| [ ]  | P2  | **Corregir bien las promesas flotantes** (`invalidateQueries`, `navigate`): decidir en cada caso si hacer `await`/devolver la promesa o marcarla con `void`. Devolver `invalidateQueries` desde `onSuccess` cambia el momento en que se resuelve la mutación. |       |
| [ ]  | P3  | **Revisar la dependencia `features/` → `app/providers`.** La configuración de lint la permite como excepción deliberada. La alternativa es mover `ToastContext` a `shared/` (existe una carpeta vacía `shared/components/feedback/` para eso). |       |
| [x]  | P3  | **Tipar `import.meta.env`** (`ImportMetaEnv` en un `vite-env.d.ts`), para que las variables `VITE_*` no sean `any`. Verificado el 2026-12-08: `frontend/src/vite-env.d.ts` declara `ImportMetaEnv`. |       |
| [ ]  | P3  | **Dividir el bundle.** El chunk principal supera los 500 kB; cargar las rutas de forma diferida. Sigue vigente el 2026-12-08: el build de producción avisa y el `index-*.js` pesa 741 KB sin comprimir. |       |

## 5. Deuda del backend y de herramientas

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P2  | **Declarar `dotenv` como dependencia.** `prisma.config.ts` importa `dotenv/config`, pero no está en `package.json`; funciona solo porque lo instala otro paquete. (AUD-23) |       |
| [ ]  | P3  | **Alinear las versiones de ESLint** (frontend en la 10, backend en la 9). |       |
| [x]  | P3  | **Corregir la descripción de `backend-test` en el `Makefile`** (dice pruebas de integración, ejecuta pruebas unitarias). Verificado el 2026-12-08: ahora dice "Runs backend unit tests". |       |
| [ ]  | P3  | **Quitar la dependencia de desarrollo sin uso `@eslint/eslintrc`** del backend (resto de la plantilla de Nest). |       |

## 6. Documentación

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| —    | —   | ~~**Traducir al inglés** (regla de `CONTRIBUTING`): `backend/test/README.md`, `docs/pendientes-sprint-1.md`, `docs/decisiones-clientes-fabricas.md`, `docs/inconsistencias-clientes-fabricas.md` (contenido y nombres de archivo).~~ **Descartado el 2026-12-08:** contradice la regla de idioma de [CONTRIBUTING](../../CONTRIBUTING.MD#idioma) (documentación en español), y tres de los cuatro archivos no existen ([DOC-09](../inconsistencias-documentales.md#doc-09--archivos-citados-que-no-existen)). |       |
| —    | —   | ~~**Actualizar `docs/pendientes-sprint-1.md`:** I-01 (sin CI) está resuelto por ADR-010; I-02 y B-17 están parcialmente atendidos.~~ **Descartado el 2026-12-08:** el archivo no existe; el seguimiento vigente está en [pendientes-actuales.md](../pendientes-actuales.md). |       |
| [x]  | P3  | **Limpiar `README.md`:** quitar el comentario sobrante de la plantilla («Section to paste into the repo's main README.md») y enlazar `CONTRIBUTING`. Además, el inicio rápido falla: copia solo `.env.dev` y `make dev-up` exige también `.env.storage.dev` (usar `make dev-env`) (AUD-09). **Hecho el 2026-12-08** (`ad1c0ae`): README en español, con descripción, inicio rápido `dev-env` → `dev-build` y links a la documentación. |       |
| [x]  | P3  | **Mencionar Node 22 en `SETUP.md`** para ejecutar las verificaciones fuera de Docker. Hoy dice "Node.js 20 o superior" (AUD-21). **Hecho el 2026-12-08** (`3c213b3`; también en `frontend/README.md`, `5e8761f`). Declarar la versión en el repo (`.nvmrc` o `engines`) sigue pendiente en AUD-21. |       |

## 7. Robustez de producción (antes de cargar datos reales)

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P2  | **Endurecer `nginx.prod.conf`:** `server_tokens off`, `client_max_body_size` (el valor por defecto de 1 MB rechazará las cargas con 413), gzip, caché larga para `/assets/` con hash y `no-cache` para `index.html`, encabezados de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`). HSTS solo después de HTTPS. Verificado el 2026-12-08 con `curl`: expone la versión de Nginx, sin headers de seguridad, sin gzip y sin caché (AUD-15). |       |
| [ ]  | P2  | **Fijar las versiones de las imágenes base** (`node`, `nginx`, `postgres`) a una versión menor o a un digest; Dependabot (sección 2) las mantiene actualizadas. (AUD-14) |       |
| [ ]  | P2  | **Logging estructurado del backend.** Elegir la biblioteca (logger de Nest, `nestjs-pino`, winston), escribir solo en stdout, agregar un id de solicitud y nunca registrar contraseñas, tokens ni encabezados `Authorization`. (AUD-16) |       |
| [ ]  | P1  | **Respaldos de la base de datos** (DTC-289). Son diarios, como pide RNF14 (≥ 15 copias); falta corregir ADR-009, que dice semanal. `pg_dump` programado con retención, luego copiado a S3; opcionalmente, snapshots de EBS. Probar una restauración antes de darlo por terminado. Avance (2026-12-08): existe el cron de backup a S3 en **desarrollo** (perfil `storage`); en producción no hay nada y el bucket no tiene retención (AUD-01). El simulacro de restauración falló el 2026-12-08 por AUD-34; corregido el 2026-12-10, ahora restaura completo. Falta que el simulacro sea periódico (idealmente en CI, contra una base efímera, después de `migrate deploy`). |       |

## 8. Entorno de desarrollo y orden del repositorio

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P3  | **Soporte de WebSocket en `nginx.dev.conf` (I-05).** `location /` necesita `proxy_http_version 1.1` y los encabezados `Upgrade` / `Connection`; de lo contrario, Vite HMR no funciona a través del puerto 80. (AUD-26) |       |
| [ ]  | P3  | **Revisar el montaje de `docker.sock` en `docker-compose.dev.yaml`.** Existe para que Testcontainers pueda ejecutarse dentro del contenedor del backend, pero le da a ese contenedor un acceso equivalente a root sobre el host. Alternativa: ejecutar las pruebas de integración desde el host y quitar el montaje y `docker-cli` de la imagen de desarrollo. Decisión del equipo. Además, `host.docker.internal` no resuelve en Docker Engine sobre Linux sin `extra_hosts` (AUD-07). |       |
| [ ]  | P3  | **Borrar las ramas remotas ya mergeadas (I-04)** y habilitar «Automatically delete head branches» en la configuración del repositorio. Avance (2026-12-08): las tres ramas sin mergear que nombraba este ítem ya no existen; quedan cinco remotas (`feat/proyectBackend`, `feature/DTC-53-client-catalog-frontend`, `feature/basic-config-frontend`, `feature/frontend-foundations`, `feature/openapi-tooling`), **todas mergeadas en `develop`**. Falta borrarlas y activar la opción (AUD-33). La opción ya se le pidió a Castro ([config-repo-pendiente.md](config-repo-pendiente.md), ítem 3, 2026-12-10). |       |
| [x]  | P2  | **Hacer commit de este backlog.** Verificado el 2026-12-08: está versionado. |       |

## 9. Infraestructura AWS

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [ ]  | P1  | **Configuración base de la cuenta** (DTC-287; la cuenta es de Castro): MFA en root y en el usuario IAM, presupuesto mensual con alertas (comprobar que no descuente los créditos), región elegida. |       |
| [ ]  | P1  | **Primer despliegue manual en EC2** (preparar la instancia: DTC-287) (t4g.small, Ubuntu 24.04 arm64, puerto 80 abierto solo a las IP del equipo hasta que haya autenticación y HTTPS). Registrar cada elección: se convierte en el código Terraform. |       |
| [ ]  | P2  | **Terraform** para lo creado manualmente, de modo que pueda recrearse en la cuenta del cliente. |       |
| [ ]  | P2  | **S3** para los archivos cargados y los respaldos (DTC-287) (en desarrollo se usa SeaweedFS como S3 local). |       |
| [ ]  | P2  | **Dominio y HTTPS** (DTC-288; el dominio todavía hay que comprarlo) antes de que el cliente cargue datos reales. Sin HTTPS, la cookie de sesión (`Secure`) no se guarda y la sesión se corta a los 15 minutos; decidirlo en un ADR (AUD-02). |       |
| [ ]  | P3  | **Agente de CloudWatch** para métricas del host y logs de los contenedores. |       |

## 10. Hallazgos de la auditoría DevOps (2026-12-08)

Lo que la [auditoría DevOps](auditoria-devops.md) encontró y no estaba en las secciones anteriores. Cada ítem cita su `AUD-nn`: ahí están la evidencia, el porqué y la solución propuesta. **La prioridad es la que sugiere la auditoría**: al tomar un ítem, confirmala o marcalo como descartado o diferido, con el motivo.

| Hecho | Pri | Ítem | Responsable |
| :--: | :-: | --- | --- |
| [x]  | P1  | **La restauración de un backup pierde el índice único de nombre de fábrica.** `immutable_unaccent` llama a `unaccent` sin esquema y `pg_restore` (que restaura con `search_path` vacío) no la encuentra. Migración nueva con `public.unaccent` y `REINDEX` (AUD-34). **Hecho el 2026-12-10** (rama `fix/factory-unaccent-restore`): migración `20261211003350_fix_immutable_unaccent_search_path`, con la función calificada (`public.unaccent`, diccionario `'public.unaccent'::regdictionary`), `search_path` fijo y `REINDEX`. Verificado con un simulacro de restauración en dev: `pg_restore` sin errores, 77 índices en la base original y en la restaurada, y `factory_customer_name_active_key` presente. Falta automatizar el simulacro (ver «Respaldos de la base de datos», sección 7). |       |
| [x]  | P1  | **CRLF en la copia de trabajo de Windows hace fallar `verificar.mjs`** (`format:check`) aunque el código está bien formateado. `git config core.autocrlf false` y reescribir los archivos; documentarlo en `SETUP.md` (AUD-35). **Hecho el 2026-12-08:** documentado en `SETUP.md` (§1, «En Windows: finales de línea», y §8). Las migraciones se excluyen a propósito (checksum de Prisma). Cada clon de Windows tiene que aplicarlo; que `verificar.mjs` detecte el CRLF y lo explique queda como mejora opcional del harness. |       |
| [x]  | P1  | **Documentar y fijar las variables de seguridad:** `TRUST_PROXY`, `COOKIE_*`, `SESSION_INACTIVITY_TTL`, `BCRYPT_COST` y `LOGIN_LOCK_*` no figuran en ningún `.env.example` ni documento. Sin `TRUST_PROXY`, el bloqueo de login cuenta la IP de Nginx (verificado) (AUD-04). **Hecho el 2026-12-10** (rama `fix/trust-proxy-env`): sección «Seguridad» en `infrastructure/docker/.env.example`, con `TRUST_PROXY=true` y las otras 12 comentadas con su valor por defecto. Verificado en dev: antes, un login fallido por `http://localhost` quedaba como `u:admin\|ip:::ffff:172.18.0.7` (nginx); después, como `u:admin\|ip:172.18.0.1` (el host). Cada `.env.dev` y el futuro `.env.prod` tienen que agregar `TRUST_PROXY=true`. Queda para después: el test que compara `env.validation.ts` con `.env.example` (lo suma AUD-40) y la tabla de variables del README de Docker. |       |
| [x]  | P1  | **Variables de entorno y secretos:** que cada contenedor reciba solo lo suyo (el backend recibe `POSTGRES_*` por `env_file`), chequeo de deriva entre `.env` reales y `.example`, validar contraseñas que van en URLs y secretos de producción como archivos (AUD-40, DTC-284). **Avance (2026-12-29, rama `feature/DTC-284-env-secrets-backend`, primer PR de dos):** `NODE_ENV` fijo en los compose de test y prod; `POSTGRES_PASSWORD`, `JWT_SECRET` y `JWT_REFRESH_SECRET` llegan en prod como archivos de Compose (`secrets/`, convención `_FILE`); el backend y `migrate` arman la `DATABASE_URL` con la contraseña encodeada (`backend/src/config/database-url.ts`), así que `@`, `/` y `$` ya no la rompen. Límite aceptado: `@nestjs/config` copia los valores validados a `process.env`. Falta (segundo PR): los dos chequeos de deriva (script `sh` en la EC2 antes del `up`, script en la CI entre `env.validation.ts` y `.env.example`) y el fail fast de almacenamiento en prod (AUD-13). Pendientes vistos: `backend/src/config/database.config.ts` es código muerto; para el DTC-287, el *hop limit* de IMDS en 2 para que el backend en Docker reciba las credenciales del IAM Role. **Hecho el 2026-12-31** (segundo PR, rama `feature/DTC-284-env-checks-backend`): `make prod-check-env` (`infrastructure/docker/check-env.sh`) corre la validación del backend en un contenedor descartable antes del `up`, con el entorno y los secretos de prod; `scripts/check-env-example.mjs` en la CI compara `env.validation.ts` con el `.env.example`; la validación informa cada causa una sola vez. Queda como pendiente: el `backend/.env.example` (para correr sin Docker) documenta 20 de las 34 variables y no lo revisa ningún chequeo. | Mateo Montovani |
| [ ]  | P1  | **Primer administrador en producción:** no hay forma documentada de crear el primer usuario AS en una base nueva (AUD-17, DTC-285). |       |
| [x]  | P2  | **`STORAGE_DRIVER=local` está documentado pero no existe** (el backend arranca y falla al primer archivo); `S3_ENDPOINT` no se usa (AUD-13). **Hecho el 2026-12-31** (DTC-284, rama `feature/DTC-284-env-checks-backend`): en producción, sin `STORAGE_DRIVER=s3` el backend no arranca; se sacó la opción `local` y la advertencia de la factory. `S3_ENDPOINT` ya se usaba (cliente interno del backend, `s3-client.factory.ts`): esa parte del hallazgo estaba resuelta. | Mateo Montovani |
| [ ]  | P2  | **El backend se conecta a Postgres como superusuario:** separar el rol de la aplicación del dueño del esquema (AUD-05). |       |
| [ ]  | P2  | **Puertos de desarrollo en todas las interfaces** (Postgres, backend, Vite, Adminer): publicarlos en `127.0.0.1` (AUD-06). |       |
| [ ]  | P2  | **El guardia del harness no bloquea `make nuke-v`, `make db-reset` ni `make test-clean`** (la regla G2 nombra targets que ya no existen); sumar un caso de prueba que lea el `Makefile` (AUD-08). |       |
| [x]  | P2  | **Dev, test y prod comparten el proyecto Compose `torneria`:** `make test-up` recrea los contenedores de dev. Usar `-p torneria-test` y `-p torneria-prod` (AUD-10, DTC-283). **Hecho el 2026-12-21** (rama `feature/DTC-283-compose-project-names`): con `name:` en los compose de test y prod en lugar de `-p`, para que valga también sin `make`. `migrate` tiene nombre propio en cada entorno (chocaba con el de dev) y test publica la web en `:8082`. Verificado con dev y test levantados a la vez. Queda como mejora simplificar el servicio `seed` de test, que repite lo que hace `migrate`. | Mateo Montovani |
| [ ]  | P2  | **Los tests de integración usan `postgres:16` (Debian) y producción `postgres:16-alpine`:** ordenan el texto distinto (verificado). Usar la misma imagen; decidir si se quiere collation ICU (AUD-30). |       |
| [ ]  | P2  | **El backend de dev no detecta los cambios hechos desde Windows** (sin *polling* en el watcher). Confirmar y resolver con el repo en WSL2 o con `TSC_WATCHFILE` (AUD-41). |       |
| [ ]  | P2  | **Rendimiento del entorno:** ~3 minutos para que arranque el backend, ~54 % de CPU del frontend en reposo, `tsc` repetido en `verificar.mjs`, builds sin caché de npm (AUD-42). |       |
| [ ]  | P2  | **Deriva de la documentación de infraestructura** (README de Docker con archivos inexistentes, comandos y rutas viejas) (AUD-19). **Avance (2026-12-08, rama `docs/fix-descriptive-docs`):** corregidos los ítems descriptivos 1–14 (`README.md`, `docs/SETUP.md`, `infrastructure/docker/README.md`, `overview.md`, `backend.md`, los README de back y front). Los normativos (15–17) y el `CLAUDE.md` (18) quedaron registrados como [DOC-34 y DOC-35](../inconsistencias-documentales.md#auditoría-devops-08122026). Faltan los comentarios de código (19–20: `global-setup.ts` y `Makefile`, este último con AUD-20) y traducir al español el README de Docker (tarea aparte). |       |
| [ ]  | P2  | **50 links rotos en 14 documentos** y check de links en CI (AUD-36). **Avance (2026-12-08, rama `docs/fix-descriptive-docs`):** corregidos 24 links en 11 documentos; quedan los 26 de `docs/dominio/` (normativos), registrados como [DOC-33](../inconsistencias-documentales.md#doc-33--links-rotos-en-docsdominio). Falta el check de links en CI (`scripts/check-links.mjs` + un paso en la CI y en `verificar.mjs`). |       |
| [ ]  | P2  | **Gobernanza de ADRs:** cerrar estados (14 de 16 sin aprobar), reemplazar ADR-005, corregir ADR-015 (`part` es de `customers`) y actualizar ADR-014 (AUD-37). Decisión del equipo. |       |
| [ ]  | P2  | **Decisiones implementadas sin ADR** (sesión y RBAC, fuente de verdad del contrato, despliegue, TLS, backups, ramas, harness, almacenamiento) (AUD-38). Decisión del equipo. |       |
| [ ]  | P2  | **Dos "fuentes de verdad" del contrato de la API** (`CONTRIBUTING` dice OpenAPI; `CLAUDE.md` dice el contrato Markdown) (AUD-39). Decisión del equipo. |       |
| [ ]  | P2  | **Guía de uso del almacenamiento (S3/SeaweedFS)** para los devs y ADR de lo que falta (emulador, buckets, credenciales); corregir el paso 2 de "Archivos" en `backend.md`, que contradice a ADR-015 (AUD-43). **Avance (2026-12-18, rama `docs/storage-guide`):** guía escrita en [almacenamiento.md](../../arquitectura/almacenamiento.md), enlazada desde `backend.md` y `SETUP.md`. El paso 2 de `backend.md` ya estaba corregido. **Avance (2026-12-18, rama `docs/storage-adr`):** [ADR-024](../../decisiones/024-almacenamiento-de-objetos.md) en estado Propuesta, enlazado desde ADR-014, ADR-015 y `backend.md`. Falta que el equipo lo apruebe. |       |
| [ ]  | P3  | **Correcciones del `Makefile`:** `backend-test-module` inexistente en `.PHONY`, `migrate-deploy` contra dev, `name` sin validar en `migrate-create`, `-include .env.dev`, `.env.test` que nada crea (AUD-20). |       |
| [ ]  | P3  | **Higiene del repositorio:** `.claude/audit/` ignorado pero versionado, `.engram/` versionado, entradas personales en el `.gitignore` compartido (AUD-24). |       |
| [ ]  | P3  | **`.editorconfig` y archivos con BOM UTF-8;** Prettier también para `scripts/` y el frontend (AUD-25). |       |
| [ ]  | P3  | **`verificar.mjs --front` da un error engañoso** si `frontend/node_modules` existe pero está vacío (lo deja así el volumen de Docker) (AUD-27). |       |
