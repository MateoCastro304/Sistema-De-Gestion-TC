# Piezas

Por ahora, solo las búsquedas de piezas que usa la carga del ítem de cotización (DTC-228 · CU-14.1). La pieza no tiene pantallas propias: se registra y se elimina con los ítems (RN47). El historial de cotizaciones de una pieza (CU-16, DTC-4) se pide acá (`GET /factories/{id}/parts/history`, `usePartHistory`) y lo muestra `quotations/` (`PartHistory`). La fuente de verdad es el contrato vigente (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto), §3.13.

| Archivo | Para qué sirve |
| --- | --- |
| `types/part.ts` | `Part`, la pieza de un ítem (`ItemPart`, con `otherItemCount`, D-97) y los resultados de las búsquedas |
| `api/parts.api.ts` | `GET /factories/{id}/parts` (por número de plano, revisión y variante) `GET /factories/{id}/parts/without-drawing` y `GET /factories/{id}/parts/history` (`getPartHistory`) |
| `api/parts.keys.ts`, `api/parts.queries.ts` | Claves y hooks de TanStack Query: `usePartSearch`, `usePartsWithoutDrawing` y `usePartHistory` |
| `api/parts.db.ts`, `api/parts.mocks.ts` | Mocks (ver `docs/arquitectura/frontend-mocks.md`). La tabla de piezas la lee también el mock de cotizaciones |

Solo para el Encargado de Cotización (`EC`). Los tests están en `e2e/quotations/items/`, con la carga del ítem.
