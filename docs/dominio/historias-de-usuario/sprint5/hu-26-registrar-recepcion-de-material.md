# HU-26 — Registrar Recepción de Material (CU-26)

**Jira:** DTC-13 · **Sprint:** 5

## Historia de usuario

- Como Jefe de Taller,
- Quiero registrar que llegó el material de una orden de trabajo,
- Para saber qué trabajos ya están en condiciones de empezar.

## Escenarios

### Escenario 1: Recepción completa

- Dado una OT en Material Pedido con dos compras de material,
- Cuando el Jefe de Taller confirma que llegó todo e indica la fecha de recepción,
- Entonces la OT pasa a **Pendiente de Construcción**,
  - Y queda registrada la fecha de recepción,
  - Y el cambio queda en el historial de estados con usuario, fecha y hora.

### Escenario 2: Fecha propuesta

- Dado que hoy es 18/12/2026,
- Cuando el sistema solicita confirmar la recepción,
- Entonces propone la fecha 18/12/2026 y permite cambiarla.

### Escenario 3: Recepción cargada después

- Dado un material comprado el 15/12/2026, que llegó el 17/12/2026 y se registra el 18/12/2026,
- Cuando el Jefe de Taller ingresa la fecha 17/12/2026 y confirma,
- Entonces el sistema registra el 17/12/2026 como fecha de recepción,
  - Y anota en el historial que se registró el 18/12/2026 con fecha anterior.

### Escenario 4: Fecha de recepción inválida

- Dado una OT cuya última compra es del 15/12/2026,
- Cuando el Jefe de Taller deja la fecha vacía, o ingresa una anterior al 15/12/2026 o posterior a la del día,
- Entonces el sistema señala el error y no registra la recepción.

### Escenario 5: Compras de la orden

- Dado una OT en Material Pedido,
- Cuando el Jefe de Taller elige registrar la recepción,
- Entonces el sistema muestra cada compra con material, presentación y medidas, cantidad, proveedor y fecha de compra.

### Escenario 6: Falta material

- Dado que llegó una sola de las dos compras,
- Cuando el Jefe de Taller no confirma la recepción,
- Entonces la OT permanece en Material Pedido.

### Escenario 7: Material distinto del comprado

- Dado que se compraron 50,00 kg y llegaron 48,00 kg,
- Cuando el Jefe de Taller elige corregir la compra desde la recepción,
- Entonces el sistema abre la compra (CU-25) y, al terminar, vuelve a la recepción con el dato corregido,
  - Y la OT permanece en Material Pedido hasta que confirme la recepción.

### Escenario 8: Compra adicional desde la recepción

- Dado que hace falta un material que no se había comprado,
- Cuando el Jefe de Taller registra una compra adicional desde la recepción,
- Entonces el sistema vuelve a la recepción y la incluye en la lista.

### Escenario 9: Disponibilidad según el estado

- Dado una OT en cualquier estado distinto de Material Pedido,
- Cuando el Jefe de Taller abre su detalle,
- Entonces el sistema no ofrece registrar la recepción.

### Escenario 10: Recepción ya registrada

- Dado que otro usuario registró la recepción mientras la pantalla estaba abierta,
- Cuando el Jefe de Taller confirma,
- Entonces el sistema informa que la OT ya cambió de estado y no duplica el registro.

### Escenario 11: Falla al registrar

- Dado que ocurre un error al cambiar el estado,
- Cuando el sistema procesa la confirmación,
- Entonces la OT permanece en Material Pedido y el sistema permite reintentar.

### Escenario 12: Acceso restringido

- Dado un usuario sin rol Jefe de Taller,
- Cuando intenta registrar la recepción,
- Entonces el sistema no se lo permite.
