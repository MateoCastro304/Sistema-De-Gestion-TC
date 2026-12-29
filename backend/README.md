# Backend — Tornería Castro

API del sistema de gestión del taller (NestJS + TypeScript, Prisma y PostgreSQL).

## Primeros pasos

El flujo habitual ejecuta el backend dentro de Docker junto con el frontend y PostgreSQL: ver [SETUP.md](../docs/SETUP.md). Desde la raíz del repositorio:

```bash
make backend-up   # postgres + migrate + backend; espera a que el backend esté sano
make populate     # datos de demostración y un usuario por rol (solo desarrollo)
```

`make backend-up` levanta solo lo que necesita el backend; `make dev-up` levanta todo, frontend incluido. En los dos casos, el contenedor `migrate` aplica las migraciones y el seed mínimo (los estados) antes de que arranque el backend: no hace falta correr `make migrate-dev` ni `make seed`.

La API queda disponible en `http://localhost:3000` (o en `http://localhost/api` a través de Nginx).

## Datos de demostración

`make populate` carga rubros, proveedores, fábricas y usuarios, y además (`prisma/demo/`) solicitudes, cotizaciones, piezas y órdenes de trabajo en sus distintos estados, con sus historiales.

- Los carga con los casos de uso de la aplicación y fechas relativas al día en que se corre.
- Las solicitudes de la demo se reconocen por el N.º de pedido `DEMO-nn`. Una segunda corrida no las duplica y no borra lo que ya había. Para volver a empezar: `make db-reset` y `make populate`.
- El control de vencimiento y el de demora corren durante la carga, así que también alcanzan a las cotizaciones y órdenes propias cuyo plazo ya pasó.
- Escribe directo en la base lo que la aplicación todavía no hace: las filas de historial de alta, creación y emisión, y el avance de las órdenes de trabajo.
- No carga archivos, órdenes de compra formales, compras, entregas ni facturas.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run start:dev` | Servidor de desarrollo con recarga automática |
| `npm run start:debug` | Servidor de desarrollo con depurador |
| `npm run build` | Compilación de producción en `dist/` |
| `npm run start:prod` | Ejecuta la compilación de producción |
| `npm run lint` / `npm run lint:fix` | Linter (sin advertencias permitidas) / corrección automática |
| `npm run format` / `npm run format:check` | Formatea con Prettier / verifica el formato |
| `npm test` | Pruebas unitarias (`src/**/*.spec.ts`) |
| `npm run test:cov` | Pruebas unitarias con cobertura |
| `npm run test:int` | Pruebas de integración contra PostgreSQL real (Testcontainers), un archivo por suite |
| `npm run test:int:all` | Todas las pruebas de integración en paralelo, cargando la aplicación una vez por worker |
| `npm run prisma:generate` | Genera Prisma Client |
| `npm run prisma:migrate-dev` / `npm run prisma:migrate-deploy` | `prisma migrate dev` (crea y aplica, interactivo) / `prisma migrate deploy` (solo aplica las pendientes) |

Desde la raíz, `make migrate-create name=<nombre>` crea una migración sin aplicarla y `make migrate-dev` la aplica; `make migrate-deploy` aplica las pendientes sin crear nuevas. Los tres corren dentro del contenedor `backend` de desarrollo, que tiene que estar levantado. Ver [Migraciones de base de datos con Prisma](../docs/database/Prisma/Migrations.md).

## Más información

- [Arquitectura del sistema](../docs/arquitectura/overview.md) y decisiones [ADR-001](../docs/decisiones/001-backend-framework.md) (NestJS), [ADR-003](../docs/decisiones/003-orm.md) (Prisma) y [ADR-005](../docs/decisiones/005-autentication.md) (autenticación).
- [Suite de pruebas de integración](test/README.md) y [pruebas del backend](../docs/testing/pruebas-backend.md).
- [Contrato vigente de la API](../docs/api-contract/) (el `API_CONTRACT_SPRINT_<n>.md` de número más alto), [OpenAPI](../docs/api-contract/openapi/openapi.yaml) y [verificaciones de CI](../docs/decisiones/010-continuous-integration.md).
