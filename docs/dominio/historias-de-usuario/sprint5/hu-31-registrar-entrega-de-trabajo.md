# HU-31 — Registrar Entrega de Trabajo (CU-31)

**Jira:** DTC-23 · **Sprint:** 5

## Historia de usuario

- Como Encargado de Recepción,
- Quiero registrar las entregas de los trabajos terminados con su remito,
- Para saber qué se entregó, qué falta y qué puede facturarse.

## Escenarios

### Escenario 1: Entrega total

- Dado una OT Finalizado el 21/12/2026 con 4 unidades,
- Cuando el ERP registra el remito 0001-00000123, con fecha 22/12/2026 y 4 unidades,
- Entonces el sistema registra la entrega con su usuario,
  - Y la OT pasa a **Entregado**.

### Escenario 2: Entrega parcial

- Dado una OT Finalizado con 10 unidades,
- Cuando el ERP registra una entrega de 2,
- Entonces la OT permanece en Finalizado, con 2 entregadas y **8 pendientes**.

### Escenario 3: Completar la cantidad

- Dado la misma OT con 8 unidades pendientes,
- Cuando el ERP registra otra entrega de 8 con otro remito,
- Entonces la OT pasa a **Entregado**,
  - Y conserva ambas entregas.

### Escenario 4: Cantidad propuesta

- Dado una OT con 8 unidades pendientes,
- Cuando el ERP elige registrar una entrega,
- Entonces el sistema muestra las cantidades pedida, entregada y pendiente, y propone 8.

### Escenario 5: Varias órdenes en un remito

- Dado dos OT Finalizado de la misma fábrica, con 4 y 10 unidades pendientes,
- Cuando el ERP registra un remito con 4 de la primera y 5 de la segunda,
- Entonces la primera pasa a Entregado y la segunda permanece en Finalizado con 5 pendientes,
  - Y ambas quedan vinculadas al mismo remito.

### Escenario 6: Órdenes de otra fábrica

- Dado otras OT Finalizado de una fábrica distinta,
- Cuando el ERP arma el remito,
- Entonces el sistema no las ofrece.

### Escenario 7: Cantidad inválida

- Dado una OT con 8 unidades pendientes,
- Cuando el ERP ingresa 0, un número negativo, un decimal o 9,
- Entonces el sistema señala el error y no registra la entrega.

### Escenario 8: Remito repetido

- Dado que el remito 0001-00000123 ya está registrado,
- Cuando el ERP lo ingresa en otra entrega,
- Entonces el sistema informa que ya existe y no registra la entrega.

### Escenario 9: Datos obligatorios

- Dado que falta el número de remito, la fecha o la cantidad, o no se eligió ninguna OT,
- Cuando el ERP continúa,
- Entonces el sistema indica los datos faltantes y no registra la entrega.

### Escenario 10: Formato del remito

- Dado un número de remito que no tiene 4 números, un guion y 8 números,
- Cuando el ERP continúa,
- Entonces el sistema indica el formato esperado, 0001-00000123, y no registra la entrega.

### Escenario 11: Fecha inválida

- Dado una OT finalizada el 21/12/2026,
- Cuando el ERP ingresa una fecha anterior al 21/12/2026 o posterior a la del día,
- Entonces el sistema informa que la fecha es inválida.

### Escenario 12: Resumen y confirmación

- Dado que el ERP completó los datos,
- Cuando el sistema muestra el resumen,
- Entonces registra la entrega sólo si el ERP confirma,
  - Y si no confirma, las OT no cambian.

### Escenario 13: Disponibilidad según el estado

- Dado una OT en un estado anterior a Finalizado, Entregado, Facturado o Cancelado,
- Cuando el ERP abre su detalle,
- Entonces el sistema no ofrece registrar una entrega.

### Escenario 14: Falla al registrar

- Dado un remito con dos OT,
- Cuando ocurre un error al registrar una de ellas,
- Entonces el sistema no registra ninguna, conserva los datos ingresados y permite reintentar.

### Escenario 15: Acceso restringido

- Dado un usuario sin rol Encargado de Recepción,
- Cuando intenta registrar una entrega,
- Entonces el sistema no se lo permite.
