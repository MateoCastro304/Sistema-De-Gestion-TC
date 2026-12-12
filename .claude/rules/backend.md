---
paths:
    - "backend/src/**/*.ts"
    - "backend/prisma/**"
---

# Cómo queda el código del backend

## Prioridades

En este orden. Si dos chocan, gana la de más arriba. Si algo contradice `docs/arquitectura/backend.md` o
un ADR, **se frena y se pregunta**: no se resuelve por cuenta propia.

1. **Fronteras del monolito modular.** Cada cosa vive en el subsistema dueño
   ([ADR-014](../../docs/decisiones/014-subsistemas.md)) y cada subsistema escribe solo sus tablas.
2. **Hexágono por subsistema.** Las dependencias apuntan hacia adentro y se comunica con el exterior por
   puertos y adaptadores.
3. **Programación orientada a objetos.** El comportamiento está en las clases del dominio, no en funciones
   sueltas.
4. **El contrato vigente** (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto): status,
   `code`, `message` y forma de la respuesta.
5. **Los tests**, escritos contra el contrato y los criterios, no contra el código (`backend-tests.md`).

## Ubicación

- El dueño de cada cosa sale de ADR-014.
- Si se necesita algo de **otro** subsistema: puerto en el consumidor y adaptador en su
  `infrastructure/acl/`, que llama a un caso de uso exportado del proveedor.
- Dentro del **mismo** subsistema el acceso es directo.
- Un subsistema nuevo, o una tabla cuyo dueño no está claro, se crea solo con aprobación.

## Arquitectura modular y hexagonal

Lo marcado con **(hook F#)** lo chequea `.claude/hooks/fronteras.mjs` después de cada edición: si aparece,
el hook lo informa y se corrige en el momento. `node .claude/hooks/fronteras.mjs --todo` revisa todo el
backend. Los desvíos que ya existían están en `.claude/hooks/desvios-conocidos.json`, que solo se achica.

- **(hook F1) Ningún import del `core` de otro subsistema.** Entre subsistemas solo se pasa por puerto + ACL. Un
  módulo exporta únicamente casos de uso, nunca repositorios ni entidades. La única otra importación permitida
  es la de un módulo: `infrastructure/<x>.module.ts` importa la clase `…Module` del `infrastructure/` del otro
  subsistema, sin alias, `*` ni `default`.
- **(hook F2) `core/domain` no importa** NestJS, Prisma, class-validator ni nada de `application` o
  `infrastructure`.
- **(hook F3) `core/application` no importa** `infrastructure`, `http` ni excepciones HTTP de NestJS
  (`BadRequestException`, `NotFoundException`, `ConflictException`…). Lanza errores de dominio.
- **(hook F4) Ningún modelo de Prisma sale de `infrastructure/persistence/`.** El mapper lo convierte en
  entidad. El cliente se importa de `src/generated/prisma/`.
- **Puertos:**
    - son clases abstractas que sirven de token de inyección (`{ provide: Puerto, useClass: Impl }`);
    - se nombran por la necesidad del negocio, no por la tecnología;
    - **(hook F5)** nunca son opcionales (`puerto?:`) ni se chequean con `if (this.puerto)`.
- **Entidades:** nunca usan repositorios ni puertos. Reciben por parámetro lo que necesitan.
- **Transacción:** sale de `TransactionManagerPort` (`shared/transaction/`). Nunca se llama al servicio de
  PDF, a S3, al correo ni a WhatsApp con una transacción abierta.
- **(hook F6) Reloj:** la fecha sale de `ClockPort` (`shared/clock/`), nunca de `new Date()` en el dominio ni en la
  aplicación. Construir una fecha derivada de otra (`new Date(x)`) está bien.
- **Archivos:** el subsistema dueño de la entidad la valida y después registra el archivo en `files` por
  ACL. `files` no ofrece un alta genérica.

## Programación orientada a objetos

- **El comportamiento va en el agregado.** Si un caso de uso tiene un `if` sobre una regla del negocio, esa
  decisión es de una entidad. El caso de uso solo lee lo que necesita, llama al agregado, persiste y
  responde. Es la **clase de control**; el controller es la de interfaz y las entidades, las de entidad.
- **Las transiciones de estado son métodos de la entidad** (`quote.award()`, `workOrder.cancel(reason)`).
  Cada método rechaza lo que `docs/dominio/06-maquinas-de-estado.md` declara ilegal. Nada de
  `if (state === ...)` en el caso de uso.
- **Polimorfismo, no `switch` por tipo.** Lo que cambia según el tipo es un método sobreescrito en cada
  subclase (p. ej. `PlannedProcess.estimatedCost()` en las variantes propio, tercerizado y pintado; el
  subtotal del Composite `QuoteItem`).
- **Objeto de valor** para un dato que se valida al crearse y no tiene identidad propia: `create` valida y
  normaliza; constructor privado, getters y `equals`. Molde: `shared/domain/cuit.ts`.
- **Entidades con constructor privado:** `create(...)` valida los invariantes; `reconstruct(...)` rehidrata
  desde la base; sin _setters_ públicos.
- **Ninguna función suelta nueva** que decida reglas o arme respuestas. Los mappers son clases con métodos
  estáticos. `isValidPage`, `isSupplierType`, `toCategoryResponse` y `toSupplierResponse` son deuda
  nombrada, no un modelo a copiar. Única excepción: los _callbacks_ que exige el framework (`bootstrap`,
  `validate` del ConfigModule, _transforms_ de class-transformer).

## Errores

- **Errores de dominio sin HTTP.** Extienden una familia de `shared/domain/errors/` (`ValidationError`,
  `NotFoundError`, `ConflictError`, `BusinessRuleError`) y llevan el `code` del catálogo del contrato y un
  `message` **en español** (se muestra en el frontend). Las familias las traduce a HTTP el filtro global
  (`shared/http/filters/`): un módulo nuevo no agrega filtro propio ni `@Catch()` que capture todo. Los
  filtros por módulo que ya existen siguen como están, y sus errores no se migran de paso. Un filtro de
  controller tiene prioridad sobre el global: si un error de familia sale por un controller con filtro propio
  (como `QuotingDomainErrorFilter`), su `code` se agrega a ese filtro con el status de su familia
  (`docs/arquitectura/backend.md`, "Convivencia con los filtros de módulo").
- **Orden de los chequeos:** 401 → 400 de forma (pipe) → 403 → 404 → 409/422 → 400 de contenido.
  **Un pedido rechazado no escribe nada.**
- **Si el permiso no depende del recurso**, se chequea antes de leerlo: 403 antes que 404.
- **Escritura en un paso** cuando dos pedidos simultáneos pueden ganar los dos: `WHERE` condicional o
  restricción en la base, y el repositorio devuelve si escribió (correlativos RN04 y RN06, bloqueo de inicio
  de sesión).
- **`P2002`** (unicidad) se traduce **en el repositorio** a un error de dominio de conflicto, nunca a una
  excepción HTTP.

## HTTP

- **DTO de entrada** con class-validator: solo validación sintáctica. Las reglas semánticas van en el dominio.
- **Controller delgado:** traduce el pedido, invoca el caso de uso y mapea la respuesta.
- **La baja se expone con `DELETE`**, aunque sea lógica (`isActive = false`). No se agregan rutas
  `PATCH …/deactivate`.

## Esquema y migraciones

- Se modifica `backend/prisma/schema.prisma` y se le pide al usuario `make migrate-create name=<nombre>`
  (la crea sin aplicarla) y después `make migrate-dev`. **La IA nunca las ejecuta.**
- El SQL a mano se agrega a esa migración **solo** para lo que Prisma no expresa: índices únicos parciales,
  CHECK, secuencias, triggers, funciones y `ALTER TYPE … ADD VALUE`.
- Nunca se edita una migración ya aplicada.

## Moldes y antimoldes

- **Molde:** el subsistema `supplier`: errores de dominio con filtro tipado, `create` y `reconstruct` con
  argumentos con nombre, specs de todos sus casos de uso.
- **De `customers` no se copia:** excepciones HTTP en los casos de uso, filtros `@Catch()` que deducen el
  campo leyendo el mensaje, `Error` genérico en las entidades, puertos opcionales, `PATCH …/deactivate`,
  _setters_ públicos. Son desvíos registrados en `backend.md`: no se corrigen al pasar; si una tarea toca
  uno, se propone la corrección por separado.
- Un desvío nuevo no se deja pasar en silencio: se corrige, o se propone registrarlo.

## Nombres e idioma

- **Código en inglés.** Comentarios, documentación y mensajes al usuario, en español.
- **Archivos nuevos** según la tabla de `docs/arquitectura/backend.md` ("Nombres e idioma"): `.entity.ts`,
  `.vo.ts`, `.error.ts`; `<verbo>-<sustantivo>.use-case.ts`; `<caso-de-uso>.request.dto.ts`;
  `prisma-<x>.repository.ts`, `<x>-prisma.mapper.ts`; `<destino>-<puerto>.adapter.ts`.
- **Los archivos que ya existen no se renombran**: mezcla un refactor con la tarea.
