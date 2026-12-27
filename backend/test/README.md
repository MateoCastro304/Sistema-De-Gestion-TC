# Pruebas de integración del backend — Tornería Castro

Esta carpeta tiene las **pruebas de integración**. Las unitarias van en `src/**/*.spec.ts`, al lado del código.

La estrategia completa está en [Pruebas del backend](../../docs/testing/pruebas-backend.md): los dos niveles, el reparto 70/30 por caso de uso, qué va en cada nivel y cómo evitar pruebas redundantes.

Cada prueba de integración:

1. **Levanta la aplicación NestJS completa:** `AppModule` con `configureApp()`, la misma configuración HTTP que `main.ts`.
2. **Hace una petición HTTP real con Supertest**, que recorre controller → caso de uso → dominio → repositorio Prisma → **PostgreSQL real**.
3. **Verifica en la misma prueba el contrato y la base:**
   - el contrato: status y forma de la respuesta según el contrato vigente (el `API_CONTRACT_SPRINT_<n>.md` de número más alto en `docs/api-contract/`);
   - la base: qué quedó guardado y qué no.

## Estructura

```
backend/test/
├── jest-integration.config.ts       ← `test:int`: un archivo por suite
├── jest-integration-all.config.ts   ← `test:int:all`: copia de la anterior, con varios workers y las entradas de `int-all/`
├── int-all/                         ← load-shard.ts reparte las suites; shard-<n>.entry.spec.ts carga una parte
├── tsconfig.json
├── modules/<subsistema>/<recurso>.int.spec.ts       ← las pruebas, un archivo por recurso…
├── modules/<subsistema>/<caso-de-uso>.int.spec.ts   ← …o por caso de uso específico
│   (technical-catalog/process-type/ usa <verbo>-<recurso>: post-process-type, get-process-type, get-exchange-rate)
└── shared/
    ├── harness/    global-setup, global-teardown, worker-database, container-registry, test-app
    ├── contract/   envelopes.ts → expectData / expectError / expectNoContent · errors.ts → expectErrorCode (status, `error`, `code` y `details` exactos) · <recurso>.ts → la forma exacta de un recurso (por ejemplo `quotation.ts` y `work-order.ts`)
    ├── factories/  <entidad>.factory.ts → a<Entidad>Body() y create<Entidad>() · <subsistema>-db.ts → limpieza y estado previo compuesto de un subsistema (por ejemplo `work-order-db.ts`)
    │               purchase-order.factory.ts → cotizaciones cotizadas con ítems de precio fijo (createQuotationToAward: el precio sale de los componentes, no de las columnas de precio), documentos de orden de compra y su limpieza (createPurchaseOrderDocument, aPurchaseOrderBody, agreedLines, snapshotPurchaseOrderState, clearPurchaseOrderTables)
    │               quotation-history.factory.ts → filas de historial de estados y cotizaciones con fechas propias (createRequestStatusChange, createQuoteStatusChange, createDatedQuote, setQuoteRequestStatus, clearStatusChanges), para probar la consulta de solicitudes
    │               assembly.factory.ts → anAssemblyBody() y aComponentBody() (cuerpo de un conjunto y de un componente), createAssembly() y createSubassembly() (un conjunto guardado, de uno o dos niveles) y findStoredItems(), que lee los ítems de todos los niveles con sus costos
    │               material.factory.ts · supplier-factory.ts → además, deactivateMaterial(id) y deactivateSupplier(id), que dan de baja un registro existente (`isActive` en falso) para probar el rechazo y el aviso de bajas en un ítem
    │               work-order.factory.ts · quote-component.factory.ts → siembran con Prisma una orden de trabajo en cualquier estado y su historial (createWorkOrder, createWorkOrderStatusChange; clearWorkOrders va antes de borrar las cotizaciones) y un componente de un conjunto o una reparación, de primer o segundo nivel (createQuoteComponent)
    └── fakes/      file-storage.fake.ts → FakeFileStorage, en lugar del almacenamiento de archivos · mutable-clock.fake.ts → MutableClock, un reloj al que se le cambia el día · failing-quoting-repositories.fake.ts → repositorios de `quoting` que fallan para los ids elegidos · failing-work-order-repository.fake.ts → el repositorio de `work-orders`, que falla al guardar la marca de demora de los ids elegidos
```

- **Base de datos:** `global-setup` levanta un PostgreSQL efímero con Testcontainers, aplica las migraciones y corre el seed mínimo (`prisma db seed`: los estados de la tabla `status`, sin datos de demostración). Hay **un contenedor por corrida** y, adentro, **una base por worker**: `global-setup` clona la base ya preparada (`<base>_w<n>`) y `worker-database.ts` apunta cada worker a la suya.
- **Aplicación:** `startTestApp()`, `stopTestApp()` y `getPrisma()` están en `shared/harness/test-app.ts`. `startTestApp([overrides])` reemplaza el proveedor de un puerto que sale del proceso: por ejemplo, `FILE_STORAGE_OVERRIDE` (`factories/file.factory.ts`) cambia el almacenamiento S3 por un `FakeFileStorage`, que firma las lecturas como `https://files.test/<key>`, y `CLOCK_OVERRIDE` (`factories/clock.factory.ts`) fija `ClockPort.today()` en `2026-11-20` para lo que depende de la fecha.
- **Datos:**
  - `a<Entidad>Body()` arma el **cuerpo de la petición** con los nombres del contrato y no toca la base.
  - `create<Entidad>()` **guarda** con Prisma el estado previo que necesita la prueba.

> **Excepción heredada.** `modules/supplier/` tiene sus pruebas repartidas en `int/` y `api/`, con una configuración aparte (`jest-api.config.ts`, script `test:api`) y escenarios duplicados. No es el modelo a seguir: está pendiente unificarlas en `modules/supplier/*.int.spec.ts` ([A-06](../../docs/seguimiento/pendientes-actuales.md#a-06--p2--unificar-los-tests-de-proveedores-y-quitar-el-nivel-de-api)).

## Fakes

`shared/fakes/` guarda implementaciones en memoria que reemplazan en las pruebas a un puerto hacia un servicio externo. Hoy hay dos: `file-storage.fake.ts`, con la clase `FakeFileStorage`, que implementa `FileStoragePort` (subsistema `files`), y `preview-generator.fake.ts`, con `FakePreviewGenerator` (ver más abajo). Así las pruebas no usan S3 ni la red.

Cada suite crea su instancia y la pasa al arrancar la aplicación:

```ts
const storage = new FakeFileStorage();
app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
```

La usan las suites de `modules/quoting/` y `modules/files/`. Si la prueba depende de lo que haya en el almacenamiento, se vacía con `storage.reset()` en `beforeEach`.

| Para | Se usa |
| --- | --- |
| Simular que el cliente subió el original, con un tamaño dado | `upload(key, sizeBytes)` |
| Saber si lo subido sigue ahí | `hasUpload(key)` |
| Ver qué subidas se borraron | `deletedUploads` |
| Ver las copias definitivas que existen | `keptKeys()` |
| Ver todas las copias que se crearon, incluidas las ya borradas | `createdCopies` |
| Comparar la URL de subida que devuelve la API | `uploadUrl(key)` |

El archivo exporta además los nombres de los dos contenedores, `UPLOADS_BUCKET` (subidas) y `KEPT_BUCKET` (copias definitivas), que también usa `factories/file.factory.ts`. Esa factoría arma dos clases de archivo: `createFile()`, uno confirmado y con la vista previa lista, como el que usa un ítem, y `createRequestFile()`, el de una solicitud recién subido, con la vista previa en `PROCESSING`.

### Conversor de vistas previas y reloj

`FakePreviewGenerator` (`shared/fakes/preview-generator.fake.ts`) reemplaza a `PreviewGeneratorPort`: ninguna prueba llama al servicio de conversión. Sin programar nada, convierte con éxito y devuelve las claves que se le pidieron. Se pasa al arrancar la app: `{ provide: PreviewGeneratorPort, useValue: generator }`. Sin ese override, la app usa el adaptador sin configurar: el procesamiento de la cola no toma archivos ni escribe la base.

| Para | Se usa |
| --- | --- |
| Programar la respuesta de un archivo (resultado o error), una por llamada | `program(fileId, ...outcomes)` |
| Ver las llamadas hechas, o las de un archivo | `calls`, `callsOf(fileId)` |
| Ver cuántas conversiones corrieron a la vez | `peakInFlight` |
| Detener las conversiones hasta soltarlas | `hold()`, que devuelve la función que las suelta |
| Volver al estado inicial | `reset()` |

Los reintentos y los bloqueos de la cola dependen de la hora, así que `MutableClock` (`shared/fakes/mutable-clock.ts`) es un reloj que la prueba mueve con `advance(ms)` o `set(fecha)`; se pasa como `{ provide: ClockPort, useValue: clock }`. Las filas de la cola se arman con `createFile()`, que acepta además `processingLockedAt`, `nextAttemptAt` y `processingAttempts` (`createRequestFile()` no).

El fake guarda claves y tamaños, no contenido: no comprueba las URL firmadas ni su vencimiento, ni reproduce fallas de S3. El adaptador real tiene sus pruebas unitarias en `src/subsystems/files/infrastructure/external/`.

## Convenciones

- **Organización:**
  - Un archivo por recurso (`categories.int.spec.ts`) o por caso de uso específico (`register-supplier.int.spec.ts`). Las dos formas son válidas y conviven (por ejemplo, `quoting/` tiene un archivo por caso de uso).
  - **Como mucho 5 `describe` por archivo, cada uno con hasta 5 `it`.** Si no alcanza, el archivo se divide por caso de uso. Las variantes del mismo caso van con `it.each`.
  - **Cada archivo tiene un cupo de pruebas ejecutadas** (cada fila de `it.each` cuenta), el que aprobó su plan de tests, en `scripts/presupuesto-integracion.json`. La verificación completa falla si un archivo lo supera o no lo tiene.
  - Un `describe` por recurso y uno anidado por endpoint, por ejemplo `describe('POST /categories')`.
  - El `it` describe el comportamiento esperado, sin etiquetas de caso de uso.
- **Cuatro pasos en cada prueba:** Preparar → Ejecutar → Contrato → Base.
  - Un `2xx` no alcanza: hay que confirmar que se guardó.
  - Un `4xx` tampoco: en el rechazo representativo de cada escritura hay que confirmar que **no** se guardó nada.
- **Qué se prueba:** solo lo que necesita HTTP y una base real. Las reglas del dominio ya están probadas en las unitarias, así que acá alcanza con un caso representativo por regla, sin recorrer todas las combinaciones de validación.
- **Limpieza:** en `beforeEach`, `deleteMany()` de las tablas del spec (en cotizaciones, `clearQuotingTables()` borra `quote`, `file` y `part` enteras), empezando por las hijas (`customer` → `factory` → `category`; en fábricas y encargados, `clearCustomersTables()` suma antes las cotizaciones y solicitudes). Se borran datos, no el contenedor. Las suites que comparten base corren en serie.
- **Rutas sin prefijo:** nginx quita `/api` antes de llegar al backend.
- **Errores:** se distinguen por `statusCode`, `error` y `details`, nunca por el texto de `message`. La forma esperada es `{ statusCode, error, message, path, timestamp, details? }`.
- **La base es real:** no se mockean repositorios ni `PrismaService`.
- **Autenticación:** las pruebas inician sesión con `signInAs` (`shared/harness/auth.ts`). El 401 lo cubre `modules/identity/authorization.int.spec.ts` para todas las rutas registradas: las suites no lo repiten. Un endpoint que exige un permiso suma como mucho un 403, con un solo rol sin permiso. Qué más va a integración: [`rules/backend-tests.md`](../../.claude/rules/backend-tests.md).

## Las pruebas obedecen al contrato

Donde el backend se desvía del contrato vigente, la prueba queda **en rojo a propósito**. Es una brecha a corregir en el código, no una prueba rota. Nunca se ajusta la prueba al comportamiento actual.

## Cómo correr

Las pruebas corren dentro del contenedor `backend`, con el entorno levantado:

```bash
make dev-up
```

```bash
make backend-test-int
```

`make backend-test-int` corre `npm run test:int:all`: todas las suites en una sola corrida, con el archivo de cada una en el reporte (`[identity/login] › …`). Las suites se reparten entre los workers y cada uno carga el grafo de `AppModule` una sola vez, no una por suite. Cada suite sigue levantando y cerrando su propia app. Las suites no deben declarar `beforeAll`/`afterAll` fuera de su `describe`, y las dos configs (`jest-integration*.config.ts`) deben mantenerse iguales salvo por `displayName`, `testMatch`, `maxWorkers` y `globals`.

**Workers.** Por defecto, la mitad de los núcleos y como mucho 3. `INT_WORKERS` lo cambia, de 1 a 4; cada worker suma unos 0,4 GB de memoria. Desde `make backend-shell`:

```bash
INT_WORKERS=1 npm run test:int:all
```

Para un solo archivo o una carpeta, `SUITE=<patrón de ruta>`, que corre `npm run test:int` (un archivo por suite) solo con los que coinciden:

```bash
make backend-test-int SUITE=categories
```

```bash
make backend-test-int SUITE=modules/quoting
```

Hace falta Docker. El script usa `node --experimental-vm-modules` porque el runtime de Prisma carga su compilador WASM con `import()` dinámico dentro de la VM de Jest.

## Agregar las pruebas de un módulo nuevo

1. Crear `shared/factories/<entidad>.factory.ts` con `a<Entidad>Body()` y `create<Entidad>()`.
2. Crear `modules/<subsistema>/<recurso>.int.spec.ts`, o `<caso-de-uso>.int.spec.ts` si el caso de uso amerita su propio archivo.
3. Correr solo ese archivo hasta que pase, o hasta que el único rojo sea una brecha documentada. Después, correr toda la suite.
