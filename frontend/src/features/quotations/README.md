# Cotizaciones: registrar cotización (DTC-1 · CU-14), ítems (DTC-228 · CU-14.1), condiciones comerciales (DTC-229 · CU-14.3) y orden de compra (DTC-10 · CU-23)

El Encargado de Cotización (`EC`) arma una cotización a partir de una solicitud: carga los datos generales, la deja en Borrador, la retoma las veces que haga falta y la emite. La fuente de verdad es el contrato vigente (`docs/api-contract/API_CONTRACT_SPRINT_<n>.md` con el `<n>` más alto), en la sección de cotizaciones. Sobre el borrador se cargan los ítems (HU-14.1): cada uno con su pieza, material, procesos, pintura y repuestos, en una carga guiada por pasos. También las condiciones comerciales (HU-14.3): condición de pago, descuento general, descuentos por ítem y seña. El listado y el detalle de solo lectura con "Retomar" (HU-15) son de otra historia.

Rutas, solo para `EC` (módulo `quoting` de `MODULE_ROLES`). No tienen entrada en el menú: se llega desde el botón "Cotizar" de la solicitud (HU-13) y desde "Retomar" (HU-15). Mientras tanto, por URL.

| Ruta | Pantalla |
| --- | --- |
| `/cotizar/:requestId` | `NewQuotationPage`: "Cotizar COT-x", los datos generales de una cotización nueva |
| `/cotizar/borrador/:id` | `QuotationDraftPage`: la carga del borrador |
| `/cotizar/borrador/:id/items/nuevo` | `ItemPage`: "Nuevo ítem", la carga guiada de un ítem del borrador |
| `/cotizar/borrador/:id/items/:itemId` | `ItemPage`: "Editar ítem". Si la cotización no es un borrador o el ítem no existe, vuelve al borrador |
| `/cotizar/borrador/:id/condiciones` | `CommercialConditionsPage`: las condiciones comerciales del borrador. Sin borrador con ítems, vuelve a la cotización |

"Cancelar", "Salir" y "Eliminar borrador" vuelven al detalle de la solicitud, `/solicitudes/:id`, que es de HU-13.

La orden de compra (HU-23) es del Encargado de Recepción (`ERP`, módulo `purchaseOrders`): `/cotizaciones/:id/orden-de-compra` → `PurchaseOrderPage`. Se llega desde el detalle de la cotización (HU-15) y vuelve a él, `/cotizaciones/:id`; mientras tanto, por URL.

## Datos generales (CU-14, pasos 1 a 7)

| Paso | Qué pasa | Dónde |
| --- | --- | --- |
| Solicitud | `GET /quotation-requests/{id}`: título, subtítulo con la fábrica y el costado "Solicitud" con sus datos y su documentación | `pages/NewQuotationPage.tsx`, `components/RequestSummary.tsx` |
| Avisos | Asignada a otro EC (quien cotiza queda como responsable), sin número de pedido y/o sin documentación, solicitud cerrada | `NewQuotationPage.tsx` |
| Propuestos | El valor del dólar de `GET /exchange-rate` (vacío y con aviso si responde `502`) y 7 días hábiles (valor fijo del front, decisión del desarrollador) | `schemas/general-data.schema.ts` |
| Validación | Moneda obligatoria; valor del dólar mayor a 0 con hasta dos decimales; plazo entero de 1 a 365 días hábiles; observaciones hasta 1000 caracteres. Con errores: "Revisá los campos marcados: la cotización no se creó." | `general-data.schema.ts` |
| Alta | `POST /quotations` → aviso "Cotización COT-x-n creada en Borrador." (más "La solicitud pasó a En cotización." si estaba Pendiente) y a la carga del borrador | `NewQuotationPage.tsx` |
| Rechazos | `409 QUOTATION_REQUEST_CLOSED` como aviso; un `400` con `details` va a su campo | `utils/errorMessages.ts` |

## Carga del borrador

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Encabezado | Número, chip de estado, solicitud · encargado · fábrica; "Eliminar borrador" y "Salir" solo en Borrador | `pages/QuotationDraftPage.tsx` |
| Secciones | Ítems (con acumulado; en Borrador, "+ Agregar ítem" y, en cada fila, editar y eliminar), Datos generales, Condiciones comerciales (con "Cargar condiciones" / "Editar condiciones", deshabilitado con su nota si no hay ítems, y los descuentos por ítem), Solicitud con su documentación, y el Resumen con "Emitir cotización" | `components/DraftItems.tsx`, `QuotationGeneralData.tsx`, `CommercialConditions.tsx`, `RequestSection.tsx`, `QuotationSummary.tsx` |
| Editar datos generales | Ventana "Datos generales": la moneda no se edita. `PATCH` solo con lo que cambió; sin cambios se cierra sin llamar a la API ni avisar (decisión del desarrollador) | `components/EditGeneralDataModal.tsx` |
| Salir | Aviso "La cotización COT-x quedó en Borrador con todo lo registrado." y a la solicitud | `QuotationDraftPage.tsx` |
| Eliminar borrador | Confirmación con el aviso de si la solicitud vuelve a Pendiente o sigue En cotización; `DELETE` y a la solicitud | `components/DeleteDraftModal.tsx` |
| Emitir | Sin ítems o sin condición de pago: "No se puede emitir" (sin condición de pago, con "Ir a condiciones comerciales"). Si no, el resumen con la fecha de hoy y el vencimiento; `POST /quotations/{id}/issue`. Si la API rechaza con `422`, el mismo aviso | `components/IssueModal.tsx` |
| Emitida | Sin acciones: se ve en solo lectura, con su fecha y su vencimiento | `QuotationDraftPage.tsx` |

## Ítems (CU-14.1)

La carga sigue el prototipo 3.2: una sola pantalla con la barra de pasos, la tarjeta del paso y, al costado, el "Costo del ítem" y el "Plano del ítem". Un solo formulario para todos los pasos; cada paso se valida al avanzar.

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Pasos | "Tipo, pieza y cantidad", "Material", "Procesos propios", "Procesos tercerizados", "Pintura", "Repuestos" y "Resumen de costos". Todos se pueden abrir desde la barra; "Siguiente" valida el paso | `pages/ItemPage.tsx`, `components/ItemSteps.tsx`, `schemas/item.schema.ts` |
| Pieza | Búsqueda por número de plano y revisión en la fábrica de la solicitud (existente, revisión nueva, variante o pieza nueva) o la lista de piezas sin plano con el código propuesto. En la edición, la pieza y el tipo quedan bloqueados | `components/ItemPartField.tsx`, `usePartLookup.ts`, `OptionCard.tsx`; las búsquedas son de `features/parts` |
| Archivos | Los de la solicitud, para vincular al ítem (plano y modelos 3D); se ven en "Plano del ítem", cada uno con su miniatura: listo, toda la tarjeta abre "Ver en grande"; procesando, "Procesando…"; sin vista previa, "Descargar original" (la ventana y los visores son de `features/files`). El rechazo de un archivo de otra pieza se muestra ahí | `components/ItemTypeAndFiles.tsx`, `ItemDrawing.tsx`, `utils/documents.ts` |
| Componentes | Material, procesos propios (proponen el costo hora del catálogo en la moneda de la cotización), tercerizados, pintura y repuestos, cada uno con su proveedor del tipo que corresponde | `components/ItemMaterialStep.tsx`, `ItemOwnProcessesStep.tsx`, `ItemOutsourcedStep.tsx`, `ItemPaintingStep.tsx`, `ItemSparePartsStep.tsx`, `ItemRows.tsx`, `ItemSupplierField.tsx`, `useItemCatalogs.ts` |
| Nuevos sin salir | Material, proveedor y tipo de proceso nuevos en una ventana; lo cargado en el ítem se conserva | `QuickSupplierModal.tsx`, `QuickProcessTypeModal.tsx`; el material usa `MaterialFormModal` de `catalogs/materials` |
| Costos | Lote y por unidad con la fórmula del contrato (D-71) mientras se carga; el que vale es el que devuelve la API | `utils/itemCosts.ts`, `components/ItemCostCard.tsx`, `ItemCostsStep.tsx` |
| Confirmar | "Confirmar ítem" valida todos los pasos; en el alta pregunta antes si faltan tercerizaciones ("Sí, falta cargar" vuelve a Tercerizados). `POST` o `PATCH` y vuelve al borrador con su aviso | `ItemPage.tsx` |
| Cancelar | Sin cambios vuelve al borrador; con cambios, "Cancelar el ítem" / "Cancelar la edición" con "Seguir cargando" / "Descartar" | `ItemPage.tsx` |
| Eliminar | Desde la fila del borrador. La confirmación dice si la pieza se conserva o también se elimina, con `part.otherItemCount` (D-97) | `components/DeleteItemModal.tsx`, `DraftItems.tsx` |
| Rechazos | `ITEM_WITHOUT_COST` como aviso; los de `documentIds` en "Plano del ítem"; un `400` de un campo va a ese campo y a su paso | `ItemPage.tsx`, `utils/errorMessages.ts` |

## Condiciones comerciales (CU-14.3)

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Propuesta | Las condiciones registradas o, la primera vez, la condición de pago de la fábrica con su ayuda ("Sugerida según…" o "…ingresala manualmente."). La pantalla sigue el prototipo 3.2 (`docs/prototipo/Castro Torneria - Prototipo (un solo archivo) 3.2.html`), más nuevo que `fuente/` | `schemas/commercial-conditions.schema.ts`, `components/ConditionsForm.tsx` |
| Descuentos y seña | Descuento general, uno por ítem (todos son de primer nivel, cada uno en su recuadro) y seña, cada uno con "Quitar". En la tabla del borrador, el ítem con descuento propio lleva "Desc. − N %" | `ConditionsForm.tsx`, `components/ItemDiscountRow.tsx` |
| Validación | Condición de pago obligatoria (solo espacios es vacía); porcentaje y motivo van juntos; porcentajes de 0,01 a 99,99 con hasta dos decimales (con tres, el mensaje de rango); condición de pago y motivo hasta 200 caracteres (el campo no deja escribir más). Con errores: "Revisá los datos marcados: las condiciones no se registraron." | `commercial-conditions.schema.ts` |
| Vista previa | El "Resumen" del prototipo 3.2 mientras se escribe: cada ítem con "N u. × precio" y su descuento propio, subtotal sin descuentos, descuento general y por ítem por separado, total de descuentos, precio final y seña. Usa las fórmulas del contrato; lo que vale es lo que devuelve la API | `utils/pricing.ts`, `components/ConditionsPreview.tsx` |
| Confirmar | "Ver resumen y confirmar" abre "Confirmar condiciones"; recién ahí se llama al `PUT` (reemplazo completo) y se vuelve al borrador con "Condiciones comerciales registradas. Precio final: …" | `components/ConfirmConditionsModal.tsx`, `pages/CommercialConditionsPage.tsx` |
| Cancelar | Sin cambios vuelve al borrador; con cambios, "Salir sin guardar" ("Seguir acá" / "Salir sin guardar") | `CommercialConditionsPage.tsx` |
| Rechazos | Un `400` va a su campo (`itemDiscounts[i]` es el i-ésimo descuento enviado); `409` y `422` como aviso | `toFormField` en el schema, `utils/errorMessages.ts` |

## Orden de compra (CU-23)

La pantalla sigue el prototipo V4.0 (`oc`): las tarjetas "Orden de compra" e "Ítems a adjudicar" y el costado "Resumen".

| Qué | Cómo | Dónde |
| --- | --- | --- |
| Entrada | Solo una cotización en Cotizado: si no, vuelve a su detalle. Si su vencimiento ya pasó (aunque el control diario no la marcó), "La cotización está vencida" y "Entendido" vuelve al detalle | `pages/PurchaseOrderPage.tsx`, `components/ExpiredQuotationModal.tsx`, `utils/purchaseOrder.ts` |
| Orden | Formal (número y documento obligatorios) o informal (sin número, con la referencia `OCI-COT-x` y el documento opcional); fecha de hoy propuesta, entre la emisión y hoy | `components/PurchaseOrderFields.tsx` |
| Documento | Se sube apenas se elige, en los tres pasos del contrato (`uploadToSignedUrl` de `shared/api`); un formato o un tamaño no admitidos se avisan en el campo y lo demás queda cargado. "Quitar" lo saca | `PurchaseOrderFields.tsx`, `api/quotations.queries.ts` (`useUploadPurchaseOrderDocument`) |
| Ítems | Los de primer nivel, todos tildados, con el precio pactado precargado con el cotizado; un conjunto dice cuántos componentes lleva. Total y entrega pactada (fecha de la orden + plazo en días hábiles) por ítem; el ítem sin tildar se apaga | `components/PurchaseOrderItems.tsx` |
| Observaciones | Obligatorias si un precio pactado difiere del cotizado, con la nota de que el ajuste no cambia la cotización | `PurchaseOrderItems.tsx`, `schemas/purchase-order.schema.ts` |
| Validación | Los mensajes de `validarOC` y del contrato; con errores, "Revisá los datos marcados: la orden de compra no se registró." (o el de la selección, si no hay ítems tildados) | `purchase-order.schema.ts` |
| Confirmar | El resumen (orden, fecha, ítems, total, estado al que pasa y el aviso de que la orden es única); recién ahí `POST …/purchase-order`, el aviso con las OT creadas y al detalle | `components/ConfirmPurchaseOrderModal.tsx`, `PurchaseOrderPage.tsx` |
| Cancelar | Sin cambios va al detalle; con cambios, "Salir sin registrar" ("Seguir cargando" / "Salir") | `components/LeavePurchaseOrderModal.tsx` |
| Rechazos | `409 QUOTATION_EXPIRED`: el diálogo de vencida; `409 QUOTATION_NOT_QUOTED`: su mensaje; un `400` va a su campo (`items[i]` es el i-ésimo ítem enviado); otra falla: "No se pudo registrar la orden de compra. No se guardó ningún cambio: intentá de nuevo." con los datos cargados | `utils/errorMessages.ts` |

## Tests

| Archivo | Tests | Plan |
| --- | --- | --- |
| `e2e/quotations/quotations/quotations.e2e.spec.ts` | 29, `@sprint3` | `.claude/plans/HU-14/tests-front.md` |
| `e2e/quotations/commercial-conditions/commercial-conditions.e2e.spec.ts` | 24, `@sprint3` | `.claude/plans/HU-14.3/tests-front.md` |
| `e2e/quotations/items/items.e2e.spec.ts` | 41, `@sprint3` | `.claude/plans/HU-14.1/tests-front.md` |
| `e2e/quotations/purchase-order/purchase-order.e2e.spec.ts` | 36, `@sprint4` | `.claude/plans/HU-23/tests-front.md` |

Cada plan dice qué escenario cubre cada test y cuáles no tienen test (son de la API o de otra historia).

## Qué hace cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `types/quotation.ts` | `Quotation`, sus ítems (con componentes, adjudicación y OT), condiciones, totales y orden de compra, `QuotationCreate`, `QuotationUpdate`, `CommercialConditionsInput`, `ItemCreate`, `ItemUpdate` y los cuerpos de la orden de compra |
| `api/quotations.api.ts` | Crear, consultar, modificar, eliminar, emitir, registrar las condiciones comerciales, agregar, modificar y eliminar ítems, y subir el documento y registrar la orden de compra |
| `api/quotations.keys.ts`, `api/quotations.queries.ts` | Claves y hooks de TanStack Query; cada cambio refresca la solicitud, porque su estado depende de sus cotizaciones |
| `api/quotations.db.ts`, `api/quotations.mocks.ts` | Mocks (ver `docs/arquitectura/frontend-mocks.md`) |
| `schemas/general-data.schema.ts` | Validación y paso del formulario al cuerpo de la API |
| `utils/format.ts` | Monedas, estados, importes, porcentajes, fechas y la referencia de la pieza como las muestra el prototipo |
| `utils/pricing.ts` | La vista previa de los precios con las condiciones comerciales |
| `schemas/commercial-conditions.schema.ts` | Validación de las condiciones, formulario inicial, cuerpo del `PUT` y campo de cada error |
| `utils/errorMessages.ts` | Mensajes de los errores de la API, por `code` |
| `components/GeneralDataFields.tsx` | Los cuatro campos de los datos generales, al crear y al editar (el plazo con "días hábiles" adentro) |
| `components/RequestSummary.tsx`, `RequestSection.tsx`, `RequestDocuments.tsx` | La solicitud: el costado oscuro de "Cotizar", la sección del borrador y la lista de archivos que comparten. Un archivo listo abre "Ver en grande"; uno que se procesa muestra "Procesando…"; uno sin vista previa, solo "Descargar original" (`features/files`) |
| `schemas/item.schema.ts` | El formulario del ítem: valores iniciales, esquema de cada paso, cuerpo del `POST` y del `PATCH` y campo de cada error |
| `utils/itemCosts.ts`, `utils/itemText.ts` | El costo del ítem mientras se carga y los textos de la carga como los arma el prototipo |
| `utils/documents.ts` | Cómo se muestra un archivo de la solicitud (el grupo; el ícono y el tamaño son `fileTypeIcon` y `formatFileSize` de `features/files`); lo usan la solicitud y la carga del ítem |
| `pages/ItemPage.tsx` | La carga del ítem: pasos, validación, confirmar, cancelar y errores |
| `components/Item*.tsx`, `OptionCard.tsx`, `Quick*Modal.tsx`, `DeleteItemModal.tsx` | Las piezas de la carga y la baja de un ítem (ver la tabla de Ítems) |
| `components/usePartLookup.ts`, `useItemCatalogs.ts` | Qué encontró la búsqueda de la pieza; los proveedores y tipos de proceso, pedidos de antemano |
| `schemas/purchase-order.schema.ts` | El formulario de la orden de compra: valores iniciales, validación, cuerpo del `POST` |
| `utils/purchaseOrder.ts` | Días hábiles, entrega pactada, referencia `OCI-`, vencimiento, conteo de componentes y el aviso de registro |
| `pages/PurchaseOrderPage.tsx`, `components/PurchaseOrder*.tsx`, `ConfirmPurchaseOrderModal.tsx`, `ExpiredQuotationModal.tsx`, `LeavePurchaseOrderModal.tsx` | La orden de compra (ver la tabla de Orden de compra) |
