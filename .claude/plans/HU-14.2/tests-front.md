# Plan de tests del front — HU-14.2 Registrar componentes de conjunto

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo: `e2e/quotations/assembly-components/assembly-components.e2e.spec.ts` (abreviado `AC`), describe
`[DTC-230][CU-14.2] Componentes de conjunto`.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | `AC` › agregar un componente a un conjunto de 3 con 2 por conjunto: la lista muestra cantidad efectiva 6 y al confirmar el conjunto queda registrado con su componente | ✅ |
| 2 | E2E | `AC` › el componente pide "Cantidad por conjunto" (con la ayuda de la cantidad efectiva) y no pide cantidad ni plazo | ✅ |
| 3 | — | sin test en el navegador: la pantalla nunca envía `quantity` en un componente; lo valida el mock y el backend | — |
| 4 | — | ídem 3, con `deliveryDays` | — |
| 5 | E2E | `AC` › un componente nuevo arranca con los archivos del conjunto vinculados y se pueden cambiar | ✅ |
| 6 | E2E | `AC` › cantidad por conjunto vacía, 0, negativa o decimal: el mensaje del campo y no avanza (cubre 6 a 9) | ✅ |
| 7 | E2E | ídem 6 (mismo test) | ✅ |
| 8 | E2E | ídem 6 (mismo test) | ✅ |
| 9 | E2E | ídem 6 (mismo test) | ✅ |
| 10 | — | sin test en el navegador: el tope es del API; la pantalla no tiene tope propio | — |
| 11 | E2E | `AC` › cantidad por conjunto 1.000.001: el rechazo del API (DOC-53 c) se muestra y el conjunto no se registra | ✅ |
| 12 | E2E | `AC` › la lista de componentes muestra pieza, por conjunto, cantidad efectiva, costo total de cada uno (también los subcomponentes) y la suma | ✅ |
| 13 | E2E | `AC` › reductor del escenario 5: Eje 18.000, Carcasa 15.000, costo total 39.000 y precio unitario 13.000,00 en el resumen y en el borrador | ✅ |
| 14 | E2E | `AC` › componente Caja que es un conjunto con Tapa (4 por conjunto): cantidades efectivas 3 y 12, con la ruta y el nivel en el recuadro | ✅ |
| 15 | — | sin test en el navegador: la profundidad sin límite es una regla del backend; la recursión de la pantalla la prueba 14 | — |
| 16 | E2E | `AC` › editar el reductor de 3 a 5: efectivas 10 y 5, costo 51.000 y el aviso de revisar los costos de lote | ✅ |
| 17 | E2E | `AC` › editar la cantidad por conjunto de un componente con subcomponentes: se recalculan las efectivas y avisa "revisá los costos de lote" | ✅ |
| 18 | — | sin test en el navegador: forma del `PATCH` (`{ id }` solo); lo valida el mock | — |
| 19 | E2E | `AC` › eliminar un componente con subcomponentes: la confirmación los cuenta, se quitan y se recalcula la suma | ✅ |
| 20 | — | sin test en el navegador: conservar o borrar la pieza es del backend | — |
| 21 | E2E | `AC` › "Eliminar componente" sin confirmar conserva todo | ✅ |
| 22 | E2E | `AC` › "Cancelar componente" vuelve a la lista sin agregarlo, y cancelar el conjunto no registra ni el conjunto ni sus componentes (HU esc. 10 y 16) | ✅ |
| 23 | — | sin test en el navegador: atomicidad del alta ante un `404`; es del backend | — |
| 24 | E2E | `AC` › conjunto sin componentes: "Un conjunto tiene que tener al menos un componente: agregalo para continuar" y no avanza ni confirma | ✅ |
| 25 | E2E | `AC` › reparación sin componentes: el mensaje de la reparación | ✅ |
| 26 | E2E | `AC` › un componente de tipo conjunto sin subcomponentes no se puede agregar al conjunto | ✅ |
| 27 | → | ya cubierto por 24: la pantalla aplica la misma validación al editar | — |
| 28 | → | ya cubierto por 26 | — |
| 29 | — | sin test en el navegador: la pantalla siempre envía `components` en un conjunto (DOC-53 b) | — |
| 30 | E2E | `AC` › una reparación con componentes se confirma sin material propio | ✅ |
| 31 | E2E | `AC` › después de "Componentes", el conjunto carga material, procesos propios, tercerizados, pintura y repuestos propios, y el resumen los suma a los componentes | ✅ |
| 32 | E2E | `AC` › un conjunto sin costos propios se confirma: su costo es el de los componentes | ✅ |
| 33 | — | sin test en el navegador: la pantalla no puede armar un componente de costo 0 (material obligatorio en la pieza individual) | — |
| 34 | E2E | `AC` › en las condiciones comerciales y en el borrador, solo el conjunto tiene precio y descuento; los componentes no | ✅ |
| 35 | — | sin test en el navegador: la pantalla no ofrece descuento sobre un componente (DOC-53 d, lo valida el mock) | — |
| 36 | E2E | `AC` › la misma pieza existente (P-210) como componente de un segundo conjunto | ✅ |
| 37 | — | sin test en el navegador: unificar la pieza nueva repetida es del backend | — |
| 38 | → | ya cubierto por 1 (el componente usa una pieza nueva) | — |
| 39 | — | sin test en el navegador: el tipo sale de un selector cerrado | — |
| 40 | — | sin test en el navegador: la pantalla no envía `components` en una pieza individual | — |
| 41 | → | ya cubierto por `e2e/quotations/items/items.e2e.spec.ts` (alta de una pieza individual) | — |
| 42 | E2E | `AC` › un componente pieza individual sin material: "El material es obligatorio." y no se agrega | ✅ |
| 43 | — | sin test en el navegador: la pantalla valida antes de enviar; la ruta del error la valida el mock | — |
| 44 | — | ídem 43 | — |
| 45 | — | sin test en el navegador: la búsqueda de la pieza lo resuelve antes (como en HU-14.1) | — |
| 46 | — | ídem 45 | — |
| 47 | → | ya cubierto por `items.e2e.spec.ts` (archivo de otra pieza en "Plano del ítem") | — |
| 48 | — | sin test en el navegador: la búsqueda solo ofrece piezas de la fábrica | — |
| 49 | — | ídem 48 | — |
| 50 | — | sin test en el navegador: los selectores solo ofrecen registros existentes | — |
| 51 | — | sin test en el navegador: el selector de proveedor filtra por tipo | — |
| 52 | → | ya cubierto por `items.e2e.spec.ts` (una cotización que no es borrador vuelve a ella) | — |
| 53 | → | ya cubierto por `items.e2e.spec.ts` (cotización inexistente) | — |
| 54 | — | sin test en el navegador: la pantalla edita por el `PATCH` del conjunto | — |
| 55 | → | ya cubierto por `items.e2e.spec.ts` (ítem inexistente vuelve al borrador) | — |
| 56 | — | sin test en el navegador: forma del `PATCH`; lo valida el mock | — |
| 57 | — | ídem 56 | — |
| 58 | — | ídem 56 | — |
| 59 | — | ídem 40 | — |
| 60 | → | ya cubierto por 17 / 19 (editar agrega o modifica componentes) | — |
| 61 | — | ídem 56 | — |
| 62 | — | sin test en el navegador: atomicidad del backend | — |
| 63 | — | sin test en el navegador: la pantalla no envía un `PATCH` vacío (sin cambios vuelve sin llamar) | — |
| 64 | E2E | `AC` › eliminar un conjunto desde el borrador: se va con sus componentes y se recalculan los totales | ✅ (ya pasa: la baja desde el borrador es de HU-14.1; el mock se lleva el árbol) |
| 65 | — | sin test en el navegador: la pantalla no ofrece eliminar un componente por esa vía (DOC-53 e) | — |
| 66 | → | ya cubierto por `items.e2e.spec.ts` (eliminar ítem) | — |
| 67 | — | sin test en el navegador: rutas con números | — |
| 68 | → | ya cubierto por `items.e2e.spec.ts` (rol sin `EC` no entra a la carga) | — |
| 69 | → | ya cubierto por los E2E de sesión (`e2e/auth/`) | — |
| 70 | → | ya cubierto por `commercial-conditions.e2e.spec.ts` (el descuento general alcanza a los ítems nuevos) | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/assembly-components/assembly-components.e2e.spec.ts`
- Etiqueta: `@sprint4` · Jira: `DTC-230` · CU: `CU-14.2`
- Mocks de la feature: `frontend/src/features/quotations/api/quotations.mocks.ts`, `quotations.db.ts`; piezas en
  `frontend/src/features/parts/api/parts.db.ts`
- Usuarios de prueba por rol: el `EC` de `e2e/support/session.ts` (el mismo de `e2e/quotations/items/`)
- Ruta nueva: ninguna. Todo pasa en `/cotizar/borrador/:id/items/nuevo` y `/cotizar/borrador/:id/items/:itemId`
  (rutas de `e2e/support/routes.ts`); el componente se carga dentro de la misma pantalla, sin cambiar la URL.
- Textos: los del prototipo V4.0 (paso "Componentes", recuadro "Agregando un componente a «…»", "Agregar al
  conjunto", "Guardar componente", "Cancelar componente", "Eliminar componente", "Suma de los componentes").

## Faltan en los mocks

Nada (informe del autor-e2e, 2026-12-17). Los tests usan el borrador COT-107-1 (id 15 por el orden de la semilla), P-210 sin revisión y RED-100 rev A.

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 23 (26 escenarios: 6 a 9 en uno solo) | 23 |
| Escenarios sin test (—) | 31 | 31 |
| Ya cubiertos (→) | 13 | 13 |

## Revisión manual

- El recuadro del componente, la barra de pasos interna y la tabla con subcomponentes contra el prototipo
  V4.0 (captura antes del corte del paso 6). Hecha: capturas de la lista de la Transmisión y del recuadro de la Caja.
