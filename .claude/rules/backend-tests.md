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
  crean carpetas `api/` ni pruebas de API separadas.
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
- **La base sin cambios después de un error**, en el rechazo representativo de cada escritura: leer el estado
  antes del pedido y compararlo después.
- **Nunca un test que fije un desvío del contrato como esperado.** Si el código no cumple, el test falla y se
  corrige el código, o se nombra el desvío como lo pide `backend/test/README.md`.
- **Reloj fijo** cuando el resultado depende de la fecha, con los valores exactos calculados en el plan.
- **Sin etiquetas de caso de uso ni de caso de prueba** en los nombres. `describe` lleva la clase o el
  endpoint, e `it` el comportamiento esperado. La relación escenario → test vive en el plan de la HU.

## Qué va a integración

Solo lo que un unitario no puede demostrar. No se prueba cada respuesta posible del contrato. Cada test tiene
**un motivo** de esta lista; si no entra en ninguno, va a unitario.

| Motivo | Cuántos |
| --- | --- |
| `éxito`: forma exacta y lo guardado | 1 o 2 por endpoint |
| `regla con base`: una regla que depende del estado de la base | 1 por `code` |
| `entre módulos`: un subsistema consulta o modifica otro (puerto + ACL) | los que hagan falta: cada cruce y cada resultado que cambia la respuesta o lo guardado |
| `transacción`, `concurrencia`, `restricción` de la base | los que hagan falta |
| `400` de forma del cuerpo o de la query | 1 por endpoint, el más significativo; el resto, en el spec del DTO |
| `403` que depende del recurso o de su estado | los que hagan falta |
| `404` | 1 por recurso |
| `orden o id de ruta`: precedencia entre errores, id inválido | 1 representativo por recurso |

**Ninguna suite prueba `401` ni el `403` por rol.** `identity/authorization.int.spec.ts` recorre todas las rutas
registradas y tiene la tabla de ruta → roles: **una ruta nueva suma su fila ahí**, y sin ella la suite falla. Un
test que entra en dos motivos se cuenta una vez.

**Mínimo.** Por cada endpoint que escribe, el plan de tests responde, con un test o con «no aplica» y su razón:
qué guarda en cada tabla; qué errores dependen de los datos; con qué módulos habla; qué pasa si falla a mitad
de camino; y si dos pedidos a la vez pueden chocar.

## Límites

- **70 % unitarios y 30 % de integración por caso de uso**, contando todas las pruebas que lo cubren (specs
  de sus entidades, objetos de valor y mappers, más el del caso de uso, contra los tests de su endpoint). Es
  una referencia, no un umbral.
- **Sin pruebas redundantes.** Cada comportamiento se prueba una vez, en el nivel más bajo que lo puede
  demostrar: una regla de la entidad no se repite en el spec del caso de uso ni en integración; en
  integración alcanza con un caso representativo por regla. Un escenario que ya cubre otro spec se cita en
  el plan.
- **Integración:** un archivo por recurso o por caso de uso. **Como mucho 5 `describe` por archivo, cada uno
  con hasta 5 `it`**, y `it.each` para variantes del mismo caso.
- **Cupo por archivo.** No hay un número fijo: el cupo es la cantidad de pruebas que el archivo ejecuta según
  los planes de tests aprobados (cada fila de un `it.each` cuenta) y está en
  `scripts/presupuesto-integracion.json`. La verificación completa falla si un archivo lo supera o no lo
  tiene.
- **Subir un cupo, o sumar uno, pide un plan aprobado** por el desarrollador. Si hace falta un caso que el
  plan no tiene, se frena y se pregunta.

## Si un test de integración falla

Se decide quién tiene razón citando el contrato vigente. Si es el código, se corrige el código. Si el test
contradice el contrato, se corrige el test citando la sección. Si es ambiguo, se le pregunta al usuario. Un
test nunca se ajusta a lo que el código hace hoy.
