# Propuesta: completar el contrato §3.13 (HU-14.1, DTC-228)

Estado: **a autorizar por el desarrollador**. Nada de esto está en el contrato todavía.
Contrato: `docs/api-contract/API_CONTRACT_SPRINT_3.md`. Cada cambio dice dónde va y el texto exacto.
Ninguno lo define el prototipo 3.2 (no tiene esos mensajes): los textos son propuestos, con el estilo de los
que ya están.

---

## C1 · `issuedQuotationCount`: qué estados cuentan (duda 7)

**Dónde:** "La pieza", fila `issuedQuotationCount` (L4324).

**Queda:**

> Solo en las búsquedas de piezas: cantidad de cotizaciones **emitidas** con algún ítem de esta pieza, en
> cualquier estado distinto de `DRAFT` (`QUOTED`, `EXPIRED`, `AWARDED`, `PARTIALLY_AWARDED`). Los borradores no
> cuentan (HU-14.1, escenarios 5 y 6)

---

## C2 · Errores nuevos del alta (dudas 2, 3 y 4)

**Dónde:** `POST /quotations/{quotationId}/items`.

**a) Párrafo de los identificadores (L4643-4645). Queda:**

> Los importes se cargan **en la moneda de la cotización** (RN28). Los identificadores (`materialId`,
> `processTypeId`, `supplierId`, `part.partId`) tienen que ser de registros existentes; los proveedores, además,
> activos y del tipo de la tabla. Los `documentIds` tienen que ser archivos **confirmados** de la solicitud de
> esta cotización: uno que no existe o cuya subida no se confirmó se rechaza igual que uno de otra solicitud.

**b) Filas nuevas en la tabla del `400` (después de "Proveedor de otro tipo o dado de baja"):**

| Situación | `field` | `message` |
| --- | --- | --- |
| Llega más de un material (una lista) (escenario 16) | `material` | "El ítem lleva un solo material" |
| Material que no existe | `material.materialId` | "El material no existe." |
| Tipo de proceso que no existe | p. ej. `ownProcesses[0].processTypeId` | "El tipo de proceso no existe." |
| Proveedor que no existe | p. ej. `painting.supplierId` | "El proveedor no existe." |
| `EXISTING` con una pieza que no existe | `part.partId` | "La pieza no existe." |

La fila "Archivo que no es de la solicitud" pasa a decir: "Archivo que no es de la solicitud, no existe o no
está confirmado", con el mismo `field` y `message`.

**c) Respuesta nueva, después del `409`:**

> **`422 Unprocessable Entity`**
>
> `ITEM_WITHOUT_COST`: el costo total del ítem da 0,00 (CU-14.1, A15; RN12). Con todos los importes mayores a 0
> solo pasa por redondeo (por ejemplo, 0,01 kg a $ 0,01). "El ítem tiene que tener al menos un costo: el costo
> total da $ 0,00." No se registran el ítem ni la pieza.

---

## C3 · `PATCH`: material `null` y pintura nueva (dudas 4 y 9)

**Dónde:** `PATCH /quotations/{quotationId}/items/{itemId}`, tabla del cuerpo (L4778-4779) y `400`.

**Filas de la tabla del cuerpo. Quedan:**

| Campo | Si no llega | Si llega |
| --- | --- | --- |
| `material` | No cambia | Se modifican los campos que llegan. El ítem siempre tiene material: `null` se rechaza (`material`, "El material es obligatorio: elegilo de la lista o registrá uno nuevo") |
| `painting` | No cambia | Objeto: si el ítem ya tiene pintura, modifica los campos que llegan; si no tiene, la crea y tiene que traer **todos** sus campos, como en el alta (cada faltante con su `field`, p. ej. `painting.liters`, y el mensaje del alta). `null`: quita la pintura |

**En el `400`, después del ejemplo:** "Los demás `details` son los del alta, con los mismos `field` y `message`."

**En el `422` (nuevo):** "`ITEM_WITHOUT_COST`, como en el alta, si después del cambio el costo total da 0,00."

---

## C4 · Orden de las validaciones (duda 10)

Mismo formato que el que se agregó en §3.14 para las condiciones comerciales.

**Dónde:** al final de `POST /quotations/{quotationId}/items` (antes del `---`).

> **Orden de las validaciones**
>
> Si coinciden varios errores, responde el primero de esta lista:
>
> 1. Sin sesión o sin permiso → `401` · `403`.
> 2. Identificador de la ruta que no es entero → `400 INVALID_PATH_PARAMETER`.
> 3. Cuerpo inválido (campos faltantes, tipos, números, longitudes, `type`, una lista en `material`, campos
>    desconocidos; sin mirar la base) → `400 VALIDATION_ERROR`, con todos los `details` de este paso juntos.
> 4. La cotización no existe → `404 QUOTATION_NOT_FOUND`.
> 5. La cotización no está en `DRAFT` → `409 QUOTATION_NOT_DRAFT`.
> 6. Referencias (pieza de otra fábrica o inexistente, variante sin pieza base, material, tipo de proceso o
>    proveedor inexistente, proveedor de otro tipo o dado de baja, archivos que no son de la solicitud) →
>    `400 VALIDATION_ERROR`, con todos los `details` de este paso juntos.
> 7. La pieza ya existe → `409 PART_ALREADY_EXISTS` o `PART_DRAWING_EXISTS`; un archivo ya es de otra pieza →
>    `409 FILE_BELONGS_TO_OTHER_PART`.
> 8. Costo total en cero → `422 ITEM_WITHOUT_COST`.

**Dónde:** al final de `PATCH /quotations/{quotationId}/items/{itemId}`.

> **Orden de las validaciones:** el del alta, con dos cambios: en el paso 3 también se rechazan el cuerpo vacío,
> `type`, `part` y `material: null`; después del paso 4 va el ítem que no existe o no es de la cotización
> (`404 QUOTATION_ITEM_NOT_FOUND`); y en el paso 6 también va un `id` de componente que no es del ítem.

**Dónde:** al final de `DELETE /quotations/{quotationId}/items/{itemId}`.

> **Orden de las validaciones:** `401` · `403` → `400 INVALID_PATH_PARAMETER` → `404 QUOTATION_NOT_FOUND` →
> `404 QUOTATION_ITEM_NOT_FOUND` → `409 QUOTATION_NOT_DRAFT`.

---

## C5 · Catálogo de códigos de error (§5.3) y cambios (§7.4)

- §5.3, fila nueva: `422` · `ITEM_WITHOUT_COST` · "El costo total del ítem da 0,00." · `POST` y `PATCH` de ítems.
- §7.4, en la lista de códigos incorporados en el Sprint 3: `ITEM_WITHOUT_COST`.

---

## C6 · Seguimiento: foto de la pieza (duda 5)

**Dónde:** `docs/seguimiento/inconsistencias-documentales.md`, al final (no es normativa).

> ### DOC-23 · Foto de la pieza sin plano
>
> [HU-14.1](../dominio/historias-de-usuario/sprint3/hu-14.1-registrar-item-de-cotizacion.md) (escenario 11) y
> [CU-14.1](../dominio/04-actores-y-casos-de-uso.md) (A3) muestran la foto de las piezas sin plano para
> elegirlas. El prototipo V3.2 la muestra solo si la pieza tiene una. El contrato no le da foto a la pieza y deja
> el origen como punto abierto (P-02, D-63): la pantalla muestra la tarjeta sin imagen hasta que se defina.

---

## Qué no cambia

- Acentos en el plano (duda 1): el contrato ya los quita; no se toca.
- Unidad del material (duda 6): ya está en D-62 y DOC-14.
- Límites (duda 8): quedan como están (D-77, P-06).
- Búsqueda con las dos listas (duda 11): es del cliente; el prototipo ya lo resuelve (gana la coincidencia
  exacta) y la tabla "Cómo decide el cliente" no necesita cambio.
