# Plan de tests — HU-14.3 Aplicar Condiciones Comerciales

Escrito por: principal. Ubica cada escenario de `escenarios.md` en un nivel y un archivo. **No se quitan ni
se reescriben escenarios**: si uno sobra, se marca como ya cubierto con la cita, y el revisor lo controla.

Archivos (en `backend/src/subsystems/quoting/`):
- `VO` = `core/domain/value-objects/commercial-conditions.vo.spec.ts`
- `ENT` = `core/domain/entities/quotation.entity.spec.ts`
- `UC` = `core/application/use-cases/apply-commercial-conditions.use-case.spec.ts`
- `INT` = `backend/test/modules/quoting/apply-commercial-conditions.int.spec.ts`

## Escenario → test

| # | Nivel | Archivo › qué demuestra | Estado |
| --- | --- | --- | --- |
| 1 | U | ENT › importes y totales del ejemplo | ✅ |
| 1 | I | INT › registra el ejemplo y devuelve la cotización completa | ✅ |
| 2, 3 | → | cubiertos por 1: la API guarda la condición enviada, la sugerencia es del cliente | — |
| 4 | I | INT › condición de pago vacía (field y mensaje) | ✅ |
| 5 | U | VO › condición de pago ausente | ✅ |
| 6 | I | INT › descuento general sin motivo | ✅ |
| 7 | I | INT › descuento de ítem sin motivo (ruta `itemDiscounts[0].reason`) | ✅ |
| 8 | U | VO › motivo vacío | ✅ |
| 9 | U | ENT › sin descuentos ni seña | ✅ |
| 10, 11, 12 | U | VO › porcentajes 0, 100, −5, 150 | ✅ |
| 10 | I | INT › porcentaje fuera de rango (field y mensaje) | ✅ |
| 13, 14 | U | VO › 0,01 y 99,99 se aceptan; tres decimales no | ✅ |
| 15, 16 | U | VO › descuento sin porcentaje | ✅ |
| 17 | U | ENT › la seña se recalcula con el descuento | ✅ |
| 18, 19, 20, 21 | U | ENT › reemplazo completo: cambiar y quitar descuentos y seña | ✅ |
| 22 | I | INT › `GET` sin condiciones registradas da `null` | ✅ |
| 23 | I | INT › un `PUT` rechazado conserva las anteriores | ✅ |
| 24 | U | ENT › borrador sin ítems | ✅ |
| 24 | I | INT › 422 `QUOTATION_WITHOUT_ITEMS` | ✅ |
| 25, 26, 27, 28 | U | ENT › solo general, solo de ítem, redondeos | ✅ |
| 29 | — | sin test: no existe historial en `quoting`; no hay nada que se pueda escribir | — |
| 30 | → | cubierto por 18-21 | — |
| 31, 32 | U | ENT › ítem ajeno y repetido | ✅ |
| 33, 34, 35 | U | VO › límites de 200 y 201 | ✅ |
| 36 | I | INT › 409 `QUOTATION_NOT_DRAFT` | ✅ |
| 37 | U | UC › cotización inexistente | ✅ |
| 37 | I | INT › 404 `QUOTATION_NOT_FOUND` | ✅ |
| 38, 39 | I | INT › 403 para los roles sin permiso | ✅ |
| 40 | → | cubierto por 1 | — |
| 41 | I | INT › sin token 401 | ✅ |
| 42 | I | INT › un `GET` posterior devuelve lo registrado | ✅ |
| 43, 44, 45, 46 | U | VO › `null`, espacios y recorte de la condición de pago | ✅ |
| 47, 48, 49 | U | VO › espacios y recorte del motivo | ✅ |
| 45 | I | INT › se guarda recortada | ✅ |
| 50 | U | ENT › sin `itemDiscounts` se quitan todos | ✅ |
| 51 | I | INT › otro EC puede registrar | ✅ |
| 52 | I | INT › campo desconocido 400 | ✅ |
| 53 | I | INT › id no entero 400 | ✅ |
| 54, 55, 56, 57, 58, 59 | I | INT › orden: sesión, permiso, cuerpo | ✅ |
| 60 | U | UC › inexistente gana sobre el ítem | ✅ |
| 61 | I | INT › ítem ajeno gana sobre el estado | ✅ |
| 62, 63 | U | ENT › orden ítem → estado → sin ítems | ✅ |

## Overrides para el autor-tests

Ninguno.

## Conteo (referencia 70/30 por caso de uso)

| | Previsto | Real |
| --- | --- | --- |
| Unitarias | ~45 | 35 (VO 19, entidad 13, caso de uso 3) |
| Integración | ~24 | 33 |

## Revisión manual

- Ninguna.
