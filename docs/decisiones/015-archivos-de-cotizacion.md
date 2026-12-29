# ADR-015 — Archivos de las solicitudes, piezas e ítems de cotización

**Fecha:** 2026-12  
**Estado:** Aceptada (05/12/2026)  
**Responsables de la decisión:** Equipo técnico

---

## Contexto y problema

[ADR-014](014-subsistemas.md) define el subsistema `files` y la tabla `file`. Cada archivo pertenece a **una** entidad mediante una FK polimórfica (`entity_type` + `entity_id`). El subsistema dueño de la entidad la valida y después registra el archivo en `files` por su ACL. `files` no ofrece un alta genérica.

El contrato del Sprint 3 ([`API_CONTRACT_SPRINT_3.md`](../api-contract/API_CONTRACT_SPRINT_3.md), sección 3.15, y la tarea DTC-245) suma tres necesidades que ADR-014 no cubre:

- **La subida es directa a S3 y posterior al alta de la solicitud** (D-57, D-87). Primero se registra la solicitud, después se pide la subida de cada archivo, el navegador lo sube con una URL firmada y se confirma. No hay archivos sin entidad.
- **La pieza acumula su documentación** (D-94). Un archivo de una solicitud queda asociado a la pieza del primer ítem que lo usa, y se asocia **como máximo a una pieza**. Los planos de una pieza a lo largo del tiempo son los archivos asociados a ella, aunque hayan llegado en solicitudes distintas.
- **Cada ítem conserva qué archivos usó** (RN47). Un mismo archivo lo usan varios ítems: dos cotizaciones de la misma solicitud, o la misma pieza dos veces en una cotización (HU-14.1, escenario 13).

ADR-014 descartó, para la **pertenencia** de los archivos, las tablas puente con FK real (`part_file`, `quote_request_file`…). Hace falta fijar cómo se representan estas asociaciones sin contradecirlo.

## Alternativas consideradas

| Alternativa | Por qué no se propone |
| --- | --- |
| Tabla puente `part_file` (muchos a muchos entre pieza y archivo) | Un archivo es de una sola pieza (D-94): la relación es de uno a muchos y no necesita tabla puente |
| Cambiar la entidad del archivo a `PART` al vincularlo a un ítem | El archivo dejaría de pertenecer a su solicitud y no aparecería en su documentación |
| Subir los archivos antes del alta de la solicitud, sueltos | Quedan archivos sin entidad hasta el alta y hay que limpiarlos si se cancela. El equipo lo descartó (D-57, D-87) |
| Derivar los archivos del ítem de los de su pieza en la solicitud | Dos ítems de la misma pieza no podrían usar archivos distintos, como permite el prototipo |

## Decisión

Aprobada por el equipo el 05/12/2026.

1. **La pertenencia no cambia.** Un archivo pertenece a una sola entidad por la FK polimórfica de ADR-014. Los de la documentación de una solicitud tienen `entity_type = QUOTE_REQUEST` desde que se crean. `entity_type` y `entity_id` siguen siendo obligatorios: no hay archivos sueltos.
2. **La subida la inicia el dueño de la entidad.** `quoting` valida la solicitud (que exista y esté abierta, y el permiso) y, por su ACL, invoca el caso de uso de `files` que registra el archivo y devuelve la URL firmada de subida. La confirmación sigue el mismo camino. `files` sigue sin exponer un alta genérica.
3. **Asociación con la pieza: columna `file.part_id`.** Es una FK opcional de `file` hacia `part`, una tabla de `quoting`. Es una asociación, no la pertenencia: el archivo sigue siendo de su solicitud. La escribe `files`, a pedido de `quoting` por su ACL, al vincular el archivo a un ítem por primera vez. Si la pieza se elimina (RN47), `part_id` pasa a `NULL`.
4. **Uso por los ítems: tabla `quoted_item_file`.** Es una tabla de `quoting` con clave `(quote_item_id, file_id)` y FK hacia `file`. Registra qué archivos usó cada ítem. Tampoco es pertenencia: por eso no es la alternativa que ADR-014 descartó.
5. **Lectura.** Las vistas previas y la descarga (`/files/{fileId}…`) son de `files`. El acceso se decide por rol (`ERP` o `EC` para los archivos de solicitudes) sin consultar a `quoting`.

## Consecuencias

- `files` no depende de ningún otro subsistema: `quoting` lo invoca por su ACL para registrar, confirmar y asociar a una pieza.
- Hay dos FK entre subsistemas, permitidas por ADR-014: `file.part_id → part` y `quoted_item_file.file_id → file`.
- La integridad de `file.entity_id` sigue sin estar garantizada por la base, como en ADR-014. La de `file.part_id` y `quoted_item_file`, sí.
- La regla "un archivo de otra pieza no se vincula" (`409 FILE_BELONGS_TO_OTHER_PART`) la decide `quoting` antes de pedir la asociación. La FK no la expresa.
- Las subidas sin confirmar quedan como registros de su solicitud que no se muestran. Su limpieza a las 24 horas es una tarea programada de `files`. Además, la regla de expiración del bucket de subidas borra al día lo subido, aunque la tarea falle ([ADR-024](024-almacenamiento-de-objetos.md)).

## Referencias y pendientes

- [ADR-014](014-subsistemas.md), [arquitectura del backend](../arquitectura/backend.md#archivos).
- Contrato del Sprint 3: sección 3.15 y decisiones D-57, D-83 a D-95.
- Tarea [`task-archivos-y-previsualizaciones.md`](../dominio/historias-de-usuario/sprint3/task-archivos-y-previsualizaciones.md) (DTC-245).
- Diseño de la base: [`cambios-bdd-sprint3.md`](../database/cambios-bdd-sprint3.md).
- **Pendiente aparte:** la cola de tareas y los conversores de las vistas previas necesitan su propio ADR (P-09 del contrato).
- **Si se aprueba,** la sección "Archivos" de la arquitectura del backend y la de ADR-014 pueden remitir a este ADR.
