---
paths:
    - "backend/src/**/*.ts"
    - "backend/test/**/*.ts"
    - "backend/prisma/**"
---

# Cómo se implementa una HU de backend

## Prioridades

En este orden. Si dos chocan, gana la de más arriba. Si algo contradice
`docs/arquitectura/backend.md` o un ADR, **se frena y se pregunta**: no se resuelve por cuenta propia.

1. **Fronteras del monolito modular.** Cada cosa vive en el subsistema dueño
   ([ADR-014](../../docs/decisiones/014-subsistemas.md)) y cada subsistema escribe solo sus tablas.
2. **Hexágono por subsistema.** Las dependencias apuntan hacia adentro y se comunica
   con el exterior por puertos y adaptadores.
3. **Programación orientada a objetos.** El comportamiento está en las clases del dominio, no en funciones sueltas.
4. **El contrato.** Status, `code`, `message` y forma de la respuesta según `docs/openapi/` y
   `docs/api-contract/`.
5. **Los tests**, escritos contra el contrato y los criterios, no contra el código.

## El flujo, en este orden

Siempre dentro del flujo de autorización de `.claude/CLAUDE.md`: se investiga y se propone, y recién se ejecuta con autorización.

**Antes de implementar:** el plan de la HU le pide al usuario que levante el entorno de desarrollo con `make dev-up`. La verificación (paso 11) se hace dentro del contenedor `backend`, así que tiene que estar arriba. Antes de empezar, se comprueba con un comando que solo lee:

```bash
docker compose -f infrastructure/docker/docker-compose.yaml -f infrastructure/docker/docker-compose.dev.yaml --env-file infrastructure/docker/.env.dev ps
```

1. **Especificación.** Leer lo que corresponda a la historia:
    - el CU en `docs/dominio/04-actores-y-casos-de-uso.md`;
    - sus RN en `02-reglas-de-negocio.md`;
    - las transiciones en `06-maquinas-de-estado.md`;
    - los permisos en `07-matriz-rbac.md` y `Matriz de permisos.md`, donde está la correspondencia DTC ↔ CU;
    - el contrato en `docs/api-contract/API_CONTRACT_SPRINT_2.md` y `docs/openapi/`.

    Cruzar cada escenario con su endpoint: status, `code`, `message` y `details` textuales. Si la HU, el CU y el contrato no coinciden, o falta un dato, se frena y se pregunta.

2. **Ubicación.** Decidir qué subsistema es el dueño, según ADR-014.
    - Si la historia necesita algo de **otro** subsistema: puerto en el consumidor y adaptador en su `infrastructure/acl/`, que llama a un caso de uso exportado del proveedor.
    - Dentro del **mismo** subsistema el acceso es directo.
    - Un subsistema nuevo, o una tabla cuyo dueño no está claro, se crea solo con aprobación.
3. **Documento del plan de tests**, en `.claude/plans/tests-<cu>-<nombre>.md`, **antes de escribir código**.
   Tiene dos partes:
    - una tabla escenario → test (unitario o de integración, o por qué no lleva test). Cada escenario va **una sola vez**, en el nivel más bajo que lo puede demostrar;
    - la lista de respuestas textuales del contrato.

    Al pie, el conteo de pruebas unitarias contra las de integración del caso de uso, para controlar el 70/30 (ver "Límites").
4. **Dominio**: entidades, objetos de valor y errores, con sus specs.
5. **Puertos** que haga falta: clases abstractas en `core/domain/ports/`.
6. **Caso de uso.** Su función principal es orquestar: es la **clase de control** del Diseño de Sistemas. El controller es la clase de interfaz y las entidades del dominio son las clases de entidad. Coordina y no decide.
7. **Unitarios** del caso de uso, con fakes en memoria. Solo lo esencial: el detalle de las reglas ya lo cubren los specs del dominio.
8. **Adaptadores**:
    - persistencia: repositorio Prisma y su mapper;
    - ACL;
    - HTTP: DTO de entrada, controller y mapper de respuesta;
    - módulo.
9. **Migración**, si cambia el esquema. **La IA nunca ejecuta migraciones**: ningún `make migrate-*`, `prisma migrate` ni `prisma db push`. Además, `.claude/settings.local.json` los bloquea.
    - Se modifica `backend/prisma/schema.prisma`.
    - Se le pide al usuario que genere la migración con `make migrate-create name=<nombre>`. Ese comando la crea sin aplicarla.
    - El SQL a mano se agrega a esa migración **solo** para lo que Prisma no puede expresar: índices únicos parciales, CHECK, secuencias, triggers, funciones y `ALTER TYPE … ADD VALUE`.
    - El usuario la aplica con `make migrate-dev`.
    - Nunca se edita una migración ya aplicada.
10. **Integración**, en `backend/test/modules/<subsistema>/<recurso>.int.spec.ts` o `<caso-de-uso>.int.spec.ts`, **escrita desde el documento del paso 3, no desde el código**. Solo lo que necesita HTTP y una base real. No se crean carpetas `api/` ni pruebas de API separadas.
11. **Verificación**, dentro del contenedor `backend`. El usuario lo hace con `make backend-shell`; la IA, que no puede usar una consola interactiva, corre los mismos comandos con `exec -T`:

    ```bash
    docker compose -f infrastructure/docker/docker-compose.yaml -f infrastructure/docker/docker-compose.dev.yaml --env-file infrastructure/docker/.env.dev exec -T backend sh -c "npx tsc --noEmit && npm run lint && npm test && npm run test:int"
    ```

    - `npx tsc --noEmit`
    - `npm run lint`
    - `npm test`
    - `npm run test:int`: Testcontainers usa el `docker.sock` montado en el contenedor.

    Al cerrar, actualizar la tabla escenario → test con el estado de cada test y lo que queda para revisión manual.
12. **Verificación contra la arquitectura.** Recorrer lo implementado contra `docs/arquitectura/backend.md`:
    - el checklist de "Arquitectura modular y hexagonal" de esta regla;
    - la ubicación en el subsistema dueño y la propiedad del dato ([ADR-014](../../docs/decisiones/014-subsistemas.md));
    - la anatomía del subsistema y la tabla de nombres de archivos nuevos;
    - el modelo de errores y el orden de los chequeos;
    - que no aparezca ningún desvío nuevo de la tabla "Desvíos conocidos del código actual".

    En el cierre, informar cada punto como cumplido, o como desvío con su motivo. Un desvío nuevo no se deja pasar en silencio: se corrige, o se propone registrarlo en `backend.md`.

## Arquitectura modular y hexagonal

Checklist antes de dar por terminada una HU:

- **Ningún import del `core` de otro subsistema.** Entre subsistemas solo se pasa por puerto + ACL. Un módulo exporta únicamente casos de uso, nunca repositorios ni entidades.
- **`core/domain` no importa** NestJS, Prisma, class-validator ni nada de `application` o `infrastructure`.
- **`core/application` no importa** `infrastructure`, `http` ni excepciones HTTP de NestJS (`BadRequestException`, `NotFoundException`, `ConflictException`…). Lanza errores de dominio.
- **Ningún modelo de Prisma sale de `infrastructure/persistence/`.** El mapper lo convierte en entidad.
- **Puertos**:
    - son clases abstractas que sirven de token de inyección (`{ provide: Puerto, useClass: Impl }`);
    - se nombran por la necesidad del negocio, no por la tecnología;
    - nunca son opcionales (`puerto?:`) ni se chequean con `if (this.puerto)`.
- **Entidades:** nunca usan repositorios ni puertos. Reciben por parámetro lo que necesitan.
- **Transacción:** sale de `TransactionManagerPort` en `shared/`. Nunca se llama al servicio de PDF, a S3, al correo ni a WhatsApp con una transacción abierta.
- **Reloj:** la fecha sale del `ClockPort` de `shared/`, nunca de `new Date()` en el dominio.
- **Archivos:** el subsistema dueño de la entidad la valida y después registra el archivo en `files` por ACL. `files` no ofrece un alta genérica.

## Programación orientada a objetos

- **El comportamiento va en el agregado.** Si un caso de uso tiene un `if` sobre una regla del negocio, esa decisión es de una entidad. El caso de uso solo:
    - lee lo que necesita;
    - llama al agregado;
    - persiste;
    - responde.
- **Las transiciones de estado son métodos de la entidad** (`quote.award()`, `workOrder.cancel(reason)`). Cada método rechaza lo que `docs/dominio/06-maquinas-de-estado.md` declara ilegal. Nada de `if (state === ...)` en el caso de uso.
- **Polimorfismo, no `switch` por tipo.** Lo que cambia según el tipo es un método sobreescrito en cada subclase:
    - `PlannedProcess.estimatedCost()` y `ProcessExecution.deviation()`, en las variantes propio, tercerizado y pintado;
    - el subtotal del Composite `QuoteItem`.
- **Objeto de valor para un dato que se valida al crearse** y no tiene identidad propia:
    - `create` valida y normaliza;
    - constructor privado, getters y `equals`.

    Molde: `shared/domain/cuit.ts`. Entidad, solo si tiene identidad y cambia en el tiempo.

- **Entidades con constructor privado:**
    - `create(...)` valida los invariantes;
    - `reconstruct(...)` rehidrata desde la base;
    - sin _setters_ públicos.
- **Ninguna función suelta nueva** que decida reglas o arme respuestas. Los mappers son clases con métodos estáticos.
    - `isValidPage`, `isSupplierType`, `toCategoryResponse` y `toSupplierResponse` son **deuda nombrada, no un modelo a copiar**.
    - Única excepción: los _callbacks_ que exige el framework (`bootstrap`, `validate` del ConfigModule, _transforms_ de class-transformer).

## Errores

- **Errores de dominio sin HTTP.** Extienden `DomainError` (`shared/domain/errors/`) y llevan:
    - el `code` del catálogo del contrato;
    - un `message` **en español**, porque se muestra en el frontend.

    El modelo de familias de `backend.md` todavía está sin implementar. Mientras tanto, los errores nuevos extienden `DomainError` o `DomainValidationError`, y su traducción se agrega en el filtro del módulo. No se suman filtros `@Catch()` que capturan todo.

- **Orden de los chequeos**: 401 → 400 de forma (pipe) → 403 → 404 → 409/422 → 400 de contenido. **Un pedido rechazado no escribe nada.**
- **Si el permiso no depende del recurso**, se chequea antes de leerlo: 403 antes que 404.
- **Escritura en un paso** cuando dos pedidos simultáneos pueden ganar los dos: `WHERE` condicional o restricción en la base, y el repositorio devuelve si escribió. Pasa con los correlativos (RN04, RN06) y el bloqueo de inicio de sesión.
- **Errores de Prisma:** el `P2002` (violación de unicidad) se traduce **en el repositorio** a un error de dominio de conflicto, nunca a una excepción HTTP.

## HTTP

- **DTO de entrada** con class-validator: solo validación **sintáctica**. Las reglas semánticas van en el dominio.
- **Controller delgado:** traduce el pedido, invoca el caso de uso y mapea la respuesta.
- **La baja se expone con `DELETE`**, aunque sea lógica (`isActive = false`). No se agregan rutas `PATCH …/deactivate`.

## Moldes y antimoldes

- **Molde:** el subsistema `supplier`. Tiene:
    - errores de dominio con filtro tipado;
    - `create` y `reconstruct` con argumentos con nombre;
    - specs de todos sus casos de uso.
- **De `customers` no se copia:**
    - excepciones HTTP en los casos de uso;
    - filtros `@Catch()` que deducen el campo leyendo el mensaje;
    - `Error` genérico en las entidades;
    - puertos opcionales;
    - `PATCH …/deactivate`;
    - _setters_ públicos.

    Son desvíos registrados en `backend.md`. No se corrigen al pasar: si una HU toca uno, se propone la corrección por separado.

## Nombres e idioma

- **Código en inglés.** Comentarios, documentación y mensajes al usuario, en español.
- **Los archivos nuevos** siguen la tabla de `docs/arquitectura/backend.md` (sección "Nombres e idioma"):
    - `.entity.ts`, `.vo.ts`, `.error.ts`;
    - `<verbo>-<sustantivo>.use-case.ts`;
    - `<caso-de-uso>.request.dto.ts`;
    - `prisma-<x>.repository.ts`, `<x>-prisma.mapper.ts`;
    - `<destino>-<puerto>.adapter.ts`.
- **Los archivos que ya existen no se renombran.** Renombrarlos al pasar mezcla un refactor con la HU.

## Tests contra los criterios y el contrato, no contra el código

La estrategia completa está en `docs/testing/pruebas-backend.md`. Hay **dos niveles: unitario e integración**.

Un test escrito mirando la implementación confirma lo que el código hace, no lo que el contrato promete, y da verde aunque el endpoint esté mal.

Lista contra falsos positivos:

- **Forma exacta del recurso:** `Object.keys(body).sort()` contra la lista del contrato, o `toEqual` completo. `toMatchObject` solo para mirar un campo puntual después de haber fijado la forma en otro test.
- **Errores:** status, `error`, el `code` del contrato si el módulo ya lo emite, y `details` exacto (`toEqual`). No se compara el texto de `message`.
- **La base sin cambios después de un error:** leer el estado antes del pedido y compararlo después.
- **Nunca un test que fije un desvío del contrato como esperado.** Si el código no cumple, el test falla y se corrige el código, o se nombra el desvío como lo pide `backend/test/README.md`.
- **Reloj fijo** cuando el resultado depende de la fecha, con los valores exactos calculados en el documento del paso 3.
- **Sin etiquetas de caso de uso ni de caso de prueba** en los nombres. `describe` lleva la clase o el endpoint, e `it` el comportamiento esperado. La relación escenario → test vive en el documento del paso 3.

## Límites

- **70 % unitarios y 30 % de integración por caso de uso**, contando todas las pruebas que lo cubren:
  - unitarias: los specs de sus entidades, objetos de valor y mappers, más el del propio caso de uso;
  - integración: los tests de su endpoint.

  Es una referencia, no un umbral.
- **Sin pruebas redundantes.** Cada comportamiento se prueba una vez, en el nivel más bajo que lo puede demostrar:
  - una regla de la entidad no se repite en el spec del caso de uso ni en integración;
  - en integración alcanza con un caso representativo por regla.

  Un escenario que ya cubre otro spec se cita en la tabla del documento.
- **Integración:** un archivo por recurso o por caso de uso específico. **Como mucho 5 `describe` por archivo, cada uno con hasta 5 `it`.** Si no alcanza, el archivo se divide por caso de uso. Usar `it.each` para variantes del mismo caso.
