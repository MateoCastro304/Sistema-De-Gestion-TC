# Órdenes de trabajo (DTC-7, CU-19)

Esta feature tiene la consulta de las órdenes de trabajo (OT): el listado con los indicadores del taller y el detalle de solo lectura. La fuente de verdad es el contrato vigente, §3.17 (`GET /work-orders` y `GET /work-orders/{id}`). Las pantallas y sus textos salen del prototipo. Las OT se crean al registrar la orden de compra de una cotización (CU-23, en `quotations/`).

| Ruta | Pantalla | Roles |
| --- | --- | --- |
| `/ordenes-de-trabajo` | Listado ("Órdenes de trabajo"), en el grupo "Taller" del menú. Es el inicio del Jefe de Taller | `MODULE_ROLES.workOrders` (`JT` y `ERP`, D-114) |
| `/ordenes-de-trabajo/:id` | Detalle de una OT | `MODULE_ROLES.workOrders` |

## Cómo funciona

| Parte | Qué hace | Dónde |
| --- | --- | --- |
| Listado | Por defecto, las en curso (sin Facturado ni Cancelado), de la más reciente a la más antigua. Filtro "En curso", "Demoradas" o uno de los ocho estados; orden "Más recientes / Más antiguas primero"; búsqueda por descripción con 300 ms de espera. Paginado de a `DEFAULT_PAGE_SIZE` | `pages/WorkOrdersPage.tsx`, `components/WorkOrdersToolbar.tsx`, `WorkOrdersTable.tsx` |
| Encabezado | "N órdenes de trabajo en curso": el total de la consulta sin filtros, que no cambia al filtrar (prototipo) | `pages/WorkOrdersPage.tsx` |
| Indicadores | "Por comprar material", "Por construir", "En construcción" y "Demorados", del `summary` de la respuesta (sobre todas las OT). Al tocar uno filtra; tocar el activo vuelve a "En curso" | `components/WorkOrderIndicators.tsx` |
| Demora | La marca "Demorada · N días de atraso" se muestra solo en los cuatro estados abiertos (D-125) y no cambia el estado. El aviso del detalle nombra el estado real de la OT (decisión del desarrollador; el prototipo dice siempre "En construcción") | `utils/delay.ts`, `components/WorkOrderStatusBadges.tsx` |
| Detalle | Datos de la orden, hoja de ruta (el plan cotizado, sin importes ni la columna "Estado" de los pasos, que es de CU-27), plano y archivos del ítem y sus componentes (solo lectura, con "Ver en grande") e historial (lo más reciente primero, con "Marcada como demorada" del control diario) | `pages/WorkOrderDetailPage.tsx`, `components/WorkOrderData.tsx`, `RouteSheet.tsx`, `WorkOrderDocuments.tsx`, `WorkOrderHistory.tsx` |
| Acciones "A futuro" | Las de cada estado (CU-25 a CU-32) se muestran con la etiqueta "A futuro" y solo avisan "… (CU-xx) es del próximo sprint." | `components/FutureActions.tsx` |

Sin importes en ningún lado (RN42, D-115): los tipos no tienen esos campos.

El aspecto es el de los listados del Sprint 4 del prototipo: `AppLayout` le pone al `main` `main--lista main--legible` en el listado y `main--legible` en el detalle (fila que se marca al pasar el mouse, N.º en azul, letra más grande y oscura). Los estados son `status-badge` con el tono del prototipo (`components/WorkOrderStatusBadges.tsx`).

Las fechas sin hora ("Entrega pactada") se muestran tal cual; las con hora ("Alta de la orden", el historial), en la hora de Córdoba (`utils/dates.ts`, `@/shared/lib/dates`).

Los mocks están en `api/work-orders.{db,mocks}.ts`: las OT salen de los ítems adjudicados de `quotations.db.ts` y cada lectura simula el control diario (ver `docs/arquitectura/frontend-mocks.md`, "Órdenes de trabajo").

## Textos propios

Los que no están en el prototipo ni en el contrato: "No se encontró la orden de trabajo." (el detalle de una OT inexistente), "No se pudieron cargar las órdenes de trabajo." y "No se pudo cargar la orden de trabajo." (con "Reintentar" en el listado), "Cargando la orden de trabajo…", y en "Plano y archivos" el nombre del componente delante del grupo y el tamaño de sus archivos.

## Fuera de alcance

- Las acciones de cada estado (CU-24 a CU-32): solo se muestran como "A futuro".
- El aviso de una OT cancelada con su motivo: el contrato devuelve `cancellationReason` en `null` en el Sprint 4 (la cancelación es CU-24).
- La columna "Estado" de los pasos de la hoja de ruta (CU-27).
