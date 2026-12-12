# HU-14 — Registrar Cotización (CU-14)

**Jira:** DTC-1 · **Sprint:** 3

## Historia de usuario

- Como Encargado de Cotización,
- Quiero crear una cotización para una solicitud, cargarle ítems y emitirla,
- Para enviar al cliente una oferta formal con número y validez.

## Escenarios

### Escenario 1: Creación de la cotización

- Dado que la solicitud COT-123 está en estado Pendiente,
- Cuando el EC ingresa los datos generales (moneda, valor del dólar, plazo de validez en días hábiles y, opcionalmente, observaciones) y los confirma,
- Entonces se crea la cotización COT-123-1 en estado **Borrador**, con el EC como responsable,
  - Y la solicitud pasa a **En cotización**.

### Escenario 2: Datos de la solicitud visibles al cotizar

- Dado que el EC selecciona cotizar la solicitud COT-123,
- Cuando el sistema muestra el formulario de datos generales,
- Entonces muestra junto a él los datos de la solicitud: número, fábrica y encargado cliente, fecha de solicitud, número de pedido del cliente, descripción del trabajo y la lista de la documentación adjunta.

### Escenario 3: Solicitud sin número de pedido ni documentación

- Dado que la solicitud COT-123 se registró sin número de pedido y sin archivos,
- Cuando el EC selecciona cotizarla,
- Entonces el sistema indica que la solicitud no tiene número de pedido ni documentación,
  - Y permite cargar los datos generales normalmente.

### Escenario 4: Valores propuestos

- Dado que el EC inicia la carga de los datos generales,
- Cuando el sistema muestra el formulario,
- Entonces propone el valor del dólar obtenido de la API externa y el plazo de validez parametrizado,
  - Y el EC puede modificar ambos.

### Escenario 5: Valor del dólar no disponible

- Dado que el sistema no pudo obtener el valor del dólar de la API externa,
- Cuando muestra los datos generales,
- Entonces deja vacío el campo del valor del dólar para que el EC lo ingrese.

### Escenario 6: Responsable distinto del encargado asignado

- Dado que la solicitud COT-123 está asignada al EC "A",
- Cuando el EC "B" crea una cotización para esa solicitud,
- Entonces la cotización queda con el EC "B" como responsable,
  - Y la solicitud sigue asignada al EC "A".

### Escenario 7: Segunda cotización de la misma solicitud

- Dado que la solicitud ya tiene la cotización COT-123-1,
- Cuando el EC crea otra cotización,
- Entonces se numera COT-123-2,
  - Y la solicitud permanece En cotización.

### Escenario 8: El número de una cotización eliminada no se reutiliza

- Dado que la solicitud tuvo las cotizaciones COT-123-1 y COT-123-2, y el borrador COT-123-2 fue eliminado,
- Cuando el EC crea una nueva cotización,
- Entonces se numera COT-123-3.

### Escenario 9: Creación simultánea

- Dado que dos EC confirman al mismo tiempo los datos generales de cotizaciones de la misma solicitud,
- Cuando el sistema las crea,
- Entonces cada una recibe un número distinto.

### Escenario 10: Solicitud cerrada

- Dado que la solicitud está Concretada o Desestimada,
- Cuando el EC intenta crear una cotización para ella,
- Entonces el sistema no lo permite.

### Escenario 11: Datos generales incompletos o inválidos

- Dado que falta la moneda, el valor del dólar o el plazo de validez, que el valor del dólar es menor o igual a 0, o que el plazo de validez no es un número entero mayor a 0,
- Cuando el EC confirma,
- Entonces el sistema marca los campos con error,
  - Y no crea la cotización,
  - Y la solicitud no cambia de estado.

### Escenario 12: Cancelar antes de confirmar los datos generales

- Dado que el EC comenzó a cargar los datos generales,
- Cuando cancela antes de confirmar,
- Entonces no se crea ninguna cotización,
  - Y la solicitud no cambia de estado.

### Escenario 13: Retomar un borrador

- Dado una cotización en Borrador con ítems cargados,
- Cuando el EC la retoma,
- Entonces el sistema muestra todo lo registrado y permite seguir cargando ítems.

### Escenario 14: Modificar los datos generales de un borrador

- Dado una cotización en Borrador,
- Cuando el EC modifica sus datos generales,
- Entonces la moneda no es editable,
  - Y se actualizan los datos sin crear otra cotización,
  - Y el cambio no se registra en el historial.

### Escenario 15: Salir de la carga

- Dado que el EC está cargando una cotización en Borrador,
- Cuando abandona la carga,
- Entonces la cotización queda en Borrador con todo lo registrado hasta ese momento.

### Escenario 16: Eliminar el único borrador

- Dado que el borrador COT-123-1 es la única cotización de la solicitud,
- Cuando el EC lo elimina y confirma,
- Entonces la cotización deja de existir,
  - Y la solicitud vuelve a estado Pendiente.

### Escenario 17: Eliminar un borrador que no es el único

- Dado que la solicitud tiene el borrador COT-123-1 y la cotización COT-123-2 en estado Cotizado,
- Cuando el EC elimina el borrador y confirma,
- Entonces COT-123-1 deja de existir,
  - Y la solicitud permanece En cotización.

### Escenario 18: No confirmar la eliminación

- Dado que el EC eligió eliminar un borrador,
- Cuando no confirma la eliminación,
- Entonces el borrador se conserva y el EC continúa donde estaba.

### Escenario 19: Emitir la cotización

- Dado una cotización en Borrador con al menos un ítem y condición de pago registrada, cargada con un valor del dólar de 1.050 y un plazo de validez de 7 días hábiles,
- Cuando el EC confirma la emisión el viernes 20/11/2026,
- Entonces el sistema registra el 20/11/2026 como fecha de cotización,
  - Y conserva el valor del dólar cargado en el borrador (1.050),
  - Y calcula el precio final,
  - Y fija la fecha de vencimiento en el martes 01/12/2026 (7 días hábiles, sin contar sábados ni domingos),
  - Y la cotización pasa a estado **Cotizado**.

### Escenario 20: Los feriados no se consideran

- Dado una cotización con un plazo de validez cuyo período incluye un feriado entre lunes y viernes,
- Cuando el EC la emite,
- Entonces el feriado se cuenta como día hábil al calcular el vencimiento.

### Escenario 21: Emitir sin ítems

- Dada una cotización en Borrador sin ítems,
- Cuando el EC intenta emitirla,
- Entonces el sistema no lo permite.

### Escenario 22: Emitir sin condición de pago

- Dada una cotización en Borrador con ítems y sin condición de pago,
- Cuando el EC intenta emitirla,
- Entonces el sistema no lo permite e indica que debe registrar la condición de pago.

### Escenario 23: No confirmar la emisión

- Dado que el sistema muestra el resumen de la cotización y solicita confirmar la emisión,
- Cuando el EC no confirma,
- Entonces puede volver a la lista de ítems o a las condiciones comerciales,
  - Y la cotización permanece en Borrador.

### Escenario 24: Una cotización emitida no se elimina

- Dada una cotización en estado Cotizado,
- Cuando el EC intenta eliminarla,
- Entonces el sistema no lo permite (sólo se eliminan borradores).

**Fuera de alcance:** carga del ítem (DTC-228), condiciones comerciales (DTC-229), conjuntos y reparaciones (DTC-230), informe (DTC-8).

**Estimación:** los 30 puntos actuales corresponden al CU completo; conviene reestimar en el Planning ahora que está partido.
