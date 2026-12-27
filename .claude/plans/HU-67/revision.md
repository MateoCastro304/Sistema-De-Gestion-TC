# Revisión — HU-67 Consultar Solicitudes de Cotización (2.ª revisión, después del paso 8 bis)

Escrito por: revisor-hu · 2026-12-18
Archivos revisados: `git diff --name-only 09e36c5` (33 archivos: `backend/src/subsystems/quoting/**`,
`backend/test/modules/quoting/{get-quotation-request,list-quotation-requests}.int.spec.ts`,
`backend/test/shared/factories/quotation-history.factory.ts`, `backend/test/README.md`,
`docs/arquitectura/backend.md`, `docs/testing/pruebas-backend.md`, plan). Lo nuevo desde la 1.ª revisión:
`git diff HEAD` (sin commitear: borrado de `prisma-request-history.reader.spec.ts`, `describe('list')` del
repositorio reducido, comentarios restaurados, factory, `tests.md`, `progreso.md`).
Fuentes: `escenarios.md`, `tests.md`, `progreso.md`, `API_CONTRACT_SPRINT_4.md` §3.11, ADR-014,
`rules/backend.md`, `rules/backend-tests.md`, `docs/testing/pruebas-backend.md`.
Verificación: `verificar.mjs` completo en verde según el desarrollador (unitarios 1558/1558, integración 742/742).

| # | Punto | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Fronteras y propiedad del dato (ADR-014) | ✅ | El hook de acceso del revisor no dejó correr `fronteras.mjs` desde el cwd del plan (rechaza la ruta relativa y la absoluta); cuenta el chequeo de fronteras de `verificar.mjs` completo (en verde) y la corrida de la 1.ª revisión (16 archivos, sin violaciones). Los cambios desde entonces son solo comentarios y specs, no imports nuevos (`git diff HEAD -- backend`). Solo se leen tablas de `quoting`; nombres de usuario por `StaffDirectory` + ACL. Nada se escribe |
| 2 | `rules/backend.md` | ✅ | Sin cambios de lógica desde la 1.ª revisión. Regla del aviso en `ExpiredOffersPolicy` (`get-quote-request.use-case.ts:96`), reloj por `ClockPort`, DTO solo sintáctico (`list-quote-requests.request.dto.ts`), controller delgado, mapper como clase. Observación O-1 sigue (no bloquea) |
| 3 | Contrato | ✅ | Sin cambios de comportamiento desde la 1.ª revisión: forma del listado y del detalle fijada con `Object.keys().sort()`/`toEqual`; orden `request_date DESC, number DESC` (`prisma-quote-request.repository.ts:81`); 400/401/403/404 con `details` exactos; solo lectura. La regla del aviso difiere del texto del contrato por decisión registrada (`progreso.md:43`, `:47`): pendiente normativo P-1, ya conocido |
| 4 | Máquina de estados | ➖ | CU-67 no cambia estados |
| 5 | Tests (`rules/backend-tests.md`) | ✅ | **E-1 resuelto.** `prisma-request-history.reader.spec.ts` borrado (`git status`: `D`); `prisma-quote-request.repository.spec.ts:17-26` conserva solo el `it.each` del id fuera de rango con el stub que lanza si se consulta la base (mismo patrón que el `findById` previo, `:11-15`), que no simula Prisma ni fija SQL. No queda ningún `$queryRaw`/`findMany` simulado en los specs de la HU. Conteo real: U 1558 (+43 sobre 1515), I 62 casos en los dos archivos de la HU. Límites 5×5 sin cambios ✅. Redundancia parcial O-2 sigue (no bloquea) |
| 6 | Escenarios en `tests.md` | ✅ | Los 65 escenarios ubicados (`tests.md:14-39`), ninguno borrado ni reescrito. Filas U 17-21 y 54-58 ya en ✅ (`tests.md:20-24`, `:36`); límites del escenario 23 y 33 actualizados (`tests.md:68-69`). Conteo de `tests.md:53` desactualizado (O-7) |
| 7 | Ningún desvío nuevo ni entrada en la línea base | ✅ | `git diff 09e36c5 -- .claude/hooks/desvios-conocidos.json` vacío; sin filas nuevas en "Desvíos conocidos" |
| 8 | Esquema | ➖ | No se tocó `schema.prisma` ni `migrations/` |
| 9 | Documentación descriptiva / normativa | ✅ | `backend.md:68`, `pruebas-backend.md:71` (ya sin la mención al SQL del repositorio), `backend/test/README.md:30` al día, sin bitácora ni filas de desvíos. `git diff 09e36c5 -- docs/` solo toca `docs/arquitectura/` y `docs/testing/`. Queda «descarte» en `backend.md:68` (O-6, no bloquea) |

✅ cumple · ❌ no cumple (con evidencia) · ➖ no aplica

**Veredicto:** lista para cerrar (en lo técnico; el cierre del paso 9 sigue sujeto a los pendientes de §4)

---

## Estado de los hallazgos de la 1.ª revisión

| Hallazgo | Estado | Evidencia |
| --- | --- | --- |
| E-1 · specs que simulan Prisma | **Resuelto** | `prisma-request-history.reader.spec.ts` borrado; `prisma-quote-request.repository.spec.ts` sin `recordingClient` ni asserts sobre el SQL (`git diff HEAD`, −53 líneas) |
| R-1 · comentarios borrados fuera de alcance | **Resuelto** | `git diff 09e36c5` de `prisma-quote-request.repository.ts`, `list-quote-requests.request.dto.ts`, `quoting.module.ts`, controller, fakes, repositorio en memoria y `quoting.module.spec.ts` ya no muestra comentarios quitados; los de RN04/transacción (`prisma-quote-request.repository.ts:30-34`) y `MAX_PAGE` (DTO :7) están |
| R-2 · desempate del historial | Pendiente de decisión del desarrollador (no se reabre) | — |
| R-3, R-4 | Sin cambios; dependen de P-1 y de HU-14 | — |
| C-1 · escenario 38 sin evidencia | Sigue abierto | `tests.md:31`, `:91` |
| C-2 · `reason` nulo | Pendiente de decisión del desarrollador (no se reabre) | `get-quote-request.use-case.ts:121` |
| O-3 · `tests.md` desactualizado | Resuelto (salvo el conteo, ver O-7) | `tests.md:20-24`, `:36`, `:68-69` |
| O-4 · nombre del test de orden | Resuelto | `list-quote-requests.use-case.spec.ts:49` |
| O-5 · doble línea en blanco en el factory | Resuelto | `quotation-history.factory.ts:99-103` (`git diff HEAD`) |
| O-6 · «descarte» en `backend.md` | **No resuelto**, aunque `progreso.md:95` lo da por hecho | `backend.md:68`: «de vencimiento y de descarte» |

## 1. Errores o incumplimientos comprobados

Ninguno.

## 2. Riesgos técnicos

- **R-2** (desempate por instante en `prisma-request-history.reader.ts`): pendiente de decisión, como se acordó.
- **R-3** · los tests de integración fijan el aviso «sin umbral / `QUOTED` vencida cuenta», que el contrato
  vigente todavía no dice (L3540-3545). Respaldado por la decisión registrada (`progreso.md:43`, `:47`); queda en
  conflicto con la normativa hasta que se cierre P-1.
- **R-4** · el escenario 33 (`get-quotation-request.int.spec.ts`, una sola fila tras `DELETE`) va a fallar cuando
  HU-14 escriba la vuelta a `PENDING`. Anotado en `tests.md:69`.

## 3. Omisiones o cobertura insuficiente

- **C-1 · Escenario 38 (≤ 3 s) sin evidencia registrada.** `tests.md:31` lo deja como revisión manual del plan
  de consulta y `tests.md:91` lo repite, pero no hay `EXPLAIN` ni medición anotada. El índice existe; el riesgo
  está en el `LIKE '%…%'` de `search` y en las llamadas por elemento (`assembler.partiesOf` en el listado,
  `staff.user` por usuario en el detalle, `get-quote-request.use-case.ts:124-127`). Conviene dejar registrado
  quién y cuándo lo verifica antes del cierre.

## 4. Pendientes que dependen de otras HU o de decisiones (conocidos, no se reabren)

- **P-1** · cambio normativo del aviso (contrato L3488, L3540-3545, D-100) y de `dismissal` sin
  `deletedQuotationCodes` (D-103 vs D-127): sin hacer ni registrar como inconsistencia.
- **P-2** · escritura del historial (HU-13, HU-14, HU-22, HU-62, HU-23): hasta entonces `history` vacío y
  `dismissal` `null` con datos reales (`progreso.md:68`, `:76`).
- **P-3** · cotejo con Jira DTC-252 pendiente (`progreso.md:78-79`, `:85`).
- **P-4** · ids como texto (D-79) frente a `Integer` en el esquema del contrato: decidido (`progreso.md:57`),
  inconsistencia del contrato abierta.
- **C-2 y R-2**: a decisión del desarrollador (`progreso.md:95`).

## 5. Observaciones que no bloquean

- **O-1 · Proyección con `if` en el caso de uso.** `get-quote-request.use-case.ts:114` (`!== 'DISMISSED'`) y
  `:102-103` (actor `SYSTEM`/`USER`). Proyección de lectura, no transición; podría ir a la entidad o al mapper.
- **O-2 · Redundancia parcial en integración** con `expired-offers-policy.spec.ts` (variantes «es false» del
  listado) y `list-quote-requests.use-case.spec.ts` frente a la política. Sin cambios desde la 1.ª revisión.
- **O-6 · «descarte» en `backend.md:68`** (el contrato dice «desestimación»). `progreso.md:95` registra que se
  corrigió, pero el texto sigue: o se corrige o se ajusta la bitácora.
- **O-7 · Conteo de `tests.md:53` desactualizado.** Dice «+49 … 1564 … lectores Prisma, repositorio»; tras el
  paso 8 bis el real es 1558 (+43) y ya no hay unitarios de lectores Prisma ni del SQL del repositorio.
  `tests.md:79` dice «ver más abajo» y la fragilidad está más arriba (`:69`). Se corrige en el cierre.
- **O-8 · Doc del módulo sin CU-67.** `quoting.module.ts:64-68` (restaurado) enumera CU-13, CU-14 y CU-14.1,
  pero el módulo ahora también expone la consulta de solicitudes (CU-67) y cablea `RequestOffersReader` y
  `RequestHistoryReader`.
