# HU-25 — Registrar Compra de Material (CU-25)

**Jira:** DTC-12 · **Sprint:** 5

## Historia de usuario

- Como Jefe de Taller,
- Quiero registrar la compra real de los materiales de una orden de trabajo,
- Para saber qué se compró y a qué precio, y avanzar la orden cuando está todo pedido.

## Escenarios

### Escenario 1: Compra igual a lo cotizado

- Dado una OT en Pendiente de Compra de Material, con orden de compra del 14/12/2026 y un único material cotizado: 43,16 kg de barra redonda de Acero SAE 1045, diámetro 50 mm, por 172.640,00,
- Cuando el Jefe de Taller confirma los datos cotizados, ingresa un precio total de 172.640,00 y la fecha 15/12/2026,
- Entonces el sistema registra la compra vinculada a ese material, con usuario y fecha de registro,
  - Y la OT pasa a **Material Pedido**.

### Escenario 2: Datos precargados

- Dado un material cotizado pendiente de compra,
- Cuando el Jefe de Taller lo selecciona,
- Entonces el sistema precarga proveedor, material, calidad, presentación con sus medidas, unidad de medida y cantidad cotizados,
  - Y solicita el precio total real, la moneda y la fecha de compra, proponiendo la del día.

### Escenario 3: Materiales de los componentes

- Dado un conjunto cuyos componentes Eje y Carcasa tienen material cotizado,
- Cuando el Jefe de Taller abre el registro de compras de su OT,
- Entonces el sistema muestra ambos materiales con la pieza a la que corresponden, y cuáles ya fueron comprados.

### Escenario 4: Quedan materiales sin comprar

- Dado una OT con dos materiales cotizados,
- Cuando el Jefe de Taller registra la compra de uno,
- Entonces la OT permanece en Pendiente de Compra de Material,
  - Y el sistema muestra el material pendiente y ofrece registrar otra compra.

### Escenario 5: Última compra pendiente

- Dado una OT a la que le falta comprar un solo material cotizado,
- Cuando el Jefe de Taller registra esa compra,
- Entonces la OT pasa a **Material Pedido**.

### Escenario 6: Cambio respecto de lo cotizado

- Dado un material cotizado con el proveedor A y 43,16 kg,
- Cuando el Jefe de Taller registra la compra al proveedor B por 50,00 kg,
- Entonces el historial de la OT guarda el valor cotizado y el real de cada dato cambiado, con usuario, fecha y hora,
  - Y ni la cotización ni el precio pactado con el cliente cambian.

### Escenario 7: Compra en otra moneda

- Dado una cotización en pesos,
- Cuando el Jefe de Taller registra una compra de USD 160,00 con un dólar de 1.100,00,
- Entonces el sistema registra un importe de **176.000,00** en la moneda de la cotización,
  - Y conserva el importe original, su moneda y el valor del dólar utilizado.

### Escenario 8: Valor del dólar

- Dado una compra en una moneda distinta de la cotización,
- Cuando el sistema solicita el valor del dólar,
- Entonces propone el obtenido del servicio externo y permite modificarlo,
  - Y si el servicio no responde deja el campo vacío para ingresarlo a mano.

### Escenario 9: Proveedor o material nuevo

- Dado que el proveedor o el material comprado no está en el catálogo,
- Cuando el Jefe de Taller lo registra durante la compra (CU-33 o CU-37),
- Entonces el sistema vuelve a la compra con el registro nuevo seleccionado y los demás datos conservados.

### Escenario 10: Cantidad cargada a mano

- Dado que la calculadora de material (CU-69, DTC-293) todavía no está disponible,
- Cuando el Jefe de Taller registra una compra,
- Entonces ingresa a mano la presentación con sus medidas, como texto, y la cantidad,
  - Y el sistema no solicita el largo total.

### Escenario 11: Datos inválidos

- Dado una presentación vacía, una cantidad o un precio menor o igual a 0 o con más de dos decimales, o una fecha anterior al 14/12/2026 o posterior a la del día,
- Cuando el Jefe de Taller confirma,
- Entonces el sistema señala los campos con error y no registra la compra.

### Escenario 12: Compra adicional

- Dado una OT En Construcción a la que le faltó material,
- Cuando el Jefe de Taller registra una compra no cotizada e indica la pieza a la que corresponde,
- Entonces el sistema la registra como adicional, sin vínculo con un material cotizado, y la anota en el historial,
  - Y la OT conserva su estado.

### Escenario 13: Corregir una compra

- Dado una compra registrada con 50,00 kg en una OT en Material Pedido,
- Cuando el Jefe de Taller la corrige a 48,00 kg,
- Entonces el historial guarda ambos valores, con usuario, fecha y hora,
  - Y la OT permanece en Material Pedido.

### Escenario 14: Disponibilidad según el estado

- Dado una OT en Finalizado, Entregado, Facturado o Cancelado,
- Cuando el Jefe de Taller abre su detalle,
- Entonces el sistema no ofrece registrar ni corregir compras,
  - Y las compras de materiales cotizados sólo se ofrecen en Pendiente de Compra de Material.

### Escenario 15: Información visible

- Dado un usuario con rol Jefe de Taller,
- Cuando registra una compra,
- Entonces ve el precio cotizado del material,
  - Y no ve costo hora, costo de mano de obra, precio pactado ni descuentos.

### Escenario 16: Cancelar

- Dado que el Jefe de Taller está cargando una compra,
- Cuando cancela,
- Entonces el sistema no la registra y la OT no cambia.

### Escenario 17: Falla al registrar

- Dado que ocurre un error al registrar la compra o cambiar el estado,
- Cuando el sistema procesa la confirmación,
- Entonces deshace todos los cambios,
  - Y conserva los datos ingresados para reintentar.

### Escenario 18: Acceso restringido

- Dado un usuario sin rol Jefe de Taller,
- Cuando intenta registrar una compra,
- Entonces el sistema no se lo permite.
