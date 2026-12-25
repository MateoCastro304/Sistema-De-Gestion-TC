# Plan de tests — HU-14.2 Registrar Componentes de Conjunto

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

## Archivos

Unitarios, bajo `backend/src/subsystems/quoting/`:

| Sigla | Archivo |
| --- | --- |
| E | `core/domain/entities/quote-item.entity.spec.ts` |
| Q | `core/domain/entities/quotation.entity.spec.ts` |
| K | `core/domain/value-objects/new-part-key.vo.spec.ts` (nuevo) |
| UR | `core/application/use-cases/register-quote-item.use-case.spec.ts` |
| UM | `core/application/use-cases/modify-quote-item.use-case.spec.ts` |
| UD | `core/application/use-cases/remove-quote-item.use-case.spec.ts` |
| DTO | `infrastructure/http/dto/quote-item.request.dto.spec.ts` |

Integración, bajo `backend/test/modules/quoting/`:

| Sigla | Archivo |
| --- | --- |
| IR | `register-quote-item-components.int.spec.ts` (nuevo) |
| IM | `modify-quote-item-components.int.spec.ts` (nuevo) |
| IG | `get-quotation-detail.int.spec.ts` (existente) |
| ID | `remove-quote-item.int.spec.ts` (existente) |
| IL | `list-quotations.int.spec.ts` (existente) |

## Escenario → test

| # | Nivel | Archivo › qué demuestra | Estado |
| --- | --- | --- | --- |
| 1 | U | E › conjuntos › cantidad efectiva = por conjunto × cantidad | ✅ |
| 2 | U | DTO › componentes › acepta un componente sin cantidad ni plazo | ✅ |
| 3 | U · I | DTO › rechaza quantity en un componente · IR › 400 con la ruta del componente (el único 400 de integración) | ✅ |
| 4 | U | DTO › rechaza deliveryDays en un componente | ✅ |
| 5 | U · I | UR › vincula el archivo desde la raíz, con las piezas del árbol · IR › conjunto y componente comparten el archivo, con la pieza del conjunto | ✅ |
| 6 | U | DTO › quantityPerAssembly inválida (it.each con 7, 8, 9, 11) | ✅ |
| 7 | → | it.each del 6 | — |
| 8 | → | it.each del 6 | — |
| 9 | → | it.each del 6 | — |
| 10 | U | DTO › acepta 1.000.000 | ✅ |
| 11 | → | it.each del 6, con su mensaje | — |
| 12 | I | IG › conjunto: claves de cada componente y componentsCost (EC) | ✅ |
| 13 | U · I | E › costos del reductor (39.000) · IR › registra el reductor con la forma exacta y lo persiste | ✅ |
| 14 | U | E › cantidad efectiva en dos niveles (3 y 12) | ✅ |
| 15 | U | E › cuatro niveles: el costo suma todos | ✅ |
| 16 | U · I | E › modify › cambia la cantidad sin tocar los lotes · IM › 51.000 persistido en todos los nodos | ✅ |
| 17 | U | E › modify › cambia la cantidad por conjunto y recalcula el subárbol; el resto queda | ✅ |
| 18 | U | E › modify › un elemento con solo el id no cambia | ✅ |
| 19 | U · I | UM › elimina las piezas sin otro uso de todo el subárbol · IM › quita un componente con subcomponentes | ✅ |
| 20 | U | UM › conserva la pieza que figura en otro ítem | ✅ |
| 21 | — | sin test: no hay llamada a la API | — |
| 22 | U | UR › un componente inválido no registra nada | ✅ |
| 23 | I | IR › 404 MATERIAL_NOT_FOUND en un componente, sin ítem ni piezas | ✅ |
| 24 | U · I | E › rechaza un conjunto sin componentes · IR › 422 sin details | ✅ |
| 25 | U | E › it.each del 24 (REPAIR) | ✅ |
| 26 | U | E › it.each del 24 (subconjunto vacío) | ✅ |
| 27 | U | E › modify › components vacía | ✅ |
| 28 | U | E › modify › subconjunto que queda vacío | ✅ |
| 29 | → | it.each del 24 (sin el campo) | — |
| 30 | U | E › reparación sin material | ✅ |
| 31 | U | E › partidas propias del conjunto, numeradas desde 1 | ✅ |
| 32 | U | E › conjunto sin partidas propias con componentes con costo | ✅ |
| 33 | U | E › ITEM_WITHOUT_COST en un componente, en el ítem y al modificar | ✅ |
| 34 | U | E › el componente no tiene precio ni descuento; el precio sale del total de la raíz | ✅ |
| 35 | U | Q › applyCommercialConditions › descuento sobre un componente | ✅ |
| 36 | U | UR › componente con pieza existente usada en otro conjunto | ✅ |
| 37 | U | UR › la misma pieza nueva en componentes, y en el conjunto y un componente, se registra una vez | ✅ |
| 38 | → | cubierto por el 13 (IR registra las piezas de los componentes) | — |
| 39 | U | DTO › type fuera del enumerado, en el ítem y en un componente | ✅ |
| 40 | U | DTO › pieza individual con components | ✅ |
| 41 | U | DTO › pieza individual con components vacía o sin el campo | ✅ |
| 42 | U | DTO › componente pieza individual sin material | ✅ |
| 43 | U | DTO › ruta completa en un subcomponente | ✅ |
| 44 | → | it.each del 43 (material.unit) | — |
| 45 | U · I | UR › 409 de pieza con la ruta del componente · IR › 409 PART_ALREADY_EXISTS, sin registrar nada | ✅ |
| 46 | U | UR › it.each del 45 (PART_DRAWING_EXISTS) | ✅ |
| 47 | U | UR y UM › archivo de una pieza ajena: details con la ruta del componente; la regla, ya en `files` (`stored-file.entity.spec.ts`) | ✅ |
| 48 | U | UR › pieza de otra fábrica, con la ruta del componente | ✅ |
| 49 | U | UR › pieza inexistente en un componente: 404 antes que un 409 de otro | ✅ |
| 50 | U | UR › proveedor, tipo de proceso o archivo inexistente en un componente | ✅ |
| 51 | U | E › proveedor de un componente de otro tipo, con su ruta | ✅ |
| 52 | → | `register-quote-item.int.spec.ts` › 409 (POST); UM › no es un borrador (PATCH); `remove-quote-item.int.spec.ts` › 409 (DELETE) | — |
| 53 | → | `apply-commercial-conditions` y UR, UM, UD › cotización inexistente | — |
| 54 | I | IM › 404 QUOTATION_ITEM_NOT_FOUND con el id de un componente | ✅ |
| 55 | → | `modify-quote-item.int.spec.ts` › 404 si el ítem no existe | — |
| 56 | U | E › modify › id de componente desconocido | ✅ |
| 57 | U | E › modify › id de otro nivel | ✅ |
| 58 | U | DTO › type o part en un componente existente | ✅ |
| 59 | U | E › modify › components en una pieza individual | ✅ |
| 60 | U · I | E › modify › componente nuevo · IM › agrega un componente con pieza nueva | ✅ |
| 61 | U | E › modify › partidas de un componente como lista completa | ✅ |
| 62 | U | E › modify › un elemento inválido no aplica nada | ✅ |
| 63 | → | `modify-quote-item.int.spec.ts` › 400 sobre body | — |
| 64 | U · I | UD › elimina las piezas de todo el subárbol · ID › elimina el conjunto en cascada | ✅ |
| 65 | I | ID › 404 con el id de un componente, sin borrar nada | ✅ |
| 66 | → | `remove-quote-item.int.spec.ts` › rechazos | — |
| 67 | → | `quotation-guards.int.spec.ts` › identificadores de la ruta (PATCH y DELETE de ítems); `register-quote-item-validation.int.spec.ts` (POST) | — |
| 68 | → | `quotation-guards.int.spec.ts` › sesión y rol (PATCH y DELETE de ítems, ERP y JT); `register-quote-item-validation.int.spec.ts` (POST, JT) | — |
| 69 | → | `quotation-guards.int.spec.ts` › sesión y rol (PATCH y DELETE de ítems); `quote-item-as-base.int.spec.ts` (POST) | — |
| 70 | U | Q › el descuento general alcanza al conjunto | ✅ |
| 71 | U | UM › vincula a otra pieza del árbol un archivo de un componente | ✅ |
| 72 | U | UM › el árbol resultante no incluye la pieza del componente quitado | ✅ |
| 73 | U | UM › componente nuevo vincula el archivo de otra pieza del árbol | ✅ |
| 74 | I | IG › ERP: componentes sin partidas ni costs, en todos los niveles | ✅ |
| 75 | U | E › modify › material null en un conjunto y en un componente conjunto | ✅ |
| 76 | U | E › modify › material null en un componente pieza individual · UM › se informa antes que el 409 de borrador | ✅ |
| 77 | U | DTO › quantityPerAssembly inválida en el PATCH | ✅ |
| 78 | U | UM › errores de pieza de un componente nuevo | ✅ |
| 79 | U | UR › precedencia 404 → 409 → 400 → 422 (it.each), también con una pieza de otra fábrica | ✅ |
| 80 | → | `modify-quote-item.int.spec.ts` (el 400 de forma es del pipe, anterior al caso de uso); DTO del 58 | — |
| 81 | U | UR › el archivo que el principal no usa se vincula primero al primer componente | ✅ |
| 82 | I | IM › al eliminar la pieza del archivo compartido queda sin pieza | ✅ |
| 83 | U | K · UR › sin plano con el mismo nombre, una sola pieza | ✅ |
| 84 | U | K › plano escrito distinto es la misma pieza | ✅ |
| 85 | U | UR › archivo de otra solicitud o sin confirmar en un componente (propuesta del plan) | ✅ |
| 86 | U | UM › 409 de borrador antes que el id de componente desconocido | ✅ |
| 87 | U | E › modify › pintura incompleta en un componente sin pintura | ✅ |

Fuera de los escenarios:

| Nivel | Qué | Estado |
| --- | --- | --- |
| I | IL › `itemCount` cuenta solo los ítems de primer nivel | ✅ |
| I | Ajuste de los tests existentes que comparan claves o `costs` (`components`, `ownCost`, `componentsCost`) | ✅ |
| U | E › modify › pintura parcial sobre una pintura existente (reemplaza la expectativa actual, contraria al contrato L6009) | ✅ |

## Overrides para el autor-tests

Ninguno nuevo: se usan los del harness.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~60 | unas 111 |
| Integración | ~15 | 26 |

## Revisión manual

- Ninguna.
