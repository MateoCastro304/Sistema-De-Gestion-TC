# Pendientes actuales

Relevamiento del 15 de octubre de 2026 sobre `develop`. Reemplaza en la práctica a `docs/pendientes-sprint-1.md`, que quedó desactualizado.

## Resumen

| # | Punto | Prioridad | Estado |
|---|---|---|---|
| A-01 | Código de fábrica (CU-58) | P1 | Pendiente |
| A-02 | Tests de integración y API sin verificar | P1 | Pendiente |
| A-03 | Borrar ramas remotas ya mergeadas u obsoletas | P2 | Pendiente |
| A-04 | Baja con `DELETE` en fábricas y encargados | P2 | Pendiente |
| A-05 | Mover `supplier` a `technical-catalog` | P2 | Cancelado |
| A-06 | Unificar los tests de proveedores y quitar el nivel de API | P2 | Pendiente |
| A-07 | CI de `develop` en rojo: formato del backend | P1 | Pendiente |
| A-08 | Los respaldos de la base no se restauran completos | P1 | Pendiente de análisis |
| A-09 | Tareas antes del merge de HU-13 | P1 | Pendiente |
| A-10 | Dependencia entre HU-14.2 y HU-23 | P1 | Pendiente |
| H-01 | Contrato y documentación desactualizados | P1 | Pendiente |
| H-02 | Backend: detalles menores | P2 | Pendiente |
| H-03 | Frontend: deuda técnica | P2 | Pendiente |
| H-04 | Infraestructura y proceso | P2 | Pendiente |
| H-05 | Sin verificar | P2 | Pendiente |
| R-01 | Rubros: contrato OpenAPI y `name` NOT NULL | P2 | Pendiente |
| D-02 | PRs revisados o merge directo | P1 | Decisión pendiente |
| D-03 | Cuándo se promueve `develop` a `main` | P2 | Decisión pendiente |

---

## A-01 · P1 · Código de fábrica (CU-58)

La historia CU-58 (Registrar fábrica, DTC-92) pide un código de fábrica obligatorio y único. Hoy no existe en ningún lado: `schema.prisma` lo deja como `PENDIENTE: falta code (codigo de fabrica, unico, obligatorio, 2-4 caracteres)`.

**Antes de empezar, hay que decidir:**

1. **Largo y formato.** El comentario del schema dice 2 a 4 caracteres. ¿Solo letras, letras y números? ¿Se normaliza a mayúsculas?
2. **Alcance de la unicidad.** Las otras reglas de fábrica (CUIT y nombre) son únicas solo entre fábricas activas. ¿El código también, o es único para siempre?
3. **Si se puede modificar.** El CUIT es inmutable; hay que definir si el código también lo es.

**Qué hay que hacer:**

| Capa | Cambio |
|---|---|
| Base de datos | Agregar `code VARCHAR(4)` a `factory_customer`. Como es obligatorio y ya hay filas, se hace en tres pasos dentro de la migración: columna nullable, completar las filas existentes, y recién después `NOT NULL`. Índice único (parcial entre activas, según la decisión 2), a mano en el SQL como los de CUIT y nombre |
| Dominio | Validar el código al crear (y al modificar, según la decisión 3) en `Factory`; error de dominio de validación |
| Aplicación y HTTP | Agregar `code` en `CreateFactoryDto` y en `FactoryResponseDto`; en `UpdateFactoryDto` solo si es modificable. Chequeo previo de duplicado en `CreateFactory` y 409 |
| Infraestructura | Mapear el `P2002` del índice nuevo a 409 en `FactoryPrismaRepository`, igual que CUIT y nombre |
| Filtro de errores | Que `FactoryExceptionFilter` deduzca el campo `code` en los mensajes de validación |
| Contrato | `Factory.yaml`, `FactoryCreate.yaml` (y `FactoryUpdate.yaml` si aplica), más el 409 en `factories.yaml` |
| Frontend | Tipo `Factory`, esquema y formulario de fábrica, tabla y detalle; mocks de fábricas |
| Seed y tests | Agregar el código a las fábricas de `seed.ts`; tests de integración: código válido, código duplicado (409), código inválido (400) |

**Riesgo.** Es un cambio que cruza todas las capas y rompe a cualquier cliente que cree fábricas sin código. Conviene que backend y frontend salgan juntos, y revisar antes de migrar que no haya filas con datos que impidan el `NOT NULL`.

## A-02 · P1 · Tests de integración y API sin verificar

Necesitan Docker y no se pudieron correr. Hay que ejecutar `make test-int` y `make test-api` y revisar:

- Los tests de proveedores que comparen el cuerpo completo de un error con `toEqual` fallarán, porque ahora el error trae `path` y `timestamp`. Hay que pasarlos a `toMatchObject`.
- Que ningún test dependa del mensaje `page and limit must be positive integers`, que ahora es `page must be at least 1 and limit must be between 1 and 1000`.
- Validar el contrato con `npm run validate` en `tooling/openapi` (cambiaron `LimitParam.yaml` y `SupplierList.yaml`).

## A-03 · P2 · Ramas remotas para borrar

Ya mergeadas a `develop` (se pueden borrar sin perder nada):

```
feature/DTC-53-client-catalog-frontend
feature/DTC-53-integrate-client-catalog
feature/TC-25-suppliers
feature/TC-25-suppliers-contract
feature/TC-27-abmc-rubro
feature/TC-27-category
feature/backend-customers-and-factories
feature/basic-config-frontend
feature/first-schema-prisma
feature/frontend-foundations
feature/health
feature/test-integrations
fix/TC-25-quote-suppliers
fix/cuit-ejemplo-y-mensajes
fix/docker-dev-frontend
fix/frontend-catalogs-polish
fix/frontend-real-backend
fix/frontend-sprint-1-pendientes
```

Sin mergear pero obsoletas:

```
feat/suppliers-prisma-adapter            # su único cambio (Cuit a shared/domain) ya está en develop; además trae un PDF ajeno
feature/abmc-customers-and-factories     # vieja (5/9), choca con develop
```

No borrar todavía:

```
feature/tests-clients                    # tests de fábricas y encargados, marcados PENDING REVIEW; hay que actualizarlos
```

Comando para borrar una rama remota: `git push origin --delete <nombre>`.

## A-04 · P2 · Baja con `DELETE` en fábricas y encargados

La [arquitectura del backend](../arquitectura/backend.md#persistencia) define que la baja, aunque sea lógica (`isActive = false`), se expone con `DELETE`. Rubros y proveedores ya lo hacen. Fábricas y encargados todavía usan:

- `PATCH /factories/{id}/deactivate`
- `PATCH /factories/{factoryId}/managers/{id}/deactivate`

Hay que pasarlos a `DELETE /factories/{id}` y `DELETE /factories/{factoryId}/managers/{id}`. El cambio toca:

| Capa | Cambio |
|---|---|
| Contrato | `factories@{id}@deactivate.yaml` y `factories@{factoryId}@managers@{id}@deactivate.yaml` → operación `delete` en los paths del recurso; `openapi.yaml` |
| Backend | `FactoryController` y `ManagersController` |
| Tests | Integración de fábricas y encargados |
| Frontend | Llamadas a la API y mocks de MSW |

**Antes de empezar, hay que decidir** qué responde una segunda baja sobre un registro ya inactivo. Hoy las dos rutas responden 409, rubros no da error y proveedores responde 404. Es parte de [DA-03](../arquitectura/backend.md#decisiones-pendientes).

**Riesgo.** Es un cambio que rompe a los clientes de la API: backend, contrato y frontend tienen que salir juntos.

## A-05 · P2 · Mover `supplier` a `technical-catalog`

**Cancelado (2026-12-07).** El equipo decidió que `supplier` es un subsistema propio, porque muchos subsistemas dependen de los proveedores ([ADR-014](../decisiones/014-subsistemas.md)). Lo que sigue es el planteo original.

El [ADR-014](../decisiones/014-subsistemas.md) ubica a los proveedores dentro del subsistema `technical-catalog`, junto con materiales, tipos de proceso y tipo de cambio. Hoy viven en `backend/src/subsystems/supplier` (en singular), con su propio `SuppliersModule`.

Es un refactor **sin cambio funcional**. Conviene hacerlo cuando se cree `technical-catalog` con las historias del Sprint 2, para no mover el código dos veces:

- mover `core/` e `infrastructure/` a `subsystems/technical-catalog/`;
- unificar el módulo de NestJS;
- actualizar los imports y `app.module.ts`.

No se renombran los archivos existentes ([convención de nombres](../arquitectura/backend.md#nombres-e-idioma)).

## A-06 · P2 · Unificar los tests de proveedores y quitar el nivel de API

Las [pruebas del backend](../testing/pruebas-backend.md) tienen solo dos niveles: unitario e integración. El contrato HTTP se verifica dentro del test de integración, junto con la base.

Proveedores es la excepción. Sus pruebas están repartidas en dos carpetas:

- `backend/test/modules/supplier/int/`: `cu33-register-supplier.int.spec.ts` y `cu35-list-suppliers.int.spec.ts`.
- `backend/test/modules/supplier/api/`: cuatro archivos `*.api.spec.ts`, que corren con otra configuración (`test/jest-api.config.ts`, script `test:api`) y que la CI no ejecuta.

Varios escenarios están duplicados entre las dos carpetas. Por ejemplo, `cu35-list-suppliers` y `get-suppliers` prueban casi lo mismo.

**Qué hay que hacer:**

1. Unir los escenarios en `backend/test/modules/supplier/suppliers.int.spec.ts`, sin repetir ninguno y respetando el 70/30 por caso de uso.
2. Borrar `backend/test/modules/supplier/api/`, `backend/test/jest-api.config.ts` y el script `test:api` de `backend/package.json`.
3. Quitar la fila de `test:api` de `backend/README.md` y la excepción de `backend/test/README.md`.

Mientras tanto, ningún módulo nuevo crea carpetas `api/` ni `int/`.

## A-07 · P1 · CI de `develop` en rojo: formato del backend

Relevado el 3 de noviembre de 2026. Desde el push del 2/11 a las 21:34 (hora de Córdoba), el job `backend` de la CI falla en el paso `npm run format:check`: hay archivos de `backend/src` o `backend/test` sin el formato de Prettier (`backend/.prettierrc`). Los jobs `frontend` y `openapi-contract` pasan.

- **Origen:** el push con los 13 commits del módulo de identidad, de `63e0d03` a `bd0ddd2` (login, refresh, logout, sesiones y permisos), que tocó 106 archivos del backend. La última ejecución en verde fue `a6a204f`.
- **Arrastre:** cada push posterior hereda el rojo (`ccc51db`, `85effba`). Mientras siga así, la CI no avisa si un push nuevo rompe otra cosa del backend (lint, build o tests unitarios): falla igual, en el paso de formato, y los pasos siguientes no corren.
- **Falta precisar:** qué archivos exactos. El log de la CI pide sesión en GitHub; localmente los lista `npm run format:check` en `backend/`.
- **No es la primera vez:** hay commits anteriores que sólo aplican Prettier (`141d272`, `5dd31c0`).

**Cómo se arregla:** en `backend/`, `npm run format` y commitear el resultado solo, sin otros cambios (`style(backend): apply prettier formatting`). Antes de pushear, `npm run format:check` tiene que pasar, como pide CONTRIBUTING ("Running checks locally"). Para que no se repita, conviene formatear al guardar con el Prettier del proyecto (CONTRIBUTING, "Formatting").

## A-08 · P1 · Los respaldos de la base no se restauran completos

Detectado el 7 de diciembre de 2026, al cargar en un PostgreSQL 16 vacío un `pg_dump` de una base de desarrollo ya migrada.

- **Síntoma:** la carga falla con `function unaccent(unknown, text) does not exist`, dentro de `immutable_unaccent`, al crear `factory_customer_name_active_key`. Con `ON_ERROR_STOP` se detiene ahí y lo que seguía (otros índices, incluidos únicos) queda sin crear.
- **Causa:** `immutable_unaccent` (migración `20261207162058_factories_unaccent_indexes`) llama a `unaccent('unaccent', $1)` sin indicar el esquema, y la restauración corre con `search_path` vacío.
- **Alcance:** cualquier base que tenga esa migración. Probado con `pg_dump` en formato de texto; no se probaron `make backup` ni producción.
- **Cómo se arreglaría (a analizar):** una migración nueva que redefina la función calificando el esquema (`public.unaccent('public.unaccent', $1)`). La migración ya versionada no se edita. Después, probar una restauración completa.

## A-09 · P1 · Tareas antes del merge de HU-13

Registrado el 10 de diciembre de 2026. HU-13 (registrar solicitud de cotización, rama `feat/hu-13-registrar-solicitud-cotizacion`) se cerró administrativamente el 10 de diciembre de 2026, con la auditoría sin resolver; ese cierre no autoriza el merge. El detalle de sus pendientes está en `.claude/plans/HU-13/progreso.md`.

- **Posible duplicación del subsistema `quoting`** por trabajo en paralelo: no se investigó. Hay que auditarlo antes de mergear.
- **Preparar AWS:** dos contenedores (subidas y definitivo), CORS, expiración en el de subidas y permisos de lectura, escritura, borrado y listado en los dos.
- **Verificar `STORAGE_DRIVER=s3` en producción:** sin él la aplicación arranca con una advertencia y las subidas responden `500`.
- **Probar contra S3:** subida, confirmación, reemplazo del PDF y limpieza. Las pruebas automáticas usan un reemplazo del almacenamiento.

## A-10 · P1 · Dependencia entre HU-14.2 y HU-23

Registrado el 25 de diciembre de 2026, sobre el backend. Las dos HU se desarrollaron en paralelo y ninguna de las dos ramas está en `develop`:

| HU | Tarea | Rama | Estado en su rama |
|---|---|---|---|
| [HU-14.2](../dominio/historias-de-usuario/sprint4/hu-14.2-registrar-componentes-de-conjunto.md), componentes de conjunto | DTC-230 | `feature/DTC-230-register-assembly-components-backend` | Cerrada, con una excepción aceptada |
| [HU-23](../dominio/historias-de-usuario/sprint4/hu-23-registrar-orden-de-compra.md), orden de compra | DTC-10 | `feature/DTC-10-register-purchase-order-backend` (revisada en `3fdd44a`) | Cerrada, con escenarios pendientes |

### Por qué dependen una de otra

- **HU-23 necesita a HU-14.2.** Se adjudican ítems de primer nivel, que pueden ser conjuntos o reparaciones con componentes. Sin HU-14.2 esos ítems no existen, así que HU-23 se hizo solo para piezas individuales (decisión del 21/12/2026, en `.claude/plans/HU-23/progreso.md` de su rama).
- **HU-14.2 necesita a HU-23.** El contrato vigente (§3.13 y §3.16) define en la cotización y en sus ítems datos que nacen con la orden de compra y la orden de trabajo, que crea HU-23.

### Qué le falta a HU-14.2 (lo aporta HU-23)

- En cada ítem de primer nivel: `awarded`, `agreedUnitPrice`, `agreedTotalPrice` y `workOrder` (`null` antes de la orden de compra). Los componentes no los llevan.
- En la cotización: `purchaseOrder` e `history`.
- Las pruebas de HU-14.2 quedan en verde sin los campos del ítem, por una excepción aceptada el 25/12/2026 ([`progreso.md`](../../.claude/plans/HU-14.2/progreso.md)). La excepción vence al integrar HU-23.

### Qué le falta a HU-23 (depende de HU-14.2)

| Escenario | Qué falta |
|---|---|
| 3, ítem sin material | Que un ítem sin material genere su OT en «Pendiente de Construcción» |
| 4 | Contar el material de los componentes, en cualquier nivel: `QuoteItem.hasMaterial()` hoy devuelve siempre `true` |
| 6a | Probar que un conjunto genera una sola OT y que sus componentes no llevan `awarded` ni `workOrder` |
| 6b | Probar que el `itemId` de un componente responde `400` en `items[n].itemId` |

Además, su consulta de la cotización da por hecho que todo ítem es una pieza individual: responde `type: 'SINGLE_PART'` y `components: []` fijos, y lee el material sin admitir que falte. Con un conjunto cargado fallaría. Surge de leer el código; no se ejecutó.

### Qué hacer al integrar

Se sugiere mergear primero HU-14.2 y adaptar HU-23 sobre ella, porque HU-14.2 reescribe archivos que HU-23 solo extiende. El orden falta acordarlo entre quienes desarrollan las dos.

1. Resolver los conflictos: un `git merge-tree` del 25/12/2026 marca 13 archivos, entre ellos `quote-item.entity.ts`, `get-quotation-detail.use-case.ts`, `quotation.response.ts`, `quotation-prisma.mapper.ts`, el filtro de errores y tres tests de integración.
2. Conservar de HU-14.2 la lectura de los ítems en árbol y la respuesta recursiva, y sumarles los campos de HU-23 solo en el primer nivel.
3. Mover los casos de uso nuevos de HU-23 a `use-cases/quote/`, por la agrupación por agregado.
4. Completar los escenarios de la tabla anterior.
5. Sumar los cuatro campos a las listas de claves de los tests (`test/shared/contract/quote-item.ts` y las propias de `register-quote-item` y `apply-commercial-conditions`) y quitar la nota del desvío.

---

## Heredados de `pendientes-sprint-1.md`

Lo que seguía pendiente en el documento viejo, revisado contra el código del 15 de octubre de 2026. Los puntos que ya estaban resueltos no se incluyen.

### H-01 · P1 · Contrato y documentación desactualizados

- ~~**OpenAPI de fábricas y encargados.**~~ Resuelto el 16/10/2026: `docs/openapi` describe el Sprint 1 tal como está implementado (encargados en `/factories/{factoryId}/customers` y `/customers`, campos reales de fábrica y encargado, bajas con `PATCH .../deactivate`, listados paginados, filtros y los 409) y suma el Sprint 2. Cuando se haga A-01, agregar `code` a `Factory.yaml`, `FactoryCreate.yaml` y el 409 de `factories.yaml`.
- ~~**`docs/openapi/customers.yaml`**~~ Resuelto: se borró; su contenido quedó integrado al contrato oficial.
- **Referencias rotas a `docs/decisiones-clientes-fabricas.md`**, que ya no existe: `backend/prisma/schema.prisma:100`, `frontend/src/features/catalogs/customers/api/customers.api.ts:15` y `frontend/src/features/catalogs/customers/types/factory.ts:8`. Las reglas de la sección 5.3 (bajas, unicidad, CUIT inmutable, nombre único) y las consultas para detectar duplicados antes de migrar solo están en el historial de git (commit anterior a `06c16`). Hay que restaurar el documento o mover esas reglas a otro lado, y actualizar los tres comentarios.
- **`backend/prisma/schema.prisma:1`** dice que el schema se basa en `docs/database/setup_support_sprint1.sql`, que se borró en `d337154` (y la carpeta ahora es `docs/uso-ORM-DB/`). Hay que actualizar o sacar el comentario.
- **`SETUP.md` de la raíz** está vacío (0 bytes); el real es `docs/SETUP.md`.
- **`README.md` de la raíz** tiene un comentario de plantilla sin sacar (líneas 3 a 6).

### H-02 · P2 · Backend: detalles menores

- **`category.name` admite `NULL`** en la base (`String?` en `schema.prisma`), aunque el dominio lo exige.
- **`ValidationPipe` por controlador.** Fábricas y encargados declaran el suyo además del global, para armar `details` con `exceptionFactory`. Funciona, pero hay dos configuraciones de validación distintas.
- **Faltan tests de integración de las reglas nuevas de fábricas:** crear con el CUIT o el nombre de una fábrica dada de baja anda; con los de una activa da 409; `PATCH` no cambia el CUIT. Hoy `factories.int.spec.ts` cubre solo parte.
- **`Phone` exige 8 a 15 dígitos.** Si hay teléfonos más cortos en la base o en el frontend, el alta y la edición de encargados los van a rechazar.
- **Migración con índices parciales.** Prisma no los expresa en `schema.prisma`: hay que aplicarla con `prisma migrate deploy`, y `prisma migrate dev` puede proponer borrarlos.
- ~~**Deuda del tope de `limit`.**~~ Resuelto el 16/10/2026: el tope del backend es 100 y el frontend trae fábricas y encargados completos pidiendo páginas de 100 hasta agotar `total` (`fetchAllPages`). Queda Rubros, que pide una sola página de 100: con más de 100 rubros activos, el resto no se vería.

### H-03 · P2 · Frontend: deuda técnica

- **Faltan tests unitarios** (F-06). Hay tests E2E con Playwright en `frontend/e2e/`, contra los mocks de MSW (`npm run test:e2e:sprint1`), pero ningún test unitario. Lo más barato de cubrir son las validaciones (`shared/lib/cuit.ts`, teléfono, `formatPhone` y los esquemas de los formularios). Ninguno corre todavía en la CI.
- **El bundle pesa 554 kB sin dividir** (F-09). No hay `lazy()` ni `manualChunks`; Vite lo advierte al compilar.
- **Los tipos de la API están escritos a mano** en cada feature. La carpeta `src/api-contract`, pensada para generarlos del contrato, no existe.
- ~~**Límites silenciosos** (F-08)~~. Resuelto: ver H-02.
- **Mensajes de error crudos.** Algunas pantallas muestran el mensaje del backend tal cual al fallar la carga de un listado (por ejemplo `CategoriesPage.tsx:133`).

### H-04 · P2 · Infraestructura y proceso

- **La CI corre en `push` a `develop` y en pull request a `main`, pero no en pull request a `develop`.** Un PR a `develop` no corre lint ni tests antes del merge.
- **`main` está 289 commits atrás de `develop`** (ver D-03).
- Los puntos de WebSocket de nginx dev y `docker.sock` los toman otras personas (ver "En manos de otras personas").

### H-05 · P2 · Sin verificar

Nunca se comprobó:

- **Producción:** no se levantó `make prod-up` ni se probó la imagen de producción.
- **Alcance del sprint:** no se contrastó contra el tablero ni contra el ERS qué historias entran.
- **Navegadores:** se probó en uno solo (Chromium).
- **Accesibilidad:** sin revisión con lector de pantalla ni de contraste.
- **Rubros en celular:** no hay desborde horizontal a 375 px, pero no se revisó visualmente.
- **Concurrencia:** los casos de altas simultáneas salen de leer el código, no de una prueba.

---

## Decisiones pendientes

### R-01 · Rubros: contrato OpenAPI y `name` NOT NULL

El backend de rubros ya está hecho (código y tests). Queda pendiente lo que no se tocó:

- ~~**Contrato OpenAPI.**~~ Resuelto el 16/10/2026: `GET /categories` con `{ items, total, page, limit }` y el filtro `active`, y `POST /categories/{id}/restore`.
- **`category.name` NOT NULL.** La columna admite `NULL` aunque el dominio exige nombre. Se resuelve en `develop` (schema y migración); mientras tanto `CategoriesPrismaRepository.toDomain` usa `row.name!`.
- ~~**Frontend (otra persona).**~~ Resuelto: `categories.api.ts` lee `data.items`, restaura con `POST /categories/{id}/restore` y `listCategories` no recibe argumentos.

### D-02 · PRs revisados o merge directo

`docs/CONTRIBUTING.MD` pide un PR revisado por otra persona. En la práctica los merges a `develop` son directos. Hay que decidir si se respeta la regla (y entonces correr la CI en PR a `develop`, ver H-04) o se cambia la regla.

### D-03 · Cuándo se promueve `develop` a `main`

`main` está 289 commits atrás. Hay que definir en qué momento del sprint se promueve y quién lo hace.

---

## Postergado por decisión del equipo

- **Búsqueda sin acentos en encargados (B-09):** queda como está, por regla de negocio.

## En manos de otras personas

- ~~Restaurar rubros en el frontend (F-04).~~ Resuelto: el frontend tiene `restoreCategory`, y desde el 16/10/2026 el backend reactiva el rubro dado de baja al darlo de alta con el mismo nombre.
- Infraestructura: WebSocket del nginx de desarrollo, `docker.sock` en dev y ramas de CI.
