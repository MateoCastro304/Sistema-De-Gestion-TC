---
paths:
    - "backend/test/**"
    - "backend/src/**/*.spec.ts"
---

# Cómo se escriben las pruebas del backend

La estrategia completa está en `docs/testing/pruebas-backend.md` y `backend/test/README.md`. Hay **dos
niveles: unitario e integración**.

## Dónde va cada test

- **Unitario:** `backend/src/**/*.spec.ts`, al lado del archivo que prueba. Fakes en memoria
  (`infrastructure/persistence/in-memory/`); nunca un mock de Prisma.
- **Integración:** `backend/test/modules/<subsistema>/<recurso>.int.spec.ts` o
  `<caso-de-uso>.int.spec.ts`. Solo lo que necesita HTTP y una base real (Supertest + Testcontainers). No se
  crean carpetas `api/` ni pruebas de API separadas (la de `supplier` es una excepción heredada).
- **Helpers a usar:** `test/shared/harness/test-app.ts` (`startTestApp`, `stopTestApp`, `getPrisma`),
  `test/shared/harness/auth.ts` (`signInAs`), `test/shared/contract/envelopes.ts` (`expectData`,
  `expectError`, `expectNoContent`), factories `test/shared/factories/<entidad>.factory.ts` con
  `a<Entidad>Body()` y `create<Entidad>()`.
- **Forma de cada test:** Preparar → Ejecutar → Contrato → Base.

## Contra los criterios y el contrato, no contra el código

Un test escrito mirando la implementación confirma lo que el código hace, no lo que el contrato promete, y
da verde aunque el endpoint esté mal.

Lista contra falsos positivos:

- **Forma exacta del recurso:** `Object.keys(body).sort()` contra la lista del contrato, o `toEqual`
  completo. `toMatchObject` solo para mirar un campo puntual después de haber fijado la forma en otro test.
- **Errores:** status, `error`, el `code` del contrato si el módulo ya lo emite, y `details` exacto
  (`toEqual`). No se compara el texto de `message`.
- **La base sin cambios después de un error:** leer el estado antes del pedido y compararlo después.
- **Nunca un test que fije un desvío del contrato como esperado.** Si el código no cumple, el test falla y se
  corrige el código, o se nombra el desvío como lo pide `backend/test/README.md`.
- **Reloj fijo** cuando el resultado depende de la fecha, con los valores exactos calculados en el plan.
- **Sin etiquetas de caso de uso ni de caso de prueba** en los nombres. `describe` lleva la clase o el
  endpoint, e `it` el comportamiento esperado. La relación escenario → test vive en el plan de la HU.

## Límites

- **70 % unitarios y 30 % de integración por caso de uso**, contando todas las pruebas que lo cubren (specs
  de sus entidades, objetos de valor y mappers, más el del caso de uso, contra los tests de su endpoint). Es
  una referencia, no un umbral.
- **Sin pruebas redundantes.** Cada comportamiento se prueba una vez, en el nivel más bajo que lo puede
  demostrar: una regla de la entidad no se repite en el spec del caso de uso ni en integración; en
  integración alcanza con un caso representativo por regla. Un escenario que ya cubre otro spec se cita en
  el plan.
- **Integración:** un archivo por recurso o por caso de uso. **Como mucho 5 `describe` por archivo, cada uno
  con hasta 5 `it`.** Si no alcanza, el archivo se divide por caso de uso. `it.each` para variantes del
  mismo caso.

## Si un test de integración falla

Se decide quién tiene razón citando el contrato vigente. Si es el código, se corrige el código. Si el test
contradice el contrato, se corrige el test citando la sección. Si es ambiguo, se le pregunta al usuario. Un
test nunca se ajusta a lo que el código hace hoy.
