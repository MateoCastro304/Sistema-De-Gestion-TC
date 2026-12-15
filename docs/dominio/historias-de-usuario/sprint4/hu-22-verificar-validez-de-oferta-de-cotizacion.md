# HU-22 — Verificar Validez de Oferta de Cotización (CU-22)

**Jira:** DTC-20 · **Sprint:** 4

## Historia de usuario

- Como Encargado de Cotización,
- Quiero que el sistema marque como vencidas las cotizaciones cuyo plazo de validez terminó,
- Para no adjudicar ofertas con precios vencidos y poder cerrar las solicitudes.

## Escenarios

### Escenario 1: Vence al día siguiente

- Dado una cotización Cotizado con fecha de vencimiento el martes 01/12/2026,
- Cuando el control diario se ejecuta el miércoles 02/12/2026,
- Entonces la cotización pasa a **Vencido**.

### Escenario 2: No vence en la fecha de vencimiento

- Dado la misma cotización,
- Cuando el control se ejecuta el martes 01/12/2026,
- Entonces permanece en Cotizado.

### Escenario 3: Sólo cotizaciones Cotizado

- Dado cotizaciones en Borrador, Adjudicado, Adjudicado parcial y Vencido,
- Cuando se ejecuta el control,
- Entonces ninguna cambia de estado.

### Escenario 4: Varias cotizaciones

- Dado tres cotizaciones Cotizado con el vencimiento superado y una vigente,
- Cuando se ejecuta el control,
- Entonces las tres pasan a Vencido y la vigente no.

### Escenario 5: Registro del cambio

- Dado que el control marca una cotización como Vencido,
- Cuando registra el cambio,
- Entonces queda constancia del estado anterior y el nuevo, con fecha y hora y el sistema como responsable.

### Escenario 6: Cierre de la solicitud (con adjudicación)

- Dado que COT-123-1 está Adjudicado parcial y COT-123-2 vence,
- Cuando el control marca COT-123-2 como Vencido,
- Entonces la solicitud COT-123 evalúa su cierre y pasa a **Concretada**.

### Escenario 7: Todas vencidas sin adjudicación

- Dado que todas las cotizaciones de la solicitud están Vencido y ninguna fue adjudicada,
- Cuando el control marca la última,
- Entonces la solicitud permanece En cotización,
  - Y el EC decide si cotiza de nuevo o la desestima.

### Escenario 8: Quedan cotizaciones abiertas

- Dado que la solicitud tiene otra cotización Cotizado vigente o en Borrador,
- Cuando el control marca una cotización como Vencido,
- Entonces la solicitud permanece En cotización.

### Escenario 9: Ejecución repetida

- Dado que el control ya se ejecutó en el día,
- Cuando se ejecuta otra vez,
- Entonces no cambia ni duplica ningún registro.

### Escenario 10: Control omitido

- Dado que el control no se ejecutó el 02/12/2026,
- Cuando se ejecuta el 03/12/2026,
- Entonces marca también las cotizaciones que vencieron el día anterior.

### Escenario 11: Falla en una cotización

- Dado que el control falla al procesar una cotización,
- Cuando continúa con las demás,
- Entonces las restantes se procesan correctamente,
  - Y la cotización con falla permanece en Cotizado hasta la siguiente ejecución.
