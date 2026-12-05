# Progreso — HU-<nn> <título>

Estado: especificacion
Plan aprobado: no
Rama: <rama>
HU: `<ruta de la HU>`
Contrato vigente: `<ruta del contrato>`

<!--
Las dos primeras líneas las leen los hooks y init.mjs; no se repiten en otro lugar del archivo.
  - Valores del estado: especificacion | plan | paso N en curso | esperando-aprobacion (paso N)
    | esperando-usuario: <motivo> | cerrada
  - La aprobación del plan queda en "no" hasta que el desarrollador lo aprueba; después "sí (<fecha>)".
    Con "sí", los tests de integración quedan reservados al autor-tests (hook guardia, G10).
-->

## Pasos

Plan por capa. Se quitan los pasos que no aplican; nunca se juntan dos en uno.

| # | Paso | Archivos previstos | Verificación del corte | Estado | Aprobado |
| --- | --- | --- | --- | --- | --- |
| 1 | Dominio: entidades, VO, errores + specs | `core/domain/**` | `verificar.mjs --rapido` | ⏳ | |
| 2 | Puertos y caso de uso + spec (fakes en memoria) | `core/domain/ports/**`, `core/application/**`, `persistence/in-memory/**` | `verificar.mjs --rapido` | ⏳ | |
| 3 | Esquema: `schema.prisma` → el desarrollador corre `make migrate-create` y `make migrate-dev` | `backend/prisma/schema.prisma` | migraciones al día (`init.mjs`) | ⏳ | |
| 4 | Persistencia: repositorio Prisma + mapper | `persistence/prisma/**` | `verificar.mjs --rapido` | ⏳ | |
| 5 | HTTP y módulo: DTO, controller, mapper de respuesta, filtro, módulo | `infrastructure/http/**`, `*.module.ts` | `verificar.mjs --rapido` | ⏳ | |
| 6 | Tests de integración (los escribe el autor-tests; se muestran) | `backend/test/**` | `verificar.mjs --rapido` (compilan) | ⏳ | |
| 7 | Verificación completa | — | `verificar.mjs` | ⏳ | |
| 8 | Documentación descriptiva (`rules/docs.md`) | `docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, `backend/test/README.md` | relectura contra el código | ⏳ | |
| 9 | Revisión independiente | `revision.md` | veredicto del revisor-hu | ⏳ | |
| 10 | Cierre: `tests.md` y `progreso.md` finales, resumen | `.claude/plans/HU-<nn>/**` | — | ⏳ | |

Estado del paso: ⏳ pendiente · 🔄 en curso · ✅ hecho.

## Decisiones del desarrollador

- <fecha> — <decisión, con sus palabras>

## Pendientes

- (ninguno)

## Bitácora

- <fecha> — <qué se hizo en el corte y qué se aprobó>
