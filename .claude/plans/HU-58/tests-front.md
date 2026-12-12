# Plan de tests del front — HU-58 Fix de fábricas: código, condición de pago, baja y reactivación

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

`escenarios.md` describe la API (130 filas). Los escenarios de pantalla de la HU que no tienen fila propia
van al final como `FIX n` (escenario n de `fix-fabricas-codigo-condicion-de-pago-y-baja.md`).

Archivos: **F** = `e2e/catalogs/customers/factories.e2e.spec.ts` · **C** = `e2e/catalogs/customers/customers.e2e.spec.ts`.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | F › alta › registra una fábrica con código en minúsculas, sin CUIT ni dirección (queda "MSJ", toast "Fábrica creada. Ya podés cargar sus encargados.") | ✅ |
| 2 | — | sin test en el navegador: la forma del CUIT en la respuesta es del backend; la pantalla lo muestra con guiones | — |
| 3 | E2E | F › alta › rechaza códigos con otro formato ("OX", "OXYC", "O-X") | ✅ |
| 4 | → | ya cubierto por F › rechaza códigos con otro formato | — |
| 5 | → | ya cubierto por F › rechaza códigos con otro formato | — |
| 6 | E2E | F › alta › marca los obligatorios (nombre, código, rubro) | ✅ |
| 7 | → | ya cubierto por F › marca los obligatorios (el formulario recorta los espacios) | — |
| 8 | E2E | F › alta › informa el código, el CUIT y el nombre ya usados (código "oxy") | ✅ |
| 9 | E2E | F › alta › no reutiliza el código de una fábrica dada de baja (TDV) | ✅ |
| 10 | → | ya cubierto por F › registra una fábrica … sin CUIT | — |
| 11 | E2E | F › alta › valida el formato del CUIT | ✅ |
| 12 | → | ya cubierto por F › valida el formato del CUIT (un CUIT con el verificador mal) | — |
| 13 | → | ya cubierto por F › informa el código, el CUIT y el nombre ya usados | — |
| 14 | → | ya cubierto por F › marca los obligatorios | — |
| 15 | — | sin test en el navegador: el largo máximo lo frena el formulario; no hay escenario de pantalla | — |
| 16 | → | ya cubierto por F › informa el código, el CUIT y el nombre ya usados | — |
| 17 | — | sin test en el navegador: regla de unicidad del backend (el mock la reproduce) | — |
| 18 | → | ya cubierto por F › marca los obligatorios | — |
| 19 | — | sin test en el navegador: el selector solo ofrece rubros activos | — |
| 20 | — | ídem 15 | — |
| 21 | — | ídem 15 | — |
| 22 | → | ya cubierto por F › registra una fábrica … (sin condición de pago) | — |
| 23 | — | sin test en el navegador: la pantalla no manda campos desconocidos | — |
| 24 | — | sin test en el navegador: los roles que no son ERP no ven el módulo (guardas del router, Sprint 2) | — |
| 25 | — | ídem 24 (sin sesión) | — |
| 26 | E2E | F › reactivación › registra de nuevo una fábrica dada de baja con su CUIT y la reactiva con sus encargados | ✅ |
| 27 | → | ya cubierto por F › reactivación (se escribe el código en minúsculas) | — |
| 28 | E2E | F › reactivación › informa que el código no coincide con el de la fábrica dada de baja | ✅ |
| 29 | → | ya cubierto por F › marca los obligatorios | — |
| 30 | → | ya cubierto por F › reactivación (vuelve el encargado de la cascada) | — |
| 31 | — | sin test en el navegador: regla de la transacción del backend | — |
| 32 | — | ídem 31 | — |
| 33 | — | ídem 31 | — |
| 34 | — | ídem 17 | — |
| 35 | — | ídem 19 | — |
| 36 | → | ya cubierto por F › informa el código, el CUIT y el nombre ya usados | — |
| 37 | — | ídem 31 | — |
| 38 | — | ídem 31 | — |
| 39 | — | ídem 31 | — |
| 40 | — | ídem 24 | — |
| 41 | E2E | F › listado › muestra solo las activas, con código y cantidad de encargados activos, y el total de activas | ✅ |
| 42 | E2E | F › listado › "Incluir dadas de baja" las muestra con la etiqueta "Dada de baja" | ✅ |
| 43 | E2E | F › listado › busca por nombre, código y CUIT, y filtra por rubro | ✅ |
| 44 | → | ya cubierto por F › busca por nombre, código y CUIT (CUIT con guiones) | — |
| 45 | → | ya cubierto por F › … y filtra por rubro | — |
| 46 | — | sin test en el navegador: el selector solo ofrece rubros existentes | — |
| 47 | → | ya cubierto por F › muestra solo las activas … y el total de activas | — |
| 48 | — | sin test en el navegador: validación de parámetros del backend | — |
| 49 | — | ídem 48 | — |
| 50 | — | ídem 48 | — |
| 51 | — | ídem 48 | — |
| 52 | → | ya cubierto por F › muestra solo las activas, con … cantidad de encargados activos | — |
| 53 | → | ya cubierto por F › muestra solo las activas | — |
| 54 | — | sin test en el navegador: el EC lee fábricas desde el filtro de cotizaciones (HU-15), que no es de esta HU | — |
| 55 | — | ídem 24 | — |
| 56 | — | ídem 24 | — |
| 57 | → | ya cubierto por F › modificación (abre el detalle) | — |
| 58 | E2E | F › detalle › una fábrica dada de baja muestra el aviso, sin acciones, y sus encargados dados de baja | ✅ |
| 59 | E2E | F › detalle › sin condición de pago muestra "Sin condición de pago registrada." | ✅ |
| 60 | E2E | F › detalle › una fábrica que no existe muestra "No encontramos la fábrica que buscabas." | ✅ |
| 61 | — | ídem 48 | — |
| 62 | — | ídem 24 | — |
| 63 | — | ídem 24 | — |
| 64 | E2E | F › modificación › el código se muestra bloqueado y se modifican los datos y la condición de pago | ✅ |
| 65 | → | ya cubierto por F › modificación … y la condición de pago | — |
| 66 | — | sin test en el navegador: regla de cotizaciones del backend | — |
| 67 | E2E | F › modificación › agrega y borra el CUIT, y no acepta uno ya usado | ✅ |
| 68 | → | ya cubierto por F › agrega y borra el CUIT | — |
| 69 | — | sin test en el navegador: la pantalla no manda el código al modificar | — |
| 70 | — | sin test en el navegador: la pantalla siempre manda los datos del formulario | — |
| 71 | → | ya cubierto por F › valida el formato del CUIT (mismo esquema en alta y modificación) | — |
| 72 | — | ídem 15 y 19 | — |
| 73 | → | ya cubierto por F › … y no acepta uno ya usado | — |
| 74 | → | ya cubierto por F › informa el código, el CUIT y el nombre ya usados (mismo manejo del 409) | — |
| 75 | — | ídem 17 | — |
| 76 | → | ya cubierto por F › una fábrica dada de baja … sin acciones | — |
| 77 | — | ídem 76: la pantalla no ofrece modificarla | — |
| 78 | — | ídem 48 | — |
| 79 | — | sin test en el navegador: 404 al guardar una fábrica que otro borró (no hay borrado físico) | — |
| 80 | — | ídem 48 | — |
| 81 | — | ídem 24 | — |
| 82 | — | ídem 24 | — |
| 83 | E2E | F › baja › da de baja una fábrica sin encargados activos, con motivo | ✅ |
| 84 | E2E | F › baja › da de baja una fábrica junto con sus encargados activos | ✅ |
| 85 | → | ya cubierto por F › una fábrica dada de baja … y sus encargados dados de baja | — |
| 86 | — | ídem 31 | — |
| 87 | → | ya cubierto por F › da de baja una fábrica junto con sus encargados (sin motivo) | — |
| 88 | — | sin test en el navegador: la pantalla no manda un cuerpo vacío | — |
| 89 | — | ídem 15 | — |
| 90 | E2E | F › baja › no da de baja una fábrica con cotizaciones en curso y las lista | ✅ |
| 91 | → | ya cubierto por F › no da de baja una fábrica con cotizaciones en curso | — |
| 92 | — | sin test en el navegador: qué cotizaciones bloquean lo decide el backend | — |
| 93 | — | ídem 92 | — |
| 94 | — | ídem 92 | — |
| 95 | → | ya cubierto por F › no da de baja … (los encargados siguen activos) | — |
| 96 | → | ya cubierto por F › da de baja una fábrica junto con sus encargados activos | — |
| 97 | → | ya cubierto por F › una fábrica dada de baja … sin acciones | — |
| 98 | — | ídem 97 | — |
| 99 | — | ídem 48 | — |
| 100 | — | ídem 79 | — |
| 101 | — | ídem 48 | — |
| 102 | — | ídem 24 | — |
| 103 | — | ídem 24 | — |
| 104 | → | ya cubierto por F › una fábrica dada de baja … y sus encargados dados de baja | — |
| 105 | → | ya cubierto por F › una fábrica dada de baja … sin acciones (no ofrece "Agregar encargado") | — |
| 106 | — | ídem 79 | — |
| 107 | E2E | C › el encargado de una fábrica dada de baja muestra que no se puede reactivar | ✅ |
| 108 | → | ya cubierto por C › el encargado de una fábrica dada de baja … (sin acciones) | — |
| 109 | E2E | C › da de baja un encargado y deja de listarse (Sprint 1, ahora con `DELETE`) | ✅ |
| 110 | — | sin test en el navegador: la pantalla no pide motivo para el encargado (prototipo) | — |
| 111 | — | sin test en el navegador: un encargado inactivo no ofrece "Eliminar" | — |
| 112 | — | ídem 79 | — |
| 113 | — | ídem 48 | — |
| 114 | — | ídem 24 | — |
| 115 | — | ídem 24 | — |
| 116 | — | sin test en el navegador: rutas que la pantalla ya no usa | — |
| 117 | E2E | C › lista los encargados activos con su fábrica y busca por apellido, mail o fábrica | ✅ |
| 118 | → | ya cubierto por C › lista los encargados activos con su fábrica | — |
| 119 | → | ya cubierto por F › una fábrica dada de baja … y sus encargados dados de baja ("Incluir dados de baja") | — |
| 120 | → | ya cubierto por los tests que listan los encargados de una fábrica (filtro por `factoryId`: F › detalle y la ventana de baja con sus encargados activos) | — |
| 121 | — | ídem 46 | — |
| 122 | → | ídem 119 | — |
| 123 | → | ya cubierto por C › … busca por apellido, mail o fábrica | — |
| 124 | — | sin test en el navegador: el buscador de la solicitud es de HU-13 (DTC-2, sin mergear) | — |
| 125 | — | ídem 48 | — |
| 126 | — | ídem 48 | — |
| 127 | — | ídem 54 | — |
| 128 | — | ídem 24 | — |
| 129 | — | ídem 24 | — |
| 130 | — | ídem 24 | — |
| FIX 12 | → | ya cubierto por F › da de baja una fábrica junto con sus encargados (primero cancela y no cambia nada) | — |
| FIX 15 | E2E | C › al registrar un encargado no se ofrecen las fábricas dadas de baja | ✅ |
| FIX 17 | — | fuera de esta rama: "+ Nuevo cliente" es de HU-13 (`feature/DTC-2-register-quotation-request-frontend`, sin mergear) | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivos destino: `frontend/e2e/catalogs/customers/factories.e2e.spec.ts` (se reescribe: los tests del
  Sprint 1 que contradicen el contrato vigente se reemplazan) y `frontend/e2e/catalogs/customers/customers.e2e.spec.ts`
  (se actualizan el buscador y se suman los tests nuevos).
- Etiqueta: `@sprint3` en los tests nuevos o reescritos; los del Sprint 1 que siguen valiendo tal cual
  conservan `@sprint1` · Jira: `DTC-242` (front `DTC-248`) · CU: `CU-58`…`CU-61`, `CU-01`…`CU-04`
- Mocks de la feature: `src/features/catalogs/customers/api/customers.db.ts` y `customers.mocks.ts`
- Usuarios de prueba por rol: ERP → `mrios`
- Ruta nueva: ninguna (`/catalogos/fabricas`, `/catalogos/fabricas/nuevo`, `/catalogos/fabricas/:id`,
  `/catalogos/encargados…`)
- Semilla prevista (paso 1): EDASA `EDA` (Laura Gómez y Sofía Herrera activas, Carlos Díaz dado de baja por
  separado), OxyCAM `OXY` (Martín Pérez, 2 cotizaciones en curso), Agro Pampa `AGP` (sin encargados, sin
  condición de pago), Tornería Del Valle `TDV` dada de baja con CUIT (Rodolfo Vera dado de baja con ella).

## Faltan en los mocks

Nada (informe del autor-e2e, 2026-12-09).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 23 (F 19 · C 4) | 26 (F 19 · C 7: 4 nuevos y 3 del Sprint 1 conservados) |
| Escenarios ya cubiertos (→) | 40 | 41 |
| Escenarios sin test (—) | 70 | 69 |

## Revisión manual

- Diseño contra el prototipo (formulario con "Código", listado con columna Código y etiqueta "Dada de baja",
  ventana "Dar de baja fábrica" con la lista de encargados): captura y comparación antes del corte de los pasos
  4 y 5. ✅ Hecho en el paso 5 (siete capturas) y en el paso 7 (espaciado de la ventana de baja).
