# Shared del frontend

Este documento describe todo lo que hay en `frontend/src/shared/`: los componentes de interfaz, el cliente HTTP, `ApiError`, las utilidades y los helpers de los mocks. Antes de escribir un componente o una función nueva, fijate acá si ya existe.

`shared/` no tiene lógica de negocio y no conoce ni `app/` ni `features/` (ver la regla 2 en [frontend-estructura.md](frontend-estructura.md)). Todo lo que hay acá sirve igual para Proveedores, Cotizaciones o cualquier pantalla futura. Lo que sí es de negocio y comparten varias features (los roles y la matriz de permisos) está en `domain/`, no acá.

```
shared/
├── api/                # http, ApiError, Page<T>, queryClient
├── components/
│   ├── ui/             # Button, Input, FieldLabel, Select, Table, Modal, PageHero... (todo por index.ts)
│   ├── feedback/       # EmptyState
│   └── forms/          # PasswordField
├── hooks/              # usePagedList
├── lib/                # cn, cuit, dates, formatPhone, heroPhoto, money, normalizeText, rowTone
├── mocks/              # Helpers de los mocks de MSW (solo desarrollo y tests)
└── types/              # (vacía por ahora)
```

---

## 1. Si necesitás X, usá Y

| Si necesitás...                                              | Usá                                   | Importar desde                          |
| ------------------------------------------------------------ | ------------------------------------- | --------------------------------------- |
| Llamar al backend                                            | `http`                                | `@/shared/api/http`                     |
| Saber qué tipo de error devolvió la API                      | `isApiError()` + `error.isConflict`, `isNotFound`, etc. | `@/shared/api/ApiError` |
| Tipar una respuesta paginada `{ items, total, page, limit }` | `Page<T>`                             | `@/shared/api/pagination`               |
| El tamaño de página por defecto (20)                         | `DEFAULT_PAGE_SIZE`                   | `@/shared/api/pagination`               |
| Subir el contenido de un archivo a la URL firmada que dio la API | `uploadToSignedUrl()`, `SignedUpload` | `@/shared/api/signedUpload`             |
| Paginar en el navegador una lista que ya tenés entera        | `usePagedList()`                      | `@/shared/hooks/usePagedList`           |
| Los controles de página debajo de una tabla                  | `<Pagination />`                      | `@/shared/components/ui`                |
| Un listado                                                   | `<Table />` (`variant="cards"` en el rediseño) | `@/shared/components/ui`       |
| Qué mostrar cuando un listado está vacío, sin resultados o con error | `<EmptyState />`              | `@/shared/components/feedback/EmptyState` |
| Mostrar un dato o un guion si falta                          | `<ValueOrDash />`                     | `@/shared/components/ui`                |
| Mostrar un teléfono legible (`+54 9 351 444-5678`)           | `formatPhone()`                       | `@/shared/lib/formatPhone`              |
| Mostrar o leer un monto con formato argentino (`1.385,50`, `$ 1.557,00`) | `formatMoney()`, `formatArs()`, `formatUsd()`, `parseMoney()` | `@/shared/lib/money` |
| Un botón                                                     | `<Button />`                          | `@/shared/components/ui`                |
| Un botón de eliminar                                         | `<TrashButton />`                     | `@/shared/components/ui`                |
| El ícono del tacho de basura                                 | `<IconTrash />`                       | `@/shared/components/ui`                |
| Un campo de texto con label, error y ayuda                   | `<Input />`                           | `@/shared/components/ui`                |
| Un campo de contraseña con el ojo para mostrarla (y, si hace falta, "Generar") | `<PasswordField />` | `@/shared/components/forms/PasswordField` |
| El rótulo de un campo que no es `Input` (un `Select`, un textarea, un grupo) | `<FieldLabel />` | `@/shared/components/ui` |
| Un desplegable                                               | `<Select />` (no `<select>` nativo)   | `@/shared/components/ui`                |
| Un casillero de selección                                    | `<CheckBox />`                        | `@/shared/components/ui`                |
| Un buscador con lupa                                         | `<SearchField />`                     | `@/shared/components/ui`                |
| Mostrar una fecha con hora en la hora de Córdoba (`15/10/2026 09:30`, `1 oct 2026 · 10:22`) | `formatDateTime()`, `formatLongDateTime()` | `@/shared/lib/dates` |
| Buscar sin importar mayúsculas ni acentos                    | `normalizeText()`                     | `@/shared/lib/normalizeText`            |
| Un diálogo o una confirmación de borrado                     | `<Modal />` (`tone="danger"` para borrar) | `@/shared/components/ui`            |
| La cabecera con foto de un listado o de un panel             | `<PageHero />`                        | `@/shared/components/ui`                |
| La flecha "← Volver" de un alta, un detalle o un formulario  | `<BackLink fallback={…} />`           | `@/shared/components/ui`                |
| Volver o salir desde el código ("Cancelar", después de guardar) | `useGoBack(fallback)`              | `@/shared/hooks/useGoBack`              |
| La flecha "← Volver" de un listado que cuelga de un panel    | `<PageHero back={…} />`               | `@/shared/components/ui`                |
| Poner una foto de fondo en una cabecera armada a mano (alta o detalle) | `heroPhoto()`               | `@/shared/lib/heroPhoto`                |
| Una etiqueta de categoría                                    | `<Badge />`                           | `@/shared/components/ui`                |
| El estado de un registro en un listado, con su color         | `<StatusBadge />`                     | `@/shared/components/ui`                |
| El cuadrado (o círculo) con iniciales o ícono de un registro | `<Avatar />`                          | `@/shared/components/ui`                |
| El ícono de una entidad (encargado, fábrica, proveedor...)   | `<EntityIcon />`                      | `@/shared/components/ui`                |
| El color de una fila según si está activa o dada de baja     | `toneByStatus()`                      | `@/shared/lib/rowTone`                  |
| Validar un CUIT en un formulario                             | `cuitError()` / `isValidCuit()`       | `@/shared/lib/cuit`                     |
| Mostrar un CUIT como `XX-XXXXXXXX-X`                         | `formatCuit()`                        | `@/shared/lib/cuit`                     |
| Armar clases CSS condicionales                               | `cn()`                                | `@/shared/lib/cn`                       |
| Simular un endpoint en un mock de MSW                        | `apiError()`, `authorize()`, `paginate()`... | `@/shared/mocks/...` (ver sección 7) |
| Avisarle al usuario que algo salió bien o mal                | `useToast()` *                        | `@/app/providers/ToastContext`          |
| Mostrar el nombre del registro abierto en la miga de pan     | `useCrumbTitle()` *                   | `@/app/providers/BreadcrumbContext`     |
| Saber quién es el usuario de la sesión y sus roles           | `useSession()` *                      | `@/app/providers/SessionContext`        |
| Pedir confirmación antes de salir de un formulario con cambios | `useUnsavedChanges(dirty)` *        | `@/app/providers/UnsavedChangesContext` |
| Saber qué roles hay o si un usuario puede usar un módulo     | `ROLES`, `ROL_LABEL`, `canAccess()` † | `@/domain/roles`                        |

\* Estos hooks no están en `shared/` sino en `app/providers/`. Es la única parte de `app/` que una feature puede importar (ESLint lo controla).

† Los roles no están en `shared/` porque son de negocio: viven en `domain/roles.ts` (ver [frontend-estructura.md](frontend-estructura.md#11-roles-y-permisos-domainrolests)).

---

## 2. Cliente HTTP (`shared/api/http.ts`)

`http` es una instancia de axios ya configurada. **Ninguna feature importa `axios` directamente**: todas las llamadas pasan por acá.

| Configuración  | Valor                                                    |
| -------------- | -------------------------------------------------------- |
| `baseURL`      | `VITE_API_URL`, o `/api` si no está definida            |
| `timeout`      | 15 segundos                                              |
| Headers        | `Content-Type: application/json`                         |
| Autenticación  | Agrega `Authorization: Bearer <token>` cuando hay token, salvo a una URL absoluta |

Tiene dos interceptores:

- **De request:** agrega el `accessToken` si hay sesión. El token vive **sólo en memoria** y lo guarda la sesión con `setAccessToken()`; nunca va a `localStorage`. A una URL absoluta (`http://…`, `https://…`) no se lo agrega: no es de la API, es por ejemplo la URL firmada del almacenamiento donde se sube un archivo (contrato vigente, documentación de la solicitud). Esa llamada pasa también `withCredentials: false` y los `headers` que dio la API.
- **De response:** convierte **cualquier** error en un `ApiError`. Ninguna pantalla recibe errores de axios. Además maneja la sesión (contrato §4):
  - `401 ACCESS_TOKEN_EXPIRED`: hace **un solo** `POST /auth/refresh`, aunque venzan varias peticiones a la vez, y las repite con el token nuevo. El usuario no se entera.
  - `401 SESSION_EXPIRED` o `UNAUTHENTICATED`: avisa que la sesión terminó, y la app va al ingreso.
  - Los errores de `/auth/login` y `/auth/refresh` no pasan por esta lógica: los maneja quien llama (el ingreso, el arranque). `/auth/change-password` y `/auth/logout` sí: si la sesión ya estaba cerrada (por ejemplo, otro equipo cambió la contraseña), su `401` lleva al ingreso como cualquier otra petición.

`shared/` no conoce `features/`, así que `http` no sabe cómo renovar el token ni qué es el ingreso: se lo enseña `app/providers/SessionProvider.tsx` con `configureSession({ refresh, onSessionEnd })`. Ninguna feature llama a `setAccessToken` ni a `configureSession`.

### Cómo se usa

Las llamadas viven en el `api/<entidad>.api.ts` de cada feature. Son funciones `async` que devuelven solo `data`:

```ts
import { http } from '@/shared/api/http'
import type { Page } from '@/shared/api/pagination'

export async function listCustomers(params?: CustomerListParams): Promise<Page<Customer>> {
  const { data } = await http.get<Page<Customer>>('/managers', { params })
  return data
}
```

Las rutas son relativas al `baseURL` (`/managers`, no `/api/managers`). Los parámetros `undefined` no se mandan en la query string.

En el frontend el feature y sus funciones se siguen llamando `customers` (`listCustomers`, `useCustomers`), pero el backend llama `Manager` al encargado: la ruta es `/managers` y las de un encargado, `/factories/{factoryId}/managers/{id}`.

### Catálogos chicos y listados grandes

Los catálogos chicos (**Fábricas** y **Rubros**) se piden enteros y la pantalla filtra y pagina en el navegador con `usePagedList`. El backend no acepta un `limit` mayor a **100** (responde `400`), así que no se puede pedir "una página grande":

- **Rubros** pide una sola página de 100 y devuelve solo `data.items`:

  ```ts
  export async function listCategories(): Promise<Category[]> {
    const { data } = await http.get<Page<Category>>('/categories', { params: { page: 1, limit: 100 } })
    return data.items
  }
  ```

- **Fábricas**, y cualquier lista que se necesite completa (por ejemplo, los encargados activos para contarlos por fábrica con `useAllCustomers`), pagina con `fetchAllPages` de a 100 hasta traer todo (ver [Paginación](#paginación-sharedapipaginationts)).

Los listados grandes (**Encargados** y **Proveedores**) dejan que el backend filtre y pagine: le pasan la búsqueda, los filtros y la página, y devuelven el `Page<T>` completo. La pantalla usa `total` para `<Pagination />` y `keepPreviousData` para que no parpadee al cambiar de página.

### `queryClient` (`shared/api/queryClient.ts`)

Es el cliente de React Query de toda la app (lo monta `app/providers/QueryProvider.tsx`). Sus valores por defecto:

- **Consultas:** se reintentan hasta 2 veces solo si fue un error de red o del servidor (5xx). Un 400, 404 o 409 no se reintenta, porque repetir no cambia la respuesta.
- **`staleTime` de 1 minuto:** si volvés a una pantalla dentro de ese minuto, los datos salen de la caché sin pedir nada.
- **Mutaciones:** nunca se reintentan. Si un POST se reintentara después de que el backend ya lo procesó, se duplicaría el registro.

### Paginación (`shared/api/pagination.ts`)

- `Page<T>`: la forma de las respuestas paginadas del backend (`items`, `total`, `page`, `limit`). La página empieza en 1.
- `DEFAULT_PAGE_SIZE = 20`: coincide con el default del backend.
- `fetchAllPages(fetchPage, limit)`: pide página tras página hasta juntar `total` y devuelve todos los items en un array. Para listas que se necesitan completas sin pasarse del tope del backend (`limit` máximo 100):

  ```ts
  const factories = await fetchAllPages(
    (page, limit) => http.get<Page<FactoryWire>>('/factories', { params: { page, limit } }).then((res) => res.data),
    100,
  )
  ```

### Subida a una URL firmada (`shared/api/signedUpload.ts`)

Los archivos se suben en tres pasos (contrato vigente, §3.15 y §3.16): la feature pide la subida a la API, sube el contenido a la URL firmada que le devolvió y lo confirma. El segundo paso es igual para todos:

- `SignedUpload`: el `upload` de la respuesta (`method`, `url`, `headers`, `expiresAt`).
- `uploadToSignedUrl(upload, file)`: hace el `PUT` con los headers que dio la API, sin cookies ni `Authorization` (es una URL absoluta) y sin el límite de 15 s de `http`, porque un archivo de 50 MB tarda más.

Lo usan la documentación de la solicitud y el documento de la orden de compra.

---

## 3. `ApiError` (`shared/api/ApiError.ts`)

Todo error que sale de `http` es un `ApiError`, con estas propiedades:

| Propiedad | Qué tiene                                                                  |
| --------- | -------------------------------------------------------------------------- |
| `status`  | Código HTTP. `0` significa que no hubo respuesta (sin red, backend caído, timeout) |
| `code`    | Código del catálogo del contrato (`INVALID_CREDENTIALS`, `USERNAME_TAKEN`...). Falta en los errores de red y en los endpoints viejos que todavía no lo mandan |
| `message` | Mensaje para mostrar (del backend, o uno en español por defecto)           |
| `details` | Errores por campo, `{ field, message }[]` (400 de validación y 409 de unicidad). Lista vacía si el error no es de un campo |
| `field`   | El campo que causó el error, si el backend lo informa (por ejemplo, `cuit` en un 409 de proveedores) |
| `retryAfterSeconds` | Los segundos del header `Retry-After`, si vino (el `423 USER_BLOCKED` del ingreso los usa para decir cuánto esperar) |

Se crea con `new ApiError(status, message, { code, details, field, retryAfterSeconds })`; las opciones son todas optativas.

Y estos atajos para no comparar códigos a mano:

| Getter           | Es `true` cuando...                       |
| ---------------- | ----------------------------------------- |
| `isNetworkError` | `status === 0`                            |
| `isValidation`   | 400 o 422                                 |
| `isAuth`         | 401 o 403                                 |
| `isSessionEnd`   | `code` `SESSION_EXPIRED` o `UNAUTHENTICATED` (`http` ya llevó al ingreso: no se avisa) |
| `isNotFound`     | 404                                       |
| `isConflict`     | 409 (choque con una regla de negocio)     |
| `isServer`       | 500 o más                                 |

### De dónde sale el `message`

1. Si el backend manda una lista de mensajes, se usa el primero.
2. Si manda un texto, se usa ese texto (y `field`, si vino).
3. Si no manda nada, se usa un mensaje en español según el código (por ejemplo, 403: *"No tenés permiso para realizar esta acción."*).
4. Sin respuesta: *"Error de red..."* o, si fue timeout, *"El servidor tardó demasiado..."*.

> Las respuestas de error del contrato traen `code`, y los 400 y 409 informan los campos en `details` (contrato vigente, §5). La pantalla tiene que decidir por `code`, no por el texto (por ejemplo, el ingreso marca los campos de un `VALIDATION_ERROR`). No diseñes nada nuevo en base a `field`: es la forma vieja de proveedores.

### Cómo se usa

En un `catch` o en el `onError` de una mutación, el error es `unknown`. `isApiError()` le confirma al compilador que es un `ApiError`:

```ts
import { isApiError } from '@/shared/api/ApiError'

if (isApiError(error) && error.isConflict) {
  // ...
}
```

Muchos mensajes del backend del Sprint 1 están en inglés y pensados para desarrolladores. Por eso cada feature traduce sus casos conocidos en `utils/errorMessages.ts` y deja pasar tal cual solo los de red y servidor, que `http.ts` ya arma en español:

```ts
export function factoryErrorMessage(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    if (error.isNetworkError || error.isServer) return error.message
    if (error.isConflict) return 'Ya existe una fábrica registrada con ese CUIT.'
    if (error.isNotFound) return 'La fábrica ya no existe.'
  }
  return fallback
}
```

Rubros es la excepción: sus 409 ya vienen en español y se muestran tal cual.

### Cuando necesitás otro dato del cuerpo del error

`ApiError` guarda solo `message`, `details` y `field`; el resto del cuerpo se pierde. Si una pantalla necesita otro dato, la llamada acepta ese código como respuesta válida con `validateStatus` y lee el cuerpo ella misma. Es lo que hace el alta de Rubros: si un 409 trae el `categoryId` de un rubro dado de baja, lo reactiva con `/restore`.

> Hoy el backend ya no manda ese 409: si el nombre es de un rubro dado de baja, el alta lo reactiva y responde `201` con el rubro, igual que un alta nueva (la pantalla muestra "Rubro "X" creado."). La rama del 409 con `categoryId` quedó en el código pero no se usa; el ejemplo sirve igual para el patrón.

```ts
const response = await http.post<Category | CreateConflictBody>('/categories', input, {
  validateStatus: (status) => (status >= 200 && status < 300) || status === 409,
})
```

Si después de leerlo el caso sigue siendo un error, se lanza un `ApiError` a mano (`throw new ApiError(409, mensaje)`). Así la pantalla lo maneja igual que cualquier otro.

---

## 4. Componentes de interfaz (`shared/components/ui/`)

Se importan todos juntos desde `@/shared/components/ui`. Los estilos viven en `styles/styles.css`: los componentes solo eligen qué clases poner.

### `Button`

Acepta todas las props de un `<button>` nativo, más:

- `variant`: `primary` (por defecto), `secondary` (botón translúcido para el panel oscuro de la cabecera), `outline` o `danger`.
- `block`: ocupa todo el ancho.

`type` es `button` por defecto: para enviar un formulario hay que poner `type="submit"`.

**Botón dentro de un texto.** Para una acción que va en medio de una frase y abre algo en la misma pantalla ("¿No aparece? + Registrar empleado"), un `<button type="button" className="link-inline">`: se ve como un enlace en negrita. No es `Button` (que es un botón con fondo) ni `.link-btn` (la píldora "Ver" de las filas). Si la acción navega a otra pantalla, va un `<Link>`.

**Cuidado al intercambiar botones en el mismo lugar.** Si al tocar un botón se renderiza otro en su lugar (por ejemplo "Editar" → "Guardar cambios" con `type="submit"`), ponele un `key` distinto a cada uno. Si no, React reutiliza el mismo `<button>`, le cambia el `type` en medio del click y el navegador envía el formulario. Pasó en los detalles de encargado y de fábrica.

### `TrashButton`

Botón de eliminar: gris en reposo y rojo al pasar el mouse.

- `label` es obligatorio y dice **qué** se borra: "Eliminar proveedor", no "Eliminar".
- Sin `children` es un botón redondo solo con ícono (para filas de tabla). Con `children` es una pastilla con texto (para barras de acciones).
- El lector de pantalla lo anuncia con `label`, salvo que `children` diga lo mismo: ahí lo anuncia el texto. Así un texto corto como "Quitar" se anuncia "Quitar pintura".
- `disabled` lo deshabilita.

### `IconTrash`

El dibujo del tacho. Normalmente no se usa suelto: ya lo incluyen `TrashButton` y `Modal tone="danger"`. El grupo `<g className="lid">` no se puede quitar, porque el CSS lo rota para abrir la tapa.

### `Input`

Campo de texto con `label`, `error` y `hint` (el error tiene prioridad sobre la ayuda). `full` lo hace ocupar todas las columnas de un `.form-grid`. `prefix` muestra un texto fijo adentro del campo, a la izquierda (`"$"`, `"US$"`, como los montos de tipos de proceso), y `suffix` uno a la derecha (`"días hábiles"`): son sólo visuales, no entran en el valor ni en el nombre accesible. Usa `forwardRef`, así que funciona con `register()` de react-hook-form.

`required` pone el "*" rojo en el rótulo y `aria-required` en el campo (no activa la validación nativa: la valida zod). `optional` pone "Opcional" en gris al lado del rótulo. Todo campo de un formulario lleva una de las dos marcas, como en el prototipo; el rótulo nunca lleva "(opcional)" ni "*" escritos.

Si no se le pasa `id`, genera uno con `useId()`: así el `<label>` siempre queda asociado al campo, tocar el rótulo enfoca el input y el lector de pantalla lo anuncia con su nombre. Los tests E2E encuentran los campos por su rótulo (`getByLabel`), así que esto no se puede romper.

### `FieldLabel`

El rótulo de un campo, con las mismas marcas que `Input` (`required`, `optional`). Se usa donde el rótulo se escribe aparte: un `Select`, un textarea, un grupo de checkboxes. `htmlFor` lo asocia al campo; `id` sirve para un `aria-labelledby`; `as="span"` cuando no nombra a un control nativo. Ni el "*" ni "Opcional" entran en el nombre accesible, así que `getByLabel('Apellido')` sigue funcionando.

```tsx
<FieldLabel htmlFor="factory-category" required>
  Rubro
</FieldLabel>
```

### `Select`

Desplegable propio, con el estilo del rediseño y accesible por teclado (flechas, Inicio/Fin, Enter, Escape, búsqueda por letra). Es un botón con `role="combobox"` y una lista con `role="listbox"` dibujada en un portal (así no la recorta el panel oscuro ni un modal).

- `onChange` recibe **el valor**, no un evento.
- Es genérico: con opciones tipadas, el valor llega con su tipo sin castear.
- `placeholder`: el texto cuando el valor no coincide con ninguna opción (por ejemplo `''`).
- `variant`: `field` (campo de formulario, por defecto) o `glass` (filtros dentro del panel oscuro).
- `invalid` pinta el borde de error; `disabled` lo deshabilita.
- Se nombra con un `<label htmlFor={id}>` o, en los filtros sin rótulo visible, con `aria-label` ("Filtrar por rubro").
- Con react-hook-form va dentro de un `<Controller>`, pasándole `value`, `onChange`, `onBlur` y `ref` del `field`.

```tsx
<Select
  id="supplierType"
  value={form.supplierType}
  onChange={(type) => setForm((f) => ({ ...f, supplierType: type }))}
  options={SUPPLIER_TYPES.map((t) => ({ value: t, label: t }))}
/>
```

Para un filtro con "Todos", la opción "Todos" es una más con valor `''`, no un placeholder: volver a elegirla limpia el filtro.

### `CheckBox`

Casillero grande (34px) para tablas y celular. Por dentro sigue siendo un `<input type="checkbox">`, así que teclado y lector de pantalla funcionan igual. `label` es el texto para el lector de pantalla. No propaga el click, así que puede ir dentro de una fila clickeable.

### `SearchField`

Buscador con lupa para las barras de herramientas. `onChange` recibe el texto. `placeholder` es obligatorio; `label` es el nombre accesible y, si falta, se usa el placeholder. Para filtrar en el navegador, compará con `normalizeText()`; si filtra el backend, conviene esperar ~300 ms antes de pedir (como Encargados y Proveedores).

### `Table`

Tabla genérica: cada columna (`Column<T>`) dice su `header` y cómo pintar su celda (`render`).

| Prop           | Para qué                                                                  |
| -------------- | ------------------------------------------------------------------------- |
| `columns`, `data`, `rowKey` | Obligatorias: columnas, filas y clave única por fila        |
| `variant`      | `table` (por defecto, `<table>` clásico) o `cards` (filas en tarjeta, la del rediseño) |
| `gridTemplate` | Anchos de columna en `cards`. Las flexibles van con `minmax(0, Nfr)`, no con `1fr` a secas, para que los textos largos no desborden |
| `rowClassName` | Clase extra por fila, por ejemplo la franja de color (`table__row--azul`) |
| `onRowClick`   | Hace clickeable la fila entera, también con Enter y Espacio (la selección del modo eliminación). Solo en `cards` |
| `rowHref`      | Tocar la fila abre esa URL, como su "Ver". Sólo mouse: la fila no se vuelve botón y el teclado entra por el "Ver". En las dos variantes |
| `emptyState`   | Lo que se muestra sin filas (un `<EmptyState />`)                         |
| `emptyMessage` | Texto simple sin filas, si no hay `emptyState`                            |
| `footer`       | Pie de la tarjeta (un `<Pagination />`)                                   |

Cada columna también acepta:

- `align`: `left` (por defecto) o `center`. Vale para las dos variantes, en el encabezado y en las celdas.
- `cellClassName`: una clase extra para la celda, por ejemplo `table__cell--fin` para alinear al final en `cards`.

En `variant="cards"` las filas son `<div class="table__row">` sin roles de tabla: por eso los tests buscan las filas por esa clase.

### `Pagination`

Pie de un listado: "Mostrando 1–20 de 87" y los botones de página. Va en el `footer` de `Table`. Sirve tanto si pagina el backend como si la lista está entera en memoria (con `usePagedList`). Con `total === 0` no muestra nada. `disabled` bloquea los botones mientras llega la página pedida.

### `ValueOrDash`

Muestra el dato o, si falta (vacío, solo espacios, `null` o `undefined`), un guion gris. Usalo en vez de escribir `'—'` a mano: así el guion es siempre igual y en celular la celda vacía se esconde. Combina con `formatPhone`, que devuelve `''` si no hay teléfono:

```tsx
<ValueOrDash value={formatPhone(c.phone)} className="table__cell--mono" />
```

### `Modal`

Diálogo que se dibuja sobre toda la página (`role="dialog"`, nombrado con su `title`). Se cierra con Escape o con un click afuera (que empiece y termine en el fondo: seleccionar texto adentro y soltar afuera no la cierra), y bloquea el scroll del fondo mientras está abierto. Con una ventana encima de otra, Escape cierra solo la de arriba.

- `open`, `onClose` y `title` son obligatorios.
- `size`: `sm`, `md` (por defecto), `lg` o `xl` (1100 px, la ventana de un visor de archivos).
- `closeButton={false}` quita la × de la cabecera, para cuando el pie ya trae su propio "Cerrar" (el visor de archivos): sin ella habría dos botones "Cerrar". Escape y el click afuera siguen cerrando.
- `tone="danger"` es la confirmación de un borrado: agrega el tacho y el rojo.
- Los botones de acción van en `footer`. Para enviar un formulario del cuerpo desde el pie, el botón lleva `type="submit"` y `form={idDelForm}`.

### `PageHero`

Cabecera de un listado o de un panel: fondo azul marino con una foto del taller a la derecha.

| Prop            | Para qué                                                            |
| --------------- | ------------------------------------------------------------------- |
| `eyebrow`       | Rótulo chico arriba del título ("Catálogo de")                       |
| `accent`        | Última palabra del rótulo, resaltada ("proveedores")               |
| `title`         | Título                                                              |
| `photo`         | Foto importada de `@/assets/`                                       |
| `photoPosition` | Encuadre de la foto (`background-position`). Sin ella, el CSS la pone en `65% center` |
| `back`          | La URL del panel del que cuelga: muestra "← Volver" (`BackLink`) arriba del rótulo |
| `variant`       | `list` (por defecto) deja lugar para la barra de herramientas de abajo; `panel` es para los paneles de tarjetas |
| `children`      | Bajada debajo del título (en los listados, el total: "**5** rubros registrados") |

En un listado, el enlace de vuelta sale de la configuración de paneles, así el texto y la ruta no se escriben a mano:

```tsx
import { PANELS } from '@/features/catalogs/panels'

<PageHero
  eyebrow="Catálogo de"
  accent="rubros"
  title="Rubros"
  photo={fotoDisco}
  photoPosition="center 45%"
  back={PANELS.clientes.to}
/>
```

Las altas y los detalles no usan `PageHero`: arman su propia cabecera `.page-header--foto` y le pasan la foto con `heroPhoto()`.

### `BackLink`

"← Volver", arriba del título: va a la pantalla desde la que se llegó, como el botón del navegador, y no a una fija. `fallback` es a dónde va si se abrió la URL directo (el listado, el panel o la pantalla de la que cuelga). En un formulario, `onBack` reemplaza la vuelta para pedir confirmación si hay cambios.

```tsx
<BackLink fallback="/catalogos/fabricas" />
<BackLink fallback={draftPath(quotation.id)} onBack={cancel} />
```

### `Badge`

Etiqueta corta. `variant`: `azul`, `ambar`, `verde`, `neutral` (registro dado de baja), `peligro` (estado que impide usar el registro, como un usuario bloqueado) o `suave` (categoría de texto libre, como el rubro de una fábrica). `azul`, `ambar`, `verde` y `suave` se ven iguales (el tipo se distingue por el ícono); sólo `neutral` y `peligro` tienen color propio, con los tonos de la paleta (`--rp-peligro`, `--rp-peligro-fondo`). `icon` agrega un `EntityIcon` a la izquierda.

### `StatusBadge`

El estado de un registro en un listado, con un color por `tone`: `ambar` (pendiente), `azul` (en curso), `verde` (cumplido), `neutral` (cerrado) o `peligro` (alerta, como "Ofertas vencidas"). Como en el prototipo, el estado en el encabezado de un detalle va con `Badge`.

### `Avatar`

Muestra las iniciales del `name` (máximo 2) o, si se pasa `icon`, el ícono de la entidad.

- `tone`: `azul` (por defecto), `ambar`, `verde`, `neutral` o `suave`. Son los mismos nombres que en `Badge`, así el avatar y la etiqueta de una fila combinan sin mapear nada.
- `shape`: `square` (por defecto) para empresas y proveedores, `round` para personas (encargados).
- `size="lg"`: la versión grande del encabezado de un detalle.

### `EntityIcon`

Íconos fijos por tipo de registro: `encargado`, `fabrica`, `rubro`, `proveedor`, `material`, `repuesto`, `pintura`, `tercerizado`, `proceso`, `empleado` y `usuario`. Toma tamaño y color del contenedor. Para agregar uno nuevo, se suma su trazo a `PATHS`; los trazos están en el `IC` del prototipo. En los listados va dentro de un `Avatar`, al lado del nombre, en la primera columna (`table__cell--nombre`).

---

## 5. Feedback (`shared/components/feedback/`)

### `EmptyState`

Lo que se ve en lugar de las filas cuando no hay nada para mostrar.

- `kind`: `empty` (todavía no hay registros, por defecto), `no-results` (la búsqueda no encontró nada) o `error` (no se pudieron traer; se anuncia al lector de pantalla con `role="alert"`).
- `title` es obligatorio; `children` es la línea de ayuda.
- `action` es el botón para salir del estado: dar de alta, limpiar la búsqueda o reintentar.
- `card` le da fondo de tarjeta propio. Dentro de `<Table emptyState={…} />` no hace falta; sí cuando va suelto, como en el "no encontrado" de un detalle.

```tsx
<Table
  emptyState={
    <EmptyState kind="no-results" title="No encontramos proveedores" action={<Button onClick={clear}>Limpiar búsqueda</Button>}>
      Probá con otro nombre o CUIT.
    </EmptyState>
  }
  /* ... */
/>
```

---

## 6. Hooks y utilidades

### `usePagedList(items, pageSize?)` — `shared/hooks/`

Pagina en el navegador una lista que ya está entera en el cliente (hoy **Fábricas** y **Rubros**). Recibe la lista **ya filtrada** y devuelve `{ page, setPage, pageItems, pageSize, total, totalPages }`, listo para `<Pagination />`.

Si la lista se achica y la página actual queda fuera de rango, devuelve la última que existe. Igual, al cambiar la búsqueda conviene llamar a `setPage(1)` para volver al principio.

```tsx
const visible = categories.filter((c) => normalizeText(c.name).includes(term))
const { pageItems, page, setPage, pageSize, total } = usePagedList(visible)
```

No lo uses en un listado que pagina el backend (Encargados, Proveedores): ahí la página la decide la API.

### `useGoBack(fallback)` — `shared/hooks/`

Lo que usa `BackLink`, para volver desde el código:

- `goBack()`: a la pantalla desde la que se llegó o, con la URL directa, a `fallback`. Para "Cancelar" y para cerrar un formulario que se abrió desde la pantalla a la que se vuelve.
- `leaveTo(path)`: a una pantalla en particular, sin que su "Volver" regrese a esta. Para pasar del alta al detalle de lo creado o salir de algo que se eliminó.

Después de crear o guardar no se usa `navigate(path)`: dejaría el formulario en el historial y "Volver" regresaría a él.

### `shared/lib/`

| Función                     | Qué hace                                                                 |
| --------------------------- | ------------------------------------------------------------------------ |
| `cn(...partes)`             | Une clases CSS y descarta las falsas: `cn('btn', activo && 'btn--on')`  |
| `normalizeText(texto)`      | Pasa a minúsculas y saca acentos, para comparar en búsquedas ("gomez" encuentra "Gómez") |
| `formatPhone(valor)`        | Muestra un celular argentino guardado como `+549` + 10 dígitos como `+54 9 351 444-5678`. Asume código de área de 2 dígitos para el 11 y de 3 para el resto. Cualquier otro formato lo devuelve tal cual; si no hay valor, devuelve `''` |
| `cuitError(valor)`          | Devuelve qué tiene de malo un CUIT, en un mensaje para el usuario, o `null` si es válido. Aplica las mismas reglas que el backend. No decide si el campo es obligatorio |
| `isValidCuit(valor)`        | `true` si el CUIT es válido                                              |
| `cuitDigits(valor)`         | Deja solo los dígitos: `"30-71234567-1"` → `"30712345671"`              |
| `formatCuit(cuit)`          | Muestra 11 dígitos como `XX-XXXXXXXX-X`                                 |
| `toneByStatus(activo)`      | Tono de fila según el estado: `azul` si está activo, `neutral` si está dado de baja |
| `heroPhoto(url)`            | Devuelve el `style` que pasa una foto al CSS como `--hero-foto`, para las cabeceras `.page-header--foto` de altas y detalles |
| `formatMoney(n)` / `formatArs(n)` / `formatUsd(n)` | Dos decimales con punto de miles y coma decimal: `1.385,50`, `$ 1.385,50`, `US$ 1,13` |
| `parseMoney(texto)` | Lee un monto escrito por el usuario (`1.385,50`, `1385,5`, `1385.5`, con o sin `$`): `{ ok: true, value }` o `{ ok: false, problem }`, con `missing`, `invalid` (no es un número mayor a 0) o `decimals` (más de dos) |
| `roundMoney(n)` | Redondea a dos decimales |
| `formatDateTime(iso)` | Una fecha UTC de la API en la hora de Córdoba: `15/10/2026 09:30` |
| `formatLongDateTime(iso)` | El formato largo de los detalles: `1 oct 2026 · 10:22` |

El backend guarda los teléfonos sin separadores y el CUIT de las fábricas en 11 dígitos: por eso los formateadores existen. Nunca guardes el valor formateado.

### Componentes de formulario (`shared/components/forms/`)

Campos que usa más de una feature y que no son de `ui/`. Se importan por su archivo, no hay `index.ts`.

- **`PasswordField`**: campo de contraseña con su rótulo, el error debajo y el botón del ojo ("Mostrar contraseña" / "Ocultar contraseña"). `visible` y `onToggleVisible` vienen de afuera: en el alta de usuario los dos campos comparten el ojo; en "Cambiar contraseña" cada campo tiene el suyo. El ojo queda fuera del orden de Tab (`tabIndex={-1}`), así Tab pasa de un campo al siguiente. `onGenerate`, si llega, suma el botón "Generar". `required` pone el "*" y `aria-required`. Recibe `ref`, así que funciona con `register()` de react-hook-form. Lo usan el alta de usuario y "Cambiar contraseña".

### Carpetas reservadas

`shared/types/` existe pero todavía está vacía. Es para tipos técnicos que use más de una feature.

---

## 7. Helpers de los mocks (`shared/mocks/`)

Solo los usan los `*.mocks.ts` de las features, que se cargan en desarrollo con `VITE_USE_MOCKS=true` y en los tests E2E. **El código de la app nunca importa de acá.** La lista de helpers y cómo se arma un mock están en [frontend-mocks.md](frontend-mocks.md#helpers).
