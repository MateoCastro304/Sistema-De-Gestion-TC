# Plan técnico — HU-19 Consultar Órdenes de Trabajo

Fecha: 2026-12-19 · Estado: **aprobado como plan de trabajo** (2026-12-19). La implementación y la ejecución
de sus pasos **no están autorizadas**.
Base: `escenarios.md` e inspección del código de esta rama, sin ejecutar nada. Tests: `tests.md`.

## 1. Alcance

Consulta de solo lectura: `GET /work-orders` y `GET /work-orders/{workOrderId}`.

**Se hace ahora:** OT de piezas individuales.
**Se difiere hasta HU-14.2:** lectura de componentes de conjuntos.
**Fuera:** `/files` (DTC-245), alta, avance o cancelación de OT, control diario (DTC-15), hoja de ruta real,
vistas previas y cambios en contrato, ADR, matrices o `docs/dominio/`.

## 2. Definiciones del desarrollador (2026-12-19)

| D | Definición |
| --- | --- |
| 1 | Demora en `PENDING_MATERIAL_PURCHASE`, `MATERIAL_ORDERED`, `PENDING_CONSTRUCTION`, `IN_CONSTRUCTION` |
| 2 | La API no devuelve acciones; la pantalla las deduce del estado |
| 3 | Ningún rol recibe información económica |
| 4 | Acceden `JT` y `ERP`. DOC-41 queda como inconsistencia documental |
| 5 | `/files` fuera de HU-19: DTC-245 |
| 6 | La demora se refleja cuando corre el control diario |
| 7 | `MATERIAL_ORDERED` fuera de los indicadores hasta aclaración |
| 8 | **Pendiente del Product Owner** |
| 9 | **Pendiente del Product Owner** (P-15) |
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

## 7. Efecto de D-8 y D-9 pendientes

No se fija ningún valor provisorio.

| Qué | Se puede hacer | Queda bloqueado |
| --- | --- | --- |
| D-8, `delayDays` | OT sin marca (0) y con marca en un estado abierto (contrato línea 7192) | El valor en una OT ya no abierta con marca: ni se define ni se prueba |
| D-9, `code` | Todo lo que no muestre el número | Cómo se arma `code`: está en las dos respuestas |

**Consecuencia:** el paso 6 (respuestas HTTP) necesita las dos respuestas, o que autorices expresamente otra
cosa. Los pasos 1 a 5 no.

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
| 6 HTTP y módulo | **D-8 y D-9** |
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

1. **D-7:** ¿las OT en "Material pedido" se cuentan en algún indicador?
2. **D-8:** en una OT con marca que ya no está abierta (finalizada, entregada, facturada o cancelada), ¿los días de atraso siguen contando, pasan a 0 o se
   congelan?
3. **D-9 / P-15:** ¿cuál es el formato del número de OT? El contrato usa `OT-0031` (D-113) y lo deja a
   confirmar.

**Documentales y de seguimiento:** DOC-41; diferencias de Jira con los esc. 8, 10 y 11; sprint de DTC-7 sin
verificar; ADR-014 y ADR-025 en "Propuesta"; fecha mal escrita en el ejemplo del contrato; mensajes de
validación sin definir.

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

## 13. Paso 3: propuesta actualizada (2026-12-19, implementación no autorizada)

### 13.1 Conflicto D-7 contra el contrato (pendiente del Product Owner)

| Fuente | Qué dice |
| --- | --- |
| D-7 (§2) | `MATERIAL_ORDERED` fuera de los indicadores hasta aclaración |
| Contrato §3.17, `summary` | `delayed`: demoradas en un estado abierto; los abiertos incluyen `MATERIAL_ORDERED` (RN38, D-1) |

- **Impacto:** solo `summary.delayed`. Los tres contadores por estado no cambian: el contrato tampoco tiene
  uno para `MATERIAL_ORDERED`. El filtro `delayed=true` incluye los cuatro estados (D-1 y contrato). Si el
  indicador excluye `MATERIAL_ORDERED`, el número "Demorados" y la lista que abre al tocarlo no coinciden.
- **Alcance práctico:** en el Sprint 4 las OT no avanzan (CU-26 es posterior): solo se vería con datos
  insertados por factory.
- **Pregunta para el PO:** una OT en "Material pedido" y demorada, ¿se cuenta en el indicador "Demorados"?
- Mientras no responda, **no se implementa `summary.delayed`**.

### 13.2 De dónde sale el número de la OT (escenario 37)

`docs/database/cambios-bdd-sprint4.md`, BD4-08 (línea 66) y §6.4 (línea 275): **el número de la OT es
`work_order.id`** autoincremental, sin contador propio; `OT-0031` es `OT-` + `id`. El contrato (D-113) pide un
correlativo global y no dice dónde se guarda. P-15 / BD4-P9 siguen abiertos: formato y continuidad.

| Alternativa | Cambia el esquema | Observación |
| --- | --- | --- |
| A. `work_order.id` (BD4-08, ya diseñada) | No | Puede tener huecos, admitidos por BD4-08 |
| B. Contador propio (`work_order_counter` y columna) | Sí | Descartada en el diseño (línea 505), salvo que P-15 pida numeración sin huecos. La asigna HU-23 |
| C. Secuencia en una columna aparte | Sí | No evita huecos: no aporta sobre A |
| D. Calcularlo al leer, por orden de alta | No | Descartada: no es estable y es circular para desempatar |

Recomendación: A. **Sin confirmar por el desarrollador.** Si P-15 cambia solo el formato, el orden no cambia;
si pide numeración sin huecos, cambian el esquema y el desempate.

### 13.3 Qué es independiente y qué no

| Parte | Depende de |
| --- | --- |
| `WorkOrderStatus`: estados abiertos y visibles (aprobado) + `work-order-status.vo.spec.ts` | Nada |
| Puertos `QuotedItemDirectory` y `StaffDirectory`, sus fakes y los adaptadores ACL | Nada |
| `GetWorkOrderDetail` + spec (`delayDays` pasa como `null` en los casos de D-8; sin `code`) | Nada |
| `ListWorkOrders`: filtros, descripción antes de paginar, orden por alta, paginado, tres contadores por estado | Nada |
| Desempate por número (escenario 37): orden del repositorio y su test | Confirmar 13.2 |
| `summary.delayed` y su test (parte de los escenarios 9 y 36) | PO (13.1) |

- **Bloque A** (primeras tres filas) se puede implementar completo.
- **Bloque B** (`ListWorkOrders`) se puede implementar sin el desempate ni `summary.delayed`; el paso 3 queda
  🔄 hasta completarlo.
- Después: el paso 5 necesita 13.2 (orden) y 13.1 (consulta del indicador); el paso 6, además, D-8 y D-9.

Los archivos previstos son los de §8 más `value-objects/work-order-status-change.vo.ts` y el spec del VO de
estado. `quoting` no cambia. El filtrado real es del paso 5: los escenarios 3, 34, 35 y 37 no tienen test de
integración en `tests.md`, y conviene sumar casos representativos en el paso 7 (cambio a aprobar).
