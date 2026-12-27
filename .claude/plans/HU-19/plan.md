# Plan técnico — HU-19 Consultar Órdenes de Trabajo

Fecha: 2026-12-19 · Estado: **aprobado como plan de trabajo** (2026-12-19). La implementación se autoriza paso
a paso; el estado está en `progreso.md`.
Base: `escenarios.md` e inspección del código de esta rama, sin ejecutar nada. Tests: `tests.md`.

## 1. Alcance

Consulta de solo lectura: `GET /work-orders` y `GET /work-orders/{workOrderId}`.

**Se hace ahora:** OT de piezas individuales.
**Se difiere hasta HU-14.2:** lectura de componentes de conjuntos.
**Fuera:** `/files` (DTC-245), acciones sobre la OT (previstas para el Sprint 5; HU-19 es de solo lectura),
alta, avance o cancelación de OT, control diario (DTC-15), hoja de ruta real, vistas previas y cambios en
contrato, ADR, matrices o `docs/dominio/`.

## 2. Definiciones del desarrollador (2026-12-19)

| D | Definición |
| --- | --- |
| 1 | Demora en `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION` |
| 2 | La API no devuelve acciones. Las acciones están fuera de HU-19 y previstas para el Sprint 5 (PO, 2026-12-20) |
| 3 | Ningún rol recibe información económica |
| 4 | Acceden `JT` y `ERP`. DOC-41 queda como inconsistencia documental |
| 5 | `/files` fuera de HU-19: DTC-245 |
| 6 | La demora se refleja cuando corre el control diario |
| 7 | `MATERIAL_ORDERED` no tiene contador propio; sí cuenta en "Demorados" (contrato §3.17, PO 2026-12-20) |
| 8 | D-8b resuelta (2026-12-20): HU-19 calcula `delayDays` al consultar, desde la entrega pactada hasta la fecha del día (contrato §3.17); `0` sin la marca; no se persiste. HU-29 (DTC-15) detecta la demora y registra `delayed_at`. D-8a resuelta (2026-12-20): los días se congelan al entrar en `FINISHED`, o al cancelar desde un estado abierto, y se conservan después; sin la marca, `0` (§7) |
| 9 | `OT-` + `work_order.id`, mínimo cuatro dígitos (`OT-0031`, `OT-10000`), sin secuencia propia y con huecos permitidos (PO, 2026-12-20) |
| 10 | Esperar a HU-14.2 para leer componentes. Mientras, piezas individuales, sin fijar estructura de conjuntos |
| 11 | Alternativa A: `quoting` devuelve los ítems que coinciden; `work-orders` filtra, ordena y pagina (§5) |
| 12 | Incluir en el diseño `work-order:read` (`JT`, `ERP`) y los ocho estados en `minimal.sql` (§6) |

## 3. Qué hay hoy

| Pieza | Estado |
| --- | --- |
| Tablas `work_order`, `work_order_status_change`, `quote_item.description_key` | Existen |
| Subsistema `work-orders` | No existe |
| Estados con scope `WORK_ORDER` | No están en `prisma/seed/minimal.sql` (el valor del enum sí) |
| Permiso para consultar OT | No existe |
| Alta de OT (HU-23) | No está en el backend |
| Componentes (HU-14.2) | `quoting` solo escribe `SINGLE_PART` (`quotation-prisma.mapper.ts:122`) |

Se reutiliza: en `quoting`, `PartDirectory`, `RequesterDirectory`, `CatalogDirectory` e
`ItemDocuments.describe` (que usa `GetFileViews` de `files`); `FindUserFullName` de `identity`; de `shared`,
`ClockPort`, paginación, `TextKey`, `ParseIntegerPathPipe`, `RequirePermissions`, errores y filtro global; en
tests, `login-as`, el harness, el fake de almacenamiento y las factories de cotización y archivos.

## 4. Diseño

`work-orders` es el dueño de la OT (ADR-014) y no escribe nada en esta HU.

| Capa | Pieza |
| --- | --- |
| Dominio | `WorkOrder` (estados abiertos, demora, días de atraso), VO de estado, `WorkOrderNotFound` |
| Puertos | `WorkOrderRepository`, `QuotedItemDirectory`, `StaffDirectory` |
| Aplicación | `ListWorkOrders`, `GetWorkOrderDetail` |
| Infraestructura | Repositorio Prisma y en memoria, mappers, `acl/`, controlador, DTO, módulo |
| `quoting` | Casos de uso de lectura para `work-orders` (datos del ítem y filtro por descripción), con su puerto lector y adaptador; el módulo los exporta |

**Piezas individuales:** el detalle informa `itemType`, `componentCount` 0, el plan cotizado del ítem y
`documents` con `componentPath` vacío. `documents` solo lista (nombre, estado, miniatura firmada): sin rutas
de `/files` ni `file:read` para el `JT`.

**Conjuntos:** no se define cómo se leen ni se arma ningún modelo de componentes. Qué devuelve el detalle de
una OT de conjunto queda sin definir hasta HU-14.2; hoy la API no permite crear conjuntos.

## 5. D-11: filtrado y paginación

### Qué está decidido

| Dónde | Qué dice |
| --- | --- |
| `docs/decisiones/014-subsistemas.md:107` (decisión del 2026-12-17) | `work-orders` pide los datos a `quoting` por un puerto y su adaptador anticorrupción, sin copiarlos. ADR-014 figura como **"Propuesta"** (línea 4) |
| `docs/database/cambios-bdd-sprint4.md:525` (BD4-P11, "Pendientes") | Igual; falta definir cómo se filtra y pagina por datos de la cotización |
| `docs/arquitectura/backend.md:486` (DA-01) | Lo mismo, con los ids de ítem como ejemplo |
| Desarrollador, 2026-12-19 | `quoting` consulta sus ítems y aplica el filtro |

### La condición de una paginación correcta

El estado, la marca de demora y el orden son de `work-orders`; la descripción es de `quoting`. `total` y cada
página salen bien solo si **los dos filtros están aplicados antes de paginar**. Y pagina quien conoce el
orden: `work-orders`.

### Alternativas

| | Cómo funciona | ¿Página y `total` correctos? | ¿Respeta las responsabilidades? | Costo |
| --- | --- | --- | --- | --- |
| **A. Ids desde `quoting`** | `quoting` devuelve los ids de ítem cuya descripción coincide; `work-orders` los suma a sus filtros, ordena y pagina | Sí | Sí | La lista crece con todo el historial que coincida. `quoting` puede acortarla a los ítems adjudicados (dato suyo) |
| **B. Candidatos desde `work-orders`** | `work-orders` arma los ids de ítem que pasan estado y demora; `quoting` devuelve cuáles coinciden; `work-orders` ordena y pagina sobre esos | Sí | Sí | Crece con los candidatos: acotado a las OT activas por defecto, pero no al filtrar facturadas. Una consulta más |
| C. `quoting` pagina | `quoting` devuelve una página de ids y `work-orders` filtra después | **No**: páginas incompletas y `total` mal | Solo si `quoting` conoce estado y orden de las OT, que no son suyos | Descartada |
| D. Join desde `work-orders` a `quote_item` | Una sola consulta | Sí | **No**: traslada la consulta de ítems a `work-orders` | Descartada |
| E. Copiar la descripción en la OT | Filtro local | Sí | **No**: contradice "sin copiarlos" y cambia el esquema | Descartada |

**Elegida: A** (desarrollador, 2026-12-19), por simplicidad y porque no hay evidencia de volumen que
justifique B. El filtro por descripción se aplica antes de paginar, así que `total` y las páginas son
correctos.

En las dos: `quoting` normaliza el texto (sin mayúsculas ni acentos) contra `description_key`; sin `search`
no se le pregunta nada; sin coincidencias, la lista sale vacía; `summary` no cambia porque ignora los filtros.

No hay ciclo entre módulos en esta HU; aparece con HU-23.

## 6. Permiso y estados (D-12, solo diseño)

No se escribe ni ejecuta nada ahora.

**Migración de datos** (la crea y aplica el desarrollador):

```sql
INSERT INTO "permission" ("code", "description") VALUES ('work-order:read', 'Consultar órdenes de trabajo');
INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT r."id", p."id" FROM "role" r, "permission" p
WHERE r."code" IN ('JT', 'ERP') AND p."code" = 'work-order:read';
```

El controlador declara `@RequirePermissions('work-order:read')`.

**Estados en `prisma/seed/minimal.sql`**, dentro del `INSERT` idempotente que ya existe
(`ON CONFLICT ("scope", "name") DO NOTHING`), con scope `WORK_ORDER`:

`PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION`, `FINISHED`,
`DELIVERED`, `INVOICED`, `CANCELLED`.

## 7. D-8a: hasta qué fecha se cuentan los días de atraso

Sin `delayed_at`, `0`. Con la marca, desde la entrega pactada hasta:

- **Estados abiertos:** la fecha del día.
- **`FINISHED`:** la fecha de entrada en `FINISHED`, tomada del historial.
- **`DELIVERED` e `INVOICED`:** conservan el valor congelado al entrar en `FINISHED`.
- **`CANCELLED` sin pasar por `FINISHED`:** la fecha de cancelación. Es el único cancelado posible (`06` §3.4).

Sin cambio de esquema. **Sin implementar:** `delayDays()` todavía devuelve `null` en los estados no abiertos, y
el contrato define un entero no nulo.

**Pendiente de aclaración normativa:** el contrato §3.17 (línea 7192) define `delayDays` "hasta la fecha del
día, si está demorada" y no menciona el congelamiento. No se modifica.

**Implementación:** paso 5b. Incluye el congelamiento de `delayDays`, el cambio en `ClockPort`, el mapper, las
pruebas de entidad y detalle, la cobertura que falta del escenario 34 y la integración del repositorio. Modifica
código de los pasos 1, 3 y 5 sin reabrirlos. El paso 6 necesita el 5b; el paso 4 no.

## 8. Archivos que se modificarían

Nuevos:

```
backend/src/subsystems/work-orders/core/domain/{entities,value-objects,errors,ports}/…
backend/src/subsystems/work-orders/core/application/use-cases/{list-work-orders,get-work-order-detail}.use-case.ts (+ spec)
backend/src/subsystems/work-orders/infrastructure/{persistence/{prisma,in-memory},acl,http}/…
backend/src/subsystems/work-orders/infrastructure/work-orders.module.ts
backend/src/subsystems/quoting/core/application/use-cases/…   (datos del ítem y `find-item-ids-by-description`)
backend/src/subsystems/quoting/core/domain/ports/work-order-item-reader.port.ts
backend/src/subsystems/quoting/infrastructure/persistence/{prisma,in-memory}/…   (lector)
backend/prisma/migrations/<nueva>/migration.sql
backend/test/modules/work-orders/work-orders.int.spec.ts
backend/test/shared/factories/work-order.factory.ts
```

| Existente | Cambio |
| --- | --- |
| `backend/src/app.module.ts` | Importa `WorkOrdersModule` |
| `backend/src/subsystems/quoting/infrastructure/quoting.module.ts` | Exporta los casos de uso de lectura |
| `backend/prisma/seed/minimal.sql` | Ocho estados `WORK_ORDER` |
| `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | Descriptiva |

`schema.prisma` no cambia.

## 9. Pasos

Tabla en `progreso.md`. Un paso por vez, con su corte. Todos necesitan el backend levantado para verificar.

| Paso | Necesita antes |
| --- | --- |
| 1 Dominio (sin número de OT ni el caso D-8) | — |
| 2 Lectura en `quoting`, piezas individuales | — |
| 3 Casos de uso y ACL | Pasos 1 y 2 |
| 4 Permiso y estados | La migración la crea y aplica el desarrollador |
| 5 Persistencia | Paso 4 |
| 5b D-8a | — |
| 6 HTTP y módulo | **Paso 5b** |
| 7 a 11 Integración, verificación, documentación, revisión, cierre | Paso 6 |

**Cierre:** HU-19 no se puede dar por completa sin la parte de conjuntos (HU-14.2). Los pasos llegan hasta
la entrega de piezas individuales; el cierre queda pendiente, salvo que se acepte una entrega parcial.

## 10. Qué se puede probar sin las otras HU

| Parte | Sin HU-23 | Sin HU-14.2 | Sin DTC-15 |
| --- | --- | --- | --- |
| Dominio y casos de uso, con fakes | Completo | Piezas individuales | Completo |
| Listado, filtros, orden, paginado, indicadores | OT insertadas por factory | No depende | Marca puesta por factory |
| Detalle de pieza individual | OT e historial por factory | No depende | Ídem |
| Detalle de conjunto | — | **No se hace** | — |
| Permisos y validaciones | Completo | No depende | No depende |

Integración posterior: con HU-23, que una OT creada por una orden de compra se consulte con su estado, fecha
pactada e historial; con HU-14.2, la lectura de conjuntos; con DTC-15, que la marca real se refleje; con
DTC-245, abrir y descargar los archivos.

Con datos reales, hasta que existan HU-23 y DTC-15 no se ve ninguna OT ni ninguna demora.

## 11. Pendientes

**Product Owner:**

Ninguna decisión funcional abierta.

**Resueltos el 2026-12-20:** D-7, D-8a, D-8b y D-9 (§2).

**Aclaración normativa pendiente:** contrato §3.17, `delayDays` frente al congelamiento de D-8a (§7).

**Documentales y de seguimiento:** DOC-41; diferencias de Jira con los esc. 8, 10 y 11 (las acciones del
esc. 10 quedan para el Sprint 5); P-15 figura abierto en el contrato; sprint de DTC-7 sin verificar; ADR-014 y
ADR-025 en "Propuesta"; fecha mal escrita en el ejemplo del contrato; mensajes de validación sin definir.

**Para DTC-245:** `404` o `403` para un rol sin acceso a un archivo; si el acceso del `JT` depende del estado
de la OT; `ADR-014:63` (`files` sin endpoints) frente a los cuatro del contrato.

## 12. Dependencias y riesgos

| HU | Relación |
| --- | --- |
| HU-23 (DTC-10) | Crea las OT: sumará un caso de uso en `work-orders` y la dependencia inversa (DA-01, DA-02) |
| HU-14.2 (DTC-230) | Bloquea la parte de conjuntos |
| HU-29 (DTC-15) | Pone la marca; comparte la regla de estados abiertos |
| DTC-245 | `/files` |

- **Rendimiento (D-11, A):** la lista de ids que devuelve `quoting` crece con el historial que coincida con
  la descripción. Se puede acortar a los ítems adjudicados. Si las mediciones lo justifican, se reevalúa B.
- Los datos insertados por factory pueden no coincidir con lo que escriba HU-23.
- Si HU-23 adjudica conjuntos antes de completar su lectura, esas OT quedarían mal servidas.
- Conflictos de merge en `quoting.module.ts`, `app.module.ts`, `minimal.sql` y el orden de migraciones.
- El listado cruza varias fuentes por página: hay que pedirlas en lote.
- `minimal.sql` corre en el deploy: los estados tienen que ser idempotentes.

## 13. Paso 3: implementado y verificado (2026-12-20)

### 13.1 `summary.delayed` (D-7 resuelta el 2026-12-20)

Cuenta las OT demoradas en cualquiera de los cuatro estados abiertos, con `MATERIAL_ORDERED` (contrato §3.17,
RN38, HU-29 esc. 3 y 10, PO). Los filtros de la consulta no lo alteran. `MATERIAL_ORDERED` no tiene contador
propio.

**Implementado** en `ListWorkOrders`: cuenta las de los cuatro estados abiertos, sin los filtros del listado,
con el `total` de una búsqueda propia (`orders.search`). El puerto y el repositorio no cambiaron.
**Verificado** con `verificar.mjs --rapido`: 1573/1573 unitarios, TypeScript y fronteras correctas. La lógica se
probó con pruebas unitarias. Los filtros de demora del repositorio tienen integración contra PostgreSQL (paso
5); el indicador completo todavía no tiene una prueba de integración propia.

### 13.2 De dónde sale el número de la OT (escenario 37)

`docs/database/cambios-bdd-sprint4.md`, BD4-08 (línea 66) y §6.4 (línea 275): **el número de la OT es
`work_order.id`** autoincremental, sin contador propio; `OT-0031` es `OT-` + `id`. El contrato (D-113) pide un
correlativo global y no dice dónde se guarda. El PO confirmó el formato sobre `work_order.id` (2026-12-20).

| Alternativa | Cambia el esquema | Observación |
| --- | --- | --- |
| A. `work_order.id` (BD4-08, ya diseñada) | No | Puede tener huecos, admitidos por BD4-08 |
| B. Contador propio (`work_order_counter` y columna) | Sí | Descartada en el diseño (línea 505), salvo que P-15 pida numeración sin huecos. La asigna HU-23 |
| C. Secuencia en una columna aparte | Sí | No evita huecos: no aporta sobre A |
| D. Calcularlo al leer, por orden de alta | No | Descartada: no es estable y es circular para desempatar |

**Elegida: A.** Los huecos están permitidos (BD4-08).

### 13.3 Qué es independiente y qué no

| Parte | Depende de |
| --- | --- |
| `WorkOrderStatus`: estados abiertos y visibles (aprobado) + `work-order-status.vo.spec.ts` | Nada |
| Puertos `QuotedItemDirectory` y `StaffDirectory`, sus fakes y los adaptadores ACL | Nada |
| `GetWorkOrderDetail` + spec (`delayDays` pasa como `null` hasta implementar D-8a; sin `code`) | Nada |
| `ListWorkOrders`: filtros, descripción antes de paginar, orden por alta, paginado, tres contadores por estado | Nada |
| Desempate por número (escenario 37): orden del repositorio y su test | Nada (hecho en el paso 5) |
| `summary.delayed` y su test (parte de los escenarios 9 y 36) | Nada (hecho el 2026-12-20) |

- **Bloque A** (primeras tres filas) se puede implementar completo.
- Paso 3 ✅ (2026-12-20). D-8a quedó fuera de su alcance: se implementa en el paso 5b.
- Después: el paso 6 necesita el paso 5b.

Los archivos previstos son los de §8 más `value-objects/work-order-status-change.vo.ts` y el spec del VO de
estado. `quoting` no cambia. El filtrado real es del paso 5: los escenarios 3, 34, 35 y 37 no tienen test de
integración en `tests.md`, y conviene sumar casos representativos en el paso 7 (cambio a aprobar).
