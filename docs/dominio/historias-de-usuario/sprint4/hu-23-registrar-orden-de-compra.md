# HU-23 — Registrar Orden de Compra (CU-23)

**Jira:** DTC-10 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Recepción,
- Quiero registrar la orden de compra con la que el cliente aprueba una cotización, total o parcialmente,
- Para que cada trabajo aprobado pase a producción con su precio y su fecha de entrega.

## Escenarios

### Escenario 1: Adjudicación total

- Dado que COT-123-1 está Cotizado y vigente, con el ítem 1 (cantidad 1, 87.300,00, plazo 10 días hábiles) y el ítem 2 (cantidad 4, 12.125,00 por unidad, plazo 5 días hábiles),
- Cuando el ERP registra una orden de compra formal con número y documento, de fecha lunes 14/12/2026, selecciona ambos ítems, no ajusta precios y confirma,
- Entonces el sistema registra la orden de compra con un total de **135.800,00**,
  - Y la cotización pasa a **Adjudicado**,
  - Y crea una OT por ítem con fecha de entrega pactada del 28/12/2026 (ítem 1) y del 21/12/2026 (ítem 2),
  - Y muestra el detalle de la cotización con los números de las OT.

### Escenario 2: Opción disponible sólo en cotizaciones vigentes

- Dado una cotización en Borrador, Vencido, Adjudicado o Adjudicado parcial,
- Cuando el ERP abre su detalle,
- Entonces el sistema no ofrece registrar la orden de compra.

### Escenario 3: Estado inicial de la OT

- Dado que el ítem 1 tiene material cotizado y el ítem 2 no,
- Cuando se registra la orden de compra,
- Entonces la OT del ítem 1 nace en Pendiente de Compra de Material,
  - Y la del ítem 2 en Pendiente de Construcción.

### Escenario 4: Material en los componentes

- Dado un conjunto sin material propio cuyo componente sí tiene material cotizado,
- Cuando se adjudica,
- Entonces su OT nace en Pendiente de Compra de Material.

### Escenario 5: Adjudicación parcial

- Dado una cotización con tres ítems,
- Cuando el ERP quita el ítem 2 de la selección y confirma,
- Entonces la cotización pasa a **Adjudicado parcial**,
  - Y se crean dos OT, una por cada ítem 1 y 3,
  - Y el ítem 2 no puede adjudicarse después.

### Escenario 6: Sólo ítems de primer nivel

- Dado una cotización con un conjunto y sus componentes,
- Cuando el sistema solicita la selección,
- Entonces muestra únicamente los ítems de primer nivel,
  - Y se crea una OT por conjunto, no por componente.

### Escenario 7: Ningún ítem seleccionado

- Dado que el ERP quitó todos los ítems de la selección,
- Cuando intenta continuar,
- Entonces el sistema indica que debe adjudicarse al menos un ítem.

### Escenario 8: Precio pactado precargado

- Dado el ítem 2 con precio unitario cotizado de 12.125,00,
- Cuando el sistema solicita confirmar los precios,
- Entonces precarga el precio pactado con ese valor, descuentos incluidos.

### Escenario 9: Ajuste del precio pactado

- Dado que el cliente negoció un precio no registrado,
- Cuando el ERP cambia el precio unitario del ítem 2 a 12.000,00 e ingresa las observaciones que lo justifican,
- Entonces el total del ítem pasa a 48.000,00 y el de la orden de compra a **135.300,00**,
  - Y el ajuste no se registra en el historial de la cotización.

### Escenario 10: Ajuste sin justificación

- Dado que el ERP ajustó un precio,
- Cuando intenta confirmar sin observaciones,
- Entonces el sistema indica que las observaciones son obligatorias y no registra la orden.

### Escenario 11: Precio pactado inválido

- Dado que el ERP ingresa un precio menor o igual a 0 o con más de dos decimales,
- Cuando continúa,
- Entonces el sistema indica el error y no lo acepta.

### Escenario 12: El precio pactado no se modifica después

- Dado una cotización adjudicada,
- Cuando se intenta cambiar el precio pactado de un ítem,
- Entonces el sistema no lo permite,
  - Y el ítem conserva el precio con el que nació su OT.

### Escenario 13: Orden de compra informal

- Dado un mensaje de WhatsApp que aprueba la cotización COT-123-1,
- Cuando el ERP elige tipo informal sin número ni documento,
- Entonces el sistema asigna la referencia interna **OCI-COT-123-1**,
  - Y registra la orden.

### Escenario 14: Orden formal sin datos obligatorios

- Dado una orden de compra formal sin número, sin fecha o sin documento,
- Cuando el ERP continúa,
- Entonces el sistema indica los datos faltantes y no la registra.

### Escenario 15: Fecha inválida

- Dado que la cotización se emitió el 20/11/2026,
- Cuando el ERP ingresa una fecha anterior al 20/11/2026 o posterior a la del día,
- Entonces el sistema informa que la fecha es inválida y solicita corregirla.

### Escenario 16: Documento inválido

- Dado un documento que no es PDF, XLSX, JPG ni PNG, o que supera los 50 MB,
- Cuando el ERP lo adjunta,
- Entonces el sistema lo rechaza indicando la causa,
  - Y conserva los demás datos ingresados.

### Escenario 17: Cotización vencida por fecha

- Dado que la fecha de vencimiento ya pasó pero el control diario todavía no marcó la cotización como Vencido,
- Cuando el ERP intenta registrar la orden de compra,
- Entonces el sistema informa que la cotización está vencida y no puede adjudicarse,
  - Y que el EC puede recotizarla.

### Escenario 18: Cierre de la solicitud

- Dado que COT-123-1 es la única cotización de la solicitud COT-123,
- Cuando se registra la orden de compra,
- Entonces la solicitud pasa a **Concretada**.

### Escenario 19: Otra cotización vigente

- Dado que la solicitud COT-123 tiene otra cotización COT-123-2 en estado Cotizado vigente,
- Cuando se registra la orden de compra de COT-123-1,
- Entonces la solicitud permanece En cotización.

### Escenario 20: Resumen y confirmación

- Dado que el ERP completó los datos,
- Cuando el sistema muestra el resumen,
- Entonces advierte que la orden de compra es única, que los ítems no seleccionados no podrán adjudicarse y que los precios no podrán modificarse,
  - Y registra la orden sólo si el ERP confirma.

### Escenario 21: No confirmar o cancelar

- Dado que el ERP no confirma o cancela,
- Cuando sale de la pantalla,
- Entonces no se registra la orden de compra,
  - Y la cotización permanece en Cotizado.

### Escenario 22: Falla al registrar

- Dado que ocurre un error mientras se registra la orden, las OT o el cambio de estado,
- Cuando el sistema procesa la confirmación,
- Entonces deshace todos los cambios,
  - Y conserva los datos ingresados para reintentar,
  - Y la cotización permanece en Cotizado.

### Escenario 23: Acceso restringido

- Dado un usuario sin rol Encargado de Recepción,
- Cuando intenta registrar una orden de compra,
- Entonces el sistema no se lo permite.
