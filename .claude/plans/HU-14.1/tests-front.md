# Plan de tests del front — HU-14.1 Registrar ítem de cotización

Escrito por: principal. Ubica cada escenario de `escenarios.md` (el mismo de la HU de backend) en un nivel y
un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita,
y el revisor lo controla.

Archivo de todos los E2E: `e2e/quotations/items/items.e2e.spec.ts` (abajo, "items›"). Los `describe` y los
nombres de los tests los pone el autor-e2e; acá va qué tiene que probar cada uno.

## Escenario → test

| # | Nivel | Archivo › describe › test | Estado |
| --- | --- | --- | --- |
| 1 | E2E | items› búsqueda de la pieza › encuentra P-450 escribiendo `p450` (sin guion ni mayúsculas) | ✅ |
| 2 | E2E | items› búsqueda › coincidencia exacta: muestra nombre y "2 cotizaciones emitidas anteriores" | ✅ |
| 3 | E2E | items› búsqueda › pieza solo en borradores: "0 cotizaciones emitidas anteriores" | ✅ |
| 3b | — | sin test en el navegador: qué estados cuentan lo decide la API; la pantalla muestra el número (cubierto por 2 y 3) | — |
| 4 | E2E | items› búsqueda › otra revisión: "Ese plano ya existe con otra revisión: indicá si es una revisión nueva" | ✅ |
| 5 | E2E | items› búsqueda › la pieza y sus variantes aparecen juntas como coincidencia exacta | ✅ |
| 6 | E2E | items› búsqueda › plano que no existe: ofrece registrar la pieza nueva | ✅ |
| 7 | — | sin test en el navegador: el filtro por fábrica es de la API; la pantalla muestra lo que devuelve (cubierto en pantalla por 6) | — |
| 8 | E2E | items› búsqueda › plano sin revisión encuentra la pieza sin revisión | ✅ |
| 9 | — | sin test en el navegador: la pantalla no consulta sin plano y limita las longitudes (`maxLength`) | — |
| 10 | — | sin test en el navegador: la fábrica sale de la cotización; no se puede pedir una inexistente | — |
| 11 | — | sin test en el navegador: parámetro de ruta armado por la pantalla | — |
| 12 | E2E | items› sin plano › lista "código · nombre" de las piezas sin plano de la fábrica | ✅ |
| 13 | → | ya cubierto por 12 (cada tarjeta muestra la cantidad de cotizaciones emitidas) | — |
| 14 | E2E | items› sin plano › fábrica sin piezas sin plano: solo "Nueva pieza sin plano" | ✅ |
| 15 | — | sin test en el navegador: igual que 10 y 11 | — |
| 16 | E2E | items› alta › pieza nueva con plano y dos archivos: vuelve al borrador con el aviso y el ítem al final | ✅ |
| 17 | E2E | items› alta › ítem sin archivos vinculados | ✅ |
| 18 | E2E | items› alta › pieza nueva sin revisión: "(sin revisión)" | ✅ |
| 19 | — | sin test en el navegador: la pantalla busca antes y no ofrece "pieza nueva" si existe; el `409` solo llega por carrera (34) | — |
| 20 | E2E | items› alta › elige la pieza existente: no pide nombre y el ítem queda con esa pieza | ✅ |
| 21 | E2E | items› alta › revisión nueva de un plano existente | ✅ |
| 22 | — | sin test en el navegador: equivalencia `NEW_REVISION` = `NEW` es de la API | — |
| 23 | — | sin test en el navegador: igual que 19 | — |
| 24 | — | sin test en el navegador: la pantalla pide confirmar la revisión nueva antes de enviar (cubierto por 4) | — |
| 25 | E2E | items› alta › variante nueva con su descripción | ✅ |
| 26 | E2E | items› validación › variante sin descripción: "Describí en qué se diferencia la variante…" | ✅ |
| 27 | — | sin test en el navegador: la pantalla solo ofrece variante si hay coincidencia exacta | — |
| 28 | — | sin test en el navegador: igual que 7 | — |
| 29 | — | sin test en el navegador: la pantalla solo lista piezas de la fábrica de la cotización | — |
| 30 | E2E | items› sin plano › elige OXY-0001 de la lista y registra el ítem | ✅ |
| 31 | E2E | items› sin plano › pieza nueva sin plano: el ítem queda con el código propuesto | ✅ |
| 32 | — | sin test en el navegador: el correlativo por fábrica es de la API (la pantalla muestra `nextInternalCode`, cubierto por 31) | — |
| 33 | E2E | items› alta › la misma pieza en dos ítems con cantidades distintas | ✅ |
| 34 | — | sin test en el navegador: carrera entre dos EC; no se reproduce contra los mocks | — |
| 35 | E2E | items› validación › sin plano ni nombre: "Ingresá el número de plano o indicá…" / "Ingresá el nombre de la pieza" | ✅ |
| 36 | — | sin test en el navegador: los campos no dejan escribir más del máximo | — |
| 37 | E2E | items› validación › cantidad vacía / no entera: sus dos mensajes | ✅ |
| 38 | E2E | items› validación › plazo vacío / no entero: sus dos mensajes | ✅ |
| 39 | E2E | items› validación › sin descripción: "Ingresá la descripción del ítem" | ✅ |
| 40 | E2E | items› validación › sin material: "El material es obligatorio: elegilo de la lista o registrá uno nuevo" | ✅ |
| 41 | — | sin test en el navegador: hay un solo bloque de material (decisión del 2026-12-07, duda 4) | — |
| 42 | E2E | items› material › la unidad se elige (Kilogramo / Metro) y no se deduce de la presentación | ✅ |
| 43 | E2E | items› validación › sin unidad: "Elegí la unidad de medida" | ✅ |
| 44 | E2E | items› validación › material incompleto: un mensaje por campo | ✅ |
| 45 | E2E | items› validación › proceso propio incompleto | ✅ |
| 46 | E2E | items› validación › tercerizado incompleto | ✅ |
| 47 | E2E | items› validación › pintura incompleta | ✅ |
| 48 | E2E | items› validación › repuesto incompleto | ✅ |
| 49 | E2E | items› validación › importe 0: "Tiene que ser un número mayor a 0 (hasta dos decimales)" | ✅ |
| 50 | E2E | items› validación › importe con 3 decimales: mismo mensaje | ✅ |
| 51 | — | sin test en el navegador: igual que 36 | — |
| 52 | — | sin test en el navegador: cada paso lista solo los proveedores de su tipo | — |
| 53 | — | sin test en el navegador: los ids salen de listas; el error genérico se ve en la revisión manual | — |
| 54 | E2E | items› alta › ítem solo con material (sin procesos, tercerizados, pintura ni repuestos) | ✅ |
| 55 | E2E | items› procesos › propone el costo hora del catálogo en la moneda de la cotización y acepta otro | ✅ |
| 56 | — | sin test en el navegador: solo se cotiza "Pieza individual"; los otros tipos no se programan (§8.3) | — |
| 57 | — | sin test en el navegador: el cuerpo lo arma la pantalla | — |
| 58 | — | sin test en el navegador: los archivos salen de la solicitud | — |
| 59 | E2E | items› alta › archivo de otra pieza: muestra el rechazo en "Plano del ítem" | ✅ |
| 60 | — | sin test en el navegador: asociación archivo-pieza es de la API | — |
| 61 | — | sin test en el navegador: el recurso no tiene archivo principal; nada que mostrar | — |
| 62 | E2E | items› costos › lote 15.000 + 5 × 10.000 = 65.000; precio unitario 13.000 | ✅ |
| 63 | E2E | items› costos › pintura y repuestos: total 28.500 | ✅ |
| 64 | E2E | items› costos › 100.000 / 3: unitario 33.333,33 en Costos y total 99.999,99 en la fila tras registrar | ✅ |
| 65 | — | sin test en el navegador: el ejemplo del contrato es del cálculo de la API (cubierto en pantalla por 62 a 64) | — |
| 66 | — | sin test en el navegador: redondeo intermedio de la API | — |
| 67 | — | sin test en el navegador: sin margen; cubierto por 62 (costo = precio) | — |
| 68 | — | sin test en el navegador: el descuento general lo aplica la API | — |
| 69 | E2E | items› alta › costo total en cero por redondeo (0,01 × $ 0,01): `422 ITEM_WITHOUT_COST`, aviso "El ítem tiene que tener al menos un costo…" y el ítem no se registra | ✅ |
| 70 | → | ya cubierto por 16 (el ítem nuevo queda al final) | — |
| 71 | E2E | items› estado › cotización emitida: sin "Agregar ítem", "Editar" ni "Eliminar" | ✅ |
| 72 | — | sin test en el navegador: identificador de la ruta | — |
| 73 | — | sin test en el navegador: identificador de la ruta | — |
| 74 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` (sesión vencida) | — |
| 75 | E2E | items› permisos › un usuario sin `EC` no entra a la carga del ítem | ✅ |
| 76 | — | sin test en el navegador: la API no limita al responsable; la pantalla no filtra | — |
| 77 | — | sin test en el navegador: atomicidad de la API | — |
| 78 | E2E | items› edición › la pieza y el tipo se ven bloqueados | ✅ |
| 79 | E2E | items› edición › cambia la cantidad de 2 a 5: aviso de costos de lote y costo total 140.205 | ✅ |
| 80 | E2E | items› edición › cambia solo la descripción | ✅ |
| 81 | — | sin test en el navegador: la pantalla no envía un `PATCH` vacío | — |
| 82 | E2E | items› edición › modifica un proceso, quita otro y agrega uno nuevo | ✅ |
| 83 | — | sin test en el navegador: numeración de componentes de la API | — |
| 84 | — | sin test en el navegador: los `id` los arma la pantalla | — |
| 85 | — | sin test en el navegador: igual que 84 | — |
| 86 | E2E | items› edición › quita la pintura | ✅ |
| 87 | → | ya cubierto por 80 (solo cambia lo que se edita) | — |
| 88 | — | sin test en el navegador: el material no se puede quitar en la pantalla | — |
| 89 | — | sin test en el navegador: la lista completa de archivos la arma la pantalla; cubierto en pantalla por 16 | — |
| 90 | → | ya cubierto por 59 (mismo rechazo y mismo lugar) | — |
| 91 | — | sin test en el navegador: atomicidad de la API | — |
| 92 | — | sin test en el navegador: recálculo de la API | — |
| 93 | E2E | items› edición › "Cancelar" no guarda: el ítem conserva sus datos | ✅ |
| 94 | — | sin test en el navegador: un ítem inexistente por URL lo cubre la revisión manual | — |
| 95 | — | sin test en el navegador: igual que 94 | — |
| 96 | → | ya cubierto por 71 (en una emitida no hay "Editar") | — |
| 97 | — | sin test en el navegador: identificador de la ruta | — |
| 98 | — | sin test en el navegador: igual que 36 y 37 | — |
| 99 | E2E | items› baja › la pieza no está en otro ítem: la confirmación avisa que también se elimina | ✅ |
| 100 | E2E | items› baja › la pieza está en otro ítem: la confirmación no lo avisa y la pieza sigue | ✅ |
| 101 | E2E | items› baja › los demás ítems se renumeran | ✅ |
| 102 | — | sin test en el navegador: igual que 94 | — |
| 103 | — | sin test en el navegador: igual que 94 | — |
| 104 | → | ya cubierto por 71 (en una emitida no hay "Eliminar") | — |
| 105 | — | sin test en el navegador: identificador de la ruta | — |
| 106 | → | ya cubierto por `e2e/auth/session.e2e.spec.ts` | — |
| 107 | → | ya cubierto por 75 | — |
| 108 | — | sin test en el navegador: igual que 19 (la pantalla busca antes) | — |
| 109 | — | sin test en el navegador: la pieza sale de la búsqueda; igual que 53 | — |
| 110 | — | sin test en el navegador: igual que 53 | — |
| 111 | — | sin test en el navegador: igual que 53 | — |
| 112 | — | sin test en el navegador: igual que 53 | — |
| 113 | — | sin test en el navegador: los archivos salen de la solicitud, ya confirmados | — |
| 114 | — | sin test en el navegador: agrupación de `details` de la API | — |
| 115 | — | sin test en el navegador: la pantalla valida la forma antes de enviar | — |
| 116 | → | ya cubierto por 69 | — |
| 117 | — | sin test en el navegador: que no se registre la pieza es de la API (la pantalla no la muestra, cubierto por 69) | — |
| 118 | — | sin test en el navegador: orden de validaciones de la API | — |
| 119 | — | sin test en el navegador: orden de validaciones de la API | — |
| 120 | — | sin test en el navegador: orden de validaciones de la API | — |
| 121 | — | sin test en el navegador: orden de validaciones de la API | — |
| 122 | — | sin test en el navegador: orden de validaciones de la API | — |
| 123 | — | sin test en el navegador: orden de validaciones de la API | — |
| 124 | — | sin test en el navegador: orden de validaciones de la API | — |
| 125 | — | sin test en el navegador: orden de validaciones de la API | — |
| 126 | — | sin test en el navegador: la pantalla siempre manda la pintura completa (decisión del 2026-12-07, duda 9) | — |
| 127 | — | sin test en el navegador: igual que 126 | — |
| 128 | → | ya cubierto por 69 (mismo aviso en la edición) | — |
| 129 | — | sin test en el navegador: igual que 53 | — |
| 130 | — | sin test en el navegador: orden de validaciones de la API | — |
| 131 | — | sin test en el navegador: orden de validaciones de la API | — |
| 132 | — | sin test en el navegador: orden de validaciones de la API | — |
| 133 | — | sin test en el navegador: orden de validaciones de la API | — |
| 134 | — | sin test en el navegador: igual que 41 | — |
| 135 | — | sin test en el navegador: orden de validaciones de la API | — |
| 136 | — | sin test en el navegador: orden de validaciones de la API | — |
| 137 | — | sin test en el navegador: orden de validaciones de la API | — |
| 138 | — | sin test en el navegador: orden de validaciones de la API | — |
| 139 | — | sin test en el navegador: orden de validaciones de la API | — |
| HU 11 (foto) | — | sin test: no hay foto de la pieza hasta que se defina (D-63, P-02); la pantalla no la muestra | — |
| HU 17 | → | ya cubierto por 42 | — |
| HU 20 | → | ya cubierto por 55 | — |
| HU 23 | E2E | items› confirmación › pregunta por tercerizaciones: "Sí, falta cargar" vuelve a Tercerizados; "No, confirmar ítem" registra | ✅ |
| HU 27 | E2E | items› altas durante la carga › material, proveedor y tipo de proceso nuevos sin perder lo cargado | ✅ |
| HU 29 | → | ya cubierto por 79 | — |
| HU 30 | E2E | items› alta › "Cancelar" un ítem nuevo vuelve al borrador sin registrar nada | ✅ |
| HU 31 | → | ya cubierto por 93 | — |
| HU A20 | → | ya cubierto por 2: P-450 rev. B también tiene la rev. A, así que la búsqueda trae coincidencias exactas y otras versiones, y el test ve la pantalla de la coincidencia exacta (la pieza, su variante y "Es una variante nueva") | — |

Niveles: **E2E** Playwright contra los mocks (lo escribe el autor-e2e) · **—** sin test, con motivo · **→** ya
cubierto, con la cita.
Estados: ⏳ pendiente · 🔴 en rojo (antes de la pantalla) · ✅ pasa · ❌ falla · 👀 revisión manual.

## Para el autor-e2e

- Archivo destino: `frontend/e2e/quotations/items/items.e2e.spec.ts`
- Etiqueta: `@sprint3` · Jira: `DTC-228` · CU: `CU-14.1`
- Mocks de la feature: `features/parts/api/parts.db.ts`, `features/parts/api/parts.mocks.ts`,
  `features/quotations/api/quotations.db.ts`, `features/quotations/api/quotations.mocks.ts`; catálogos ya
  existentes de materiales, proveedores y tipos de proceso.
- Usuarios de prueba por rol: `EC` → `fpaz`; sin `EC` → `mrios` (`ERP`) — de `e2e/support/session.ts`.
- Rutas nuevas: `/cotizar/borrador/:id/items/nuevo` (alta) y `/cotizar/borrador/:id/items/:itemId` (edición).

## Faltan en los mocks

- Un borrador con dos archivos de la solicitud sin pieza (esc. 16): el test vincula uno solo, el `.dwg` de COT-121-1.
- Un ítem de borrador con pintura y otro con dos procesos propios (esc. 86 y 82): los tests los crean antes; no bloquea.
- Una pieza en dos ítems de un borrador (esc. 100): el test la arma (esc. 33); no bloquea.
- Esc. 63: el material es obligatorio y no puede costar 0; el test usa material 1 × 1.000 y el total da 29.500 (no 28.500).
- Esc. 79: ningún ítem de la semilla tiene cantidad 5 y los costos del escenario; el test edita el ítem de COT-121-1, que tiene cantidad 2, lo pasa a 5 y espera el costo total que da la semilla, $ 140.205,00 (no 115.000).

## Conteo

| | Previsto | Real |
| --- | --- | --- |
| Tests E2E | 54 | 41 tests que cubren 54 filas (varios escenarios por test), todos ✅ |
| Escenarios sin test (—) | 78 | 79 (se sumó HU 11 (foto), por la revisión) |
| Ya cubiertos (→) | 15 | 16 (se sumó HU A20, por la revisión) |

## Revisión manual

- Escenario 53: un material o proveedor dado de baja mientras se carga el ítem muestra el error genérico y la
  pantalla no se rompe.
- Escenarios 94/95: abrir por URL un ítem o una cotización que no existe.

Estado final (2026-12-08): 41 E2E en verde; `verificar.mjs --front` 196/196 con los sprints cerrados.
