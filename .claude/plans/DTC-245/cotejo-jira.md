# Cotejo con Jira — DTC-245 (Archivos y previsualizaciones)

Fecha: 18/12/2026 · Issue: DTC-245 · Veredicto: **resuelto** (decisión del desarrollador, ver abajo)

Comparados: título, historia (contexto), sprint y los 17 escenarios de aceptación, además de los apartados de
formatos, flujo, API y requisitos no funcionales. Salvo lo que sigue, el texto de `docs/` y el de Jira coinciden
(las diferencias de formato no cuentan).

## Diferencias

| # | Campo | Dice `docs/` | Dice Jira | Causa probable | Resolución propuesta |
| --- | --- | --- | --- | --- | --- |
| 1 | sprint | `task-archivos-y-previsualizaciones.md`, línea 3: «**Sprint:** 3» | Sprint de la tarea: «DTC Sprint 4» (13/12 al 27/12/2026; estado «En curso») | Ya decidido en el contrato vigente: «la tarea de archivos que sigue en curso (DTC-245)» (`API_CONTRACT_SPRINT_4.md:31`, D-98). La tarea se arrastró del Sprint 3 al 4 | Gana el contrato: pasar la línea 3 de la task a «**Sprint:** 4». Es normativa: la autoriza el desarrollador. El archivo puede quedar en `sprint3/` (ahí lo citan HU-13, HU-14.1, ADR-015 y ADR-017) |

### No es una diferencia entre las dos fuentes, pero las dos están atrasadas (DOC-52, ya abierta)

La task y Jira dicen lo mismo, y las dos siguen citando el contrato del Sprint 3:

- Escenario 16: «sin rol Encargado de Recepción ni Encargado de Cotización, el archivo no existe». El contrato
  vigente le da al `JT` la lectura de los archivos del ítem de una orden de trabajo y de sus componentes
  (D-110, D-123; `API_CONTRACT_SPRINT_4.md:8452` y `:8465`).
- «Fuera de alcance»: «el Jefe de Taller no tiene acceso a los archivos en este sprint».
- El enlace al contrato apunta a `API_CONTRACT_SPRINT_3.md`; el vigente es el 4.

Esto cambia el control de acceso de `GET /files/**` (qué roles ven qué archivo), así que condiciona el diseño.
Propuesta del backend: el contrato vigente manda (el `JT` lee los archivos de sus OT). La actualización de la
task y de Jira ya está propuesta en DOC-52.

## Texto propuesto para Jira

Solo si el desarrollador decide actualizar Jira por DOC-52 (campo por campo, con su confirmación).

> **DTC-245 · Descripción (referencia al contrato)**
> «Contrato de la API: `docs/api-contract/API_CONTRACT_SPRINT_4.md`, sección 3.15; decisiones D-57 a D-59 y D-83 a D-95 (sección 8), más D-110 y D-123.»
>
> **DTC-245 · Escenario 16 (agregar al final)**
> «Excepción: el Jefe de Taller accede a los archivos vinculados al ítem de sus órdenes de trabajo y a los de sus componentes (D-110, D-123).»
>
> **DTC-245 · Fuera de alcance**
> Reemplazar «el Jefe de Taller no tiene acceso a los archivos en este sprint (lo tendrá con las órdenes de trabajo)» por «el Jefe de Taller accede solo a los archivos de sus órdenes de trabajo (ítem y componentes)».

## Preguntas para el Product Owner

Ninguna: lo del Jefe de Taller ya lo definió el equipo (D-110 y D-123, 15/12/2026).

## Decisión del desarrollador

18/12/2026:

- **Diferencia 1 (sprint):** aceptada. La tarea empezó en el Sprint 3 y se pasó al 4; no hace falta mover el archivo
  de `sprint3/`. No se edita la línea 3 de la task.
- **Jefe de Taller (DOC-52):** el `JT` accede solo a los archivos de **planos o relacionados al trabajo**. **Nada
  comercial**: ni el documento de la cotización, ni la nota de pedido, ni la orden de compra. La propuesta de
  texto para Jira de arriba queda corregida con esta salvedad si se decide aplicarla (no se aplicó nada en Jira).
