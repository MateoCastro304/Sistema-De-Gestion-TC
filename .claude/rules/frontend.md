---
paths:
    - "frontend/src/**"
---

# Cómo queda el código del frontend

Las guías completas están en `docs/arquitectura/`: `frontend.md` (visión general), `frontend-estructura.md`
(carpetas, las tres reglas entre carpetas, nombres, roles), `frontend-shared.md` (componentes, `http`,
`ApiError`, utilidades) y `frontend-mocks.md`. Acá van las reglas que no se negocian.

## Fuentes

- **El contrato vigente manda** (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto):
  endpoints, campos, reglas, códigos de error y permisos. Si choca con la HU o el prototipo, el contrato ya
  lo resolvió (§8). Si no lo resuelve, **se frena y se pregunta**; nunca se programan las dos versiones.
- **El prototipo vigente** (el HTML de un solo archivo de `docs/prototipo/` con la versión más alta:
  `node scripts/lib/fuentes.mjs prototipo`) es la fuente de las pantallas, sus textos y sus estilos (colores,
  tamaños, espaciados). Es enorme y casi sin saltos de línea: no se lee entero; se busca con
  `node scripts/lib/fuentes.mjs prototipo buscar <texto>` (sin consola, con Grep en modo `-o` y un patrón
  `.{0,300}<texto>.{0,300}`). `docs/prototipo/fuente/` puede estar desactualizada: no se usa.
- **No se inventa nada**: ni endpoints, ni campos, ni reglas, ni textos de pantalla, ni roles. Si algo no está
  en el contrato ni en el prototipo, se frena y se pregunta.
- **Solo la HU pedida.** Lo que el prototipo muestra y el contrato deja afuera (§8) no se programa, ni
  deshabilitado. Tampoco otra historia "de paso", aunque comparta pantalla o componentes.

## Alcance

- **No te vayas de la HU.** No se refactoriza, "mejora" ni arregla al paso código ajeno a la tarea. Si se ve
  un bug afuera, o el build, el lint o un test fallan por algo que no se tocó, se avisa y no se arregla.
- **No se mezclan patrones.** Si ya existe una forma de hacer algo, se sigue (por ejemplo, `customers` y
  `categories` para un formulario con react-hook-form + zod).
- **No se copia código ajeno**: ni de otros proyectos, ni de internet, ni del prototipo (su HTML no es React).
- **No se instalan dependencias** ni se cambia configuración (Vite, ESLint, tsconfig, Playwright) sin
  preguntar.

## Estructura

- A una feature se entra solo por su `index.ts`. Las dependencias van `app/ → features/ → shared/ y domain/`.
  De `app/` una feature solo usa `app/providers`. ESLint lo hace cumplir (`frontend-estructura.md` §2).
- **Imports con `@/`** para salir de la carpeta, nunca `../../`.
- Una feature nueva sigue la forma de las demás: `api/` (`*.api.ts`, `*.keys.ts`, `*.queries.ts`), `components/`,
  `pages/`, `schemas/`, `types/`, `utils/` e `index.ts`, con los nombres de `frontend-estructura.md` §3.
- Algo pasa a `shared/` cuando lo necesita una segunda feature, no antes, y sin lógica de negocio. Lo que es de
  negocio y comparten varias features va en `domain/`.

## Componentes y API

- **Antes de crear algo, se busca en la tabla "Si necesitás X, usá Y"** de `frontend-shared.md`. No se escribe
  un botón, una tabla, un modal, un buscador ni un formateador propio.
- Componentes propios en vez de nativos: `<Button>`, `<Select>`, `<CheckBox>`, `<ValueOrDash>` (no `'—'`).
- Un componente nuevo de `ui/` se exporta en `shared/components/ui/index.ts` y se importa desde
  `@/shared/components/ui`.
- **Nunca se importa `axios`.** Toda llamada usa `http` dentro del `api/<entidad>.api.ts` de la feature y
  devuelve solo `data`.
- **Los errores se tratan como `ApiError`** (`isApiError()`). Se decide por `code` o por los getters
  (`isConflict`, `isNotFound`…), nunca comparando `status` a mano. Un `400` o `409` de un campo se muestra en
  ese campo (`details`). Los mensajes se traducen en el `utils/errorMessages.ts` de la feature.
- `validateStatus` solo si se necesita un dato del cuerpo del error que `ApiError` no guarda.
- No se cambian los valores por defecto de `queryClient` desde una feature.
- Avisos con `useToast()`: `success` para lo creado o guardado, `info` para bajas, `error` para fallas.
- Toda pantalla de detalle publica su título con `useCrumbTitle()`. Todo listado lleva `PageHero` con `back`
  armado desde `PANELS`.

## Roles y permisos

- Los roles son seis (`JT`, `ERP`, `EC`, `ER`, `AT`, `AS`) y la matriz es `MODULE_ROLES` de `@/domain/roles`.
  Nunca se escriben códigos de rol ni permisos a mano en una pantalla: se usa `canAccess()`.
- Si cambia la matriz, cambia en el contrato y en `MODULE_ROLES`, nunca en una pantalla.

## Mocks (`api/*.db.ts`, `api/*.mocks.ts`)

Detalle en `docs/arquitectura/frontend-mocks.md`.

- Copian al contrato vigente; lo que el contrato no documenta de los endpoints del Sprint 1, al backend. Si
  cambia uno de los dos, el mock se actualiza en el mismo cambio.
- Un mensaje de error que la pantalla interpreta es idéntico al del backend, letra por letra.
- Se usan los helpers de `src/shared/mocks/` (`apiError`, `validationError`, `authorize`, `readPageOrError`,
  `paginate`, `readPathId`, `sameText`) en vez de armar las respuestas a mano. `authorize` recibe los roles de
  `MODULE_ROLES`.
- Se registran en `src/app/mocks/handlers.ts`. Nunca se exportan desde el `index.ts` de una feature.
- Un mock puede importar el `api/*.db.ts` y los `types/` de otra feature; nada más de otra feature.
- `shared/mocks/` es solo para los mocks: no se importa desde una pantalla, un hook ni un `*.api.ts`.

## Estilo

- Estilos en `styles/styles.css`, no en línea; el componente elige clases con `cn()`. La única excepción son
  las custom properties (`--hero-foto`, `--hero-pos`, `--rp-cols`).
- **Accesibilidad:** todo campo con su `<label>` (o `aria-label`), todo botón de solo ícono con `label` o
  `aria-label`, filas clickeables con `onRowClick` de `Table`. Los tests buscan por rol y rótulo.
- Dos botones que se reemplazan en el mismo lugar llevan `key` distintos.
- **Código en inglés; textos de pantalla y comentarios en castellano**, con el vocabulario del taller
  (encargado, fábrica, rubro, tipo de proceso).

## Documentación

- Si se cambia la API de algo de `shared/` (props, nombre, comportamiento), se actualiza
  `frontend-shared.md` en el mismo cambio. Lo mismo con `frontend-estructura.md` (carpetas, rutas, paneles) y
  `frontend-mocks.md` (helpers, usuarios de prueba, decisiones). Son documentación descriptiva (`docs.md`).
