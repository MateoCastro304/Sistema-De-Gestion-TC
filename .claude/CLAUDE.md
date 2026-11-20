# Tornería Castro SRL — Sistema de Gestión

Monolito modular: backend NestJS + PostgreSQL, SPA React, servicio auxiliar de PDF en Python.

## Stack

- **Backend:** NestJS + TypeScript. Prisma como ORM, `$queryRaw` solo para reportes o SQL específico de Postgres.
- **Frontend:** React + TypeScript + Vite, servido por Nginx.
- **Auth:** JWT (access + refresh) y RBAC por Guards de NestJS. 7 roles: EC, ERP, A, ER, AT, AS, JT.
- **Infra:** Docker Compose sobre EC2, GitHub Actions para CI/CD, S3 para archivos.
- Decisiones justificadas en `docs/decisiones/0XX-*.md`. Si una decisión técnica contradice un ADR, avisar antes de implementar.

## Comandos

| Acción                             | Comando                             |
| ---------------------------------- | ----------------------------------- |
| Levantar entorno                   | `docker compose up`                 |
| Aplicar migraciones (dev)          | `make migrate-dev`                  |
| Crear migración vacía (SQL manual) | `make migrate-create name=<nombre>` |
| Aplicar migraciones (CI/prod)      | `make migrate-deploy`               |
| Tests de integración (API + DB)    | `npm run test:int`                  |
| Cobertura                          | `npm run test:cov`                  |

Todos los comandos `make migrate-*` corren dentro del contenedor `backend`; requieren que esté levantado.

`test:module` y `test:e2e` **no existen** como scripts en `backend/package.json` (a pesar de estar documentados en `docs/testing/`); el E2E (Playwright) vive en `e2e/<módulo>/` y se corre por fuera del backend.

## Estado actual del backend

Monolito modular con hexágono por subsistema. La arquitectura está en `docs/arquitectura/backend.md`, el estilo en ADR-013 y el mapa de subsistemas en ADR-014. Cada subsistema vive en `backend/src/subsystems/<x>/` con `core/{domain,application}` e `infrastructure/{http,persistence,...}`.

Hoy están implementados:

- `subsystems/customers` — rubros (`Category`), fábricas (`Factory`) y encargados (`Manager` en el código; modelo Prisma `Customer`, PK compuesta `factoryId+id`)
- `subsystems/supplier` — proveedores (`Supplier`); según ADR-014 debe pasar a `technical-catalog`
- `shared/` — errores de dominio, `Cuit`/`Mail`/`Phone`, paginación, filtro global HTTP, `PrismaService`/`PrismaModule`
- `health` — healthcheck; `config` — `env.validation` (los `registerAs` de jwt/storage/database no se cargan)

Los subsistemas `technical-catalog` (resto), `identity`, `quoting`, `work-orders`, `reporting` y `files` **todavía no están implementados**, y tampoco la autenticación. No asumir que existen sin verificar.

**Modelos Prisma actuales** (`backend/prisma/schema.prisma`): `File` (polimórfico vía `entity_type`/`entity_id`, sin FK real), `Category`, `Factory`, `Customer`, `Supplier`, `QuoteRequest`, `Employee`, `User`, `UserRole`, `UserSession`, `RefreshToken`, `ProcessType`, `ProcessTypePriceHistory`, `Material`, `ExchangeRate`. Enums: `EntityType`, `DocumentType`, `SupplierType`, `Role`, `EmployeePosition`, `SessionEndReason`.

## Resumen de ADRs (`docs/decisiones/`)

| # | Decisión |
| --- | --- |
| 001 | Backend framework → NestJS (Guards RBAC nativos, `@nestjs/schedule`) |
| 002 | Base de datos → PostgreSQL (SEQUENCEs, constraints, ACID) |
| 003 | ORM → Prisma; `$queryRaw` solo para reportes/SQL específico |
| 004 | PDF → servicio Python separado (WeasyPrint), HTTP síncrono, sin acceso directo a la BD, sin cola |
| 005 | Auth → JWT (access+refresh) + blocklist de revocados en Postgres; RBAC por Guards, 7 roles |
| 006 | Frontend → React+TS+Vite, React Router, TanStack Query, React Hook Form+Zod, Axios; sin Redux/Zustand |
| 007 | Email saliente → servicio transaccional gestionado (SES recomendado, pendiente definir), solo envío de PDF de cotización |
| 008 | WhatsApp → WhatsApp Business Platform oficial (AWS End User Messaging Social recomendado, pendiente definir), solo saliente |
| 009 | Deploy → Docker Compose sobre EC2 único, S3, CloudWatch+Sentry, GitHub Actions CI/CD, backups semanales a S3; Kubernetes descartado |

Leer el ADR completo antes de tocar algo relacionado — esto es solo un resumen orientativo.

## Convenciones

**Base de datos**

- Nunca editar una migración ya aplicada y compartida: Prisma valida checksum. Para corregir, crear una migración nueva.
- **La IA nunca ejecuta migraciones** (`make migrate-*`, `prisma migrate`, `prisma db push`; además, `settings.local.json` los bloquea). Para cambiar la base, se modifica `schema.prisma` y el usuario genera la migración con `make migrate-create` y la aplica.
- El SQL a mano solo se usa para lo que Prisma no genera (triggers, funciones, extensiones, CHECK, índices parciales, `ALTER TYPE ... ADD VALUE`), agregado a la migración generada.
- Las FK polimórficas de `file` (`entity_type` + `entity_id`) no tienen integridad referencial en la base: validarla en la capa de aplicación.

**Código**

- Un subsistema de backend sigue la anatomía de `docs/arquitectura/backend.md`; el flujo para implementar una HU está en `.claude/rules/flujo-hu-backend.md`.
- Validación de entrada sintáctica con class-validator en los DTO HTTP; la validación semántica vive en el dominio.
- No introducir infraestructura nueva (Redis, colas, brokers) sin ADR previo.

## Flujo de trabajo

Antes de realizar cualquier cambio o acción con efectos reales, seguí este flujo:

**Comprender → Analizar → Verificar → Proponer → Pedir permiso → Ejecutar → Comprobar**

Primero comprendé el objetivo y revisá el contexto disponible.

Después analizá las alternativas y determiná la solución más adecuada, considerando riesgos, dependencias y posibles efectos secundarios. Prepará un plan concreto de lo que harías.

**No ejecutes todavía.** Presentá brevemente:

- qué encontraste,
- qué proponés hacer,
- qué vas a modificar o ejecutar,
- posibles riesgos,
- cómo verificarás el resultado.

Luego preguntá:

**"¿Autorizás la ejecución?"**

Esperá una autorización explícita.

Solo después de recibirla, ejecutá el plan aprobado. No agregues cambios innecesarios ni acciones que no hayan sido autorizadas.

Si durante la ejecución aparece información nueva que cambia significativamente el plan, aumenta el riesgo o requiere acciones adicionales, detenete y pedí autorización nuevamente.

Finalmente, verificá el resultado y comunicá qué se hizo, si funcionó y cualquier problema encontrado.

**Regla fundamental: investigar y preparar primero; ejecutar únicamente después de obtener autorización explícita.**

## Documentación de referencia

Leer bajo demanda, no asumir su contenido:

- `docs/arquitectura/overview.md` — visión general; `docs/arquitectura/backend.md` — arquitectura del backend.
- `docs/decisiones/` — ADRs (framework, base de datos, ORM, PDF, auth, frontend, mail, WhatsApp, deploy, CI, arquitectura interna, subsistemas).
- `docs/testing/pruebas-backend.md` — pruebas del backend: solo unitarias (`src/**/*.spec.ts`) y de integración (`backend/test/modules/<subsistema>/*.int.spec.ts`, Testcontainers), 70/30 por caso de uso y sin redundancia. `backend/test/README.md` — cómo agregar una prueba de integración.
