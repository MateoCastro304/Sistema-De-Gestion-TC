# HU-13 — Registrar Solicitud de Cotización (CU-13)

**Jira:** DTC-2 · **Sprint:** 3

## Historia de usuario

- Como Encargado de Recepción,
- Quiero registrar en el sistema la solicitud de cotización que envió un cliente, con su documentación técnica adjunta, y derivarla a un Encargado de Cotización,
- Para que ningún pedido entre a producción sin registro administrativo y para que quien cotiza disponga de los planos y datos del pedido sin tener que buscarlos en correos o mensajes.

## Escenarios

### Escenario 1: Registro exitoso

- Dado que el Encargado de Recepción inició sesión y el encargado cliente está registrado y activo,
- Cuando selecciona "Registrar Solicitud de Cotización",
  - Y selecciona el encargado cliente solicitante, con lo cual el sistema recupera su fábrica,
  - Y acepta la fecha de solicitud propuesta, ingresa el número de pedido y la descripción del trabajo,
  - Y selecciona el Encargado de Cotización al que se asigna,
  - Y adjunta el PDF de la solicitud y los planos de las piezas,
  - Y selecciona "Confirmar",
- Entonces el sistema valida los datos obligatorios y el formato de los archivos,
  - Y registra la solicitud con un número correlativo (por ejemplo, COT-123), en estado **Pendiente** y asignada al Encargado de Cotización seleccionado,
  - Y la solicitud ingresa a la cola de trabajo de ese encargado,
  - Y no se crea ninguna cotización (la primera se crea en el CU-14),
  - Y muestra "Solicitud registrada correctamente" junto con el número generado.

### Escenario 2: Sólo se ofrecen Encargados de Cotización activos

- Dado que existen usuarios activos con rol Encargado de Cotización y otro con ese rol dado de baja,
- Cuando el Encargado de Recepción despliega la lista de encargados para asignar la solicitud,
- Entonces el sistema muestra sólo los usuarios activos con ese rol.

### Escenario 3: Sin Encargados de Cotización activos

- Dado que no existe ningún usuario activo con rol Encargado de Cotización,
- Cuando el Encargado de Recepción llega a la asignación,
- Entonces el sistema informa que no es posible asignar la solicitud,
  - Y el registro se cancela sin registrar la solicitud.

### Escenario 4: Encargados cliente inactivos

- Dado que un encargado cliente fue dado de baja, o pertenece a una fábrica dada de baja,
- Cuando el Encargado de Recepción busca el encargado solicitante,
- Entonces ese encargado no aparece para seleccionar.

### Escenario 5: Solicitud sin número de pedido del cliente

- Dado que el pedido llegó por WhatsApp sin número de orden ni referencia formal,
- Cuando el Encargado de Recepción deja vacío ese campo y confirma,
- Entonces el sistema registra la solicitud sin ese dato,
  - Y la identifica por su número de solicitud interno.

### Escenario 6: Solicitud sin documentación

- Dado que el pedido llegó sin archivos adjuntos ni PDF de solicitud,
- Cuando el Encargado de Recepción confirma sin adjuntar documentación,
- Entonces el sistema registra la solicitud sin documentación asociada.

### Escenario 7: Pieza sin plano: foto de pieza patrón o diseño 3D

- Dado que el cliente no envió plano, sino una fotografía de la pieza que debe replicarse,
- Cuando el Encargado de Recepción adjunta la fotografía en formato JPG o PNG, y opcionalmente el diseño 3D en formato STEP, STP o SLDPRT,
  - Y confirma el registro,
- Entonces el sistema valida los formatos y registra la solicitud,
  - Y deja la documentación disponible para que el Encargado de Cotización la visualice al cotizar.

### Escenario 8: Varios archivos

- Dado que el pedido trae varios planos, una foto y un diseño 3D,
- Cuando el Encargado de Recepción los adjunta todos y confirma,
- Entonces todos los archivos quedan asociados a la solicitud.

### Escenario 9: Archivo con formato no permitido

- Dado que el Encargado de Recepción adjuntó un archivo cuyo formato no está entre los admitidos,
- Cuando el sistema valida la documentación,
- Entonces informa cuál es el archivo rechazado y qué formatos se admiten,
  - Y solicita cargar un archivo válido,
  - Y conserva el resto de los datos ingresados y los archivos válidos.

### Escenario 10: Archivo que supera el tamaño máximo

- Dado que el Encargado de Recepción adjuntó un archivo de más de 50 MB,
- Cuando el sistema valida la documentación,
- Entonces rechaza ese archivo indicando el tamaño máximo permitido,
  - Y conserva el resto de los datos ingresados y los archivos válidos.

### Escenario 11: Registro con fecha anterior

- Dado que el pedido llegó tres días antes de registrarse,
- Cuando el Encargado de Recepción modifica la fecha propuesta por la fecha de llegada y confirma,
- Entonces el sistema registra la solicitud con esa fecha.

### Escenario 12: Fecha de solicitud futura

- Dado que el Encargado de Recepción ingresó una fecha posterior a la del día,
- Cuando confirma el registro,
- Entonces el sistema informa que la fecha de solicitud no puede ser futura,
  - Y no registra la solicitud.

### Escenario 13: Cliente no registrado (fábrica y encargado nuevos)

- Dado que el pedido proviene de una fábrica que todavía no está en el sistema,
- Cuando el Encargado de Recepción selecciona "+ Nuevo cliente",
  - Y registra la fábrica (CU-58) y luego su encargado (CU-01),
- Entonces el sistema vuelve al formulario con el encargado recién registrado seleccionado,
  - Y conserva los datos que ya se habían cargado.

### Escenario 14: Encargado nuevo de una fábrica existente

- Dado que la fábrica ya está registrada, pero el encargado que envió el pedido no,
- Cuando el Encargado de Recepción selecciona "+ Nuevo cliente" y registra sólo el encargado, asociándolo a esa fábrica (CU-01),
- Entonces el sistema vuelve al formulario con ese encargado seleccionado,
  - Y conserva los datos ya cargados.

### Escenario 15: Datos obligatorios incompletos

- Dado que el Encargado de Recepción omitió el encargado cliente, la fecha, la descripción o el Encargado de Cotización,
- Cuando selecciona "Confirmar",
- Entonces el sistema señala los campos pendientes y solicita completarlos,
  - Y no registra la solicitud.

### Escenario 16: Cancelación del registro

- Dado que el Encargado de Recepción cargó datos y adjuntó archivos,
- Cuando selecciona "Cancelar" o abandona la pantalla antes de confirmar,
- Entonces el sistema solicita confirmación e informa que se perderán los datos no guardados,
  - Y al confirmar, no registra la solicitud ni almacena la documentación.

### Escenario 17: Registros simultáneos

- Dado que dos Encargados de Recepción confirman una solicitud al mismo tiempo,
- Cuando el sistema las registra,
- Entonces cada una recibe un número correlativo distinto.

## Datos que se almacenan

| Campo | Oblig. | Observación |
| --- | --- | --- |
| número de solicitud | Sí | Correlativo generado por el sistema (por ejemplo, COT-123) |
| estado | Sí | Pendiente al registrarse |
| encargado cliente solicitante\* | Sí | Quien envió el pedido; determina la fábrica |
| fábrica | Sí | Se recupera automáticamente del encargado seleccionado |
| fecha de solicitud\* | Sí | Propone la fecha del día, modificable; no puede ser futura |
| número de pedido o nota del cliente | No | Referencia brindada por el cliente; puede no existir |
| descripción del trabajo solicitado\* | Sí | Descripción breve del pedido |
| encargado de cotización asignado\* | Sí | Usuario activo con rol Encargado de Cotización, seleccionado al registrar |
| documentación adjunta | No | 0..\* archivos, cada uno con nombre, tipo y formato; hasta 50 MB por archivo |

**Tipos de documentación admitida**

| Tipo | Formatos |
| --- | --- |
| Solicitud del cliente | PDF |
| Planos de piezas | PDF, AutoCAD |
| Fotografía de pieza patrón | JPG, PNG |
| Diseños 3D | STEP, STP, SLDPRT |
