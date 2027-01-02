# HU-21 — Enviar Informe de Cotización (CU-21)

**Jira:** DTC-9 · **Sprint:** 5

## Historia de usuario

- Como Encargado de Cotización,
- Quiero enviar el informe de una cotización por correo o por WhatsApp desde el sistema,
- Para que el cliente reciba la oferta sin que tenga que descargarla y adjuntarla a mano.

## Escenarios

### Escenario 1: Envío por correo

- Dado que COT-123-1 está Cotizado y vigente, y el encargado cliente tiene el correo compras@fabrica.com,
- Cuando el EC elige enviar por correo y confirma,
- Entonces el sistema envía el informe en PDF como adjunto a esa dirección, desde la cuenta institucional de Tornería Castro,
  - Y confirma el resultado al EC.

### Escenario 2: Datos precargados

- Dado que la solicitud de COT-123-1 tiene el número de pedido 4500012345 y el EC eligió enviar por correo,
- Cuando el sistema muestra el mensaje,
- Entonces el destinatario es el correo del encargado cliente, el asunto es **4500012345** y el cuerpo contiene el texto predefinido, con el número de cotización y su fecha de vencimiento,
  - Y el EC puede editar el asunto y el cuerpo antes de enviar.

### Escenario 3: Solicitud sin número de pedido

- Dado que la solicitud no tiene número de pedido,
- Cuando el EC elige enviar por correo,
- Entonces el sistema propone como asunto **Cotización COT-123-1**.

### Escenario 4: Asunto o mensaje vacío

- Dado que el EC borró el asunto o el cuerpo del correo,
- Cuando confirma,
- Entonces el sistema señala el campo faltante y no realiza el envío.

### Escenario 5: Nivel de detalle

- Dado que el EC eligió enviar el informe,
- Cuando el sistema prepara el PDF,
- Entonces solicita el nivel de detalle igual que al generarlo (CU-20),
  - Y el PDF enviado respeta las opciones elegidas.

### Escenario 6: Envío por WhatsApp

- Dado que el encargado cliente tiene un teléfono válido,
- Cuando el EC elige enviar por WhatsApp y confirma,
- Entonces el sistema envía el informe en PDF a ese teléfono, siempre con el mensaje predeterminado, que no puede editarse.

### Escenario 7: Destinatario faltante o inválido

- Dado un encargado cliente sin correo o sin teléfono válido para el canal elegido,
- Cuando el EC intenta enviar,
- Entonces el sistema indica el dato con error y no realiza el envío.

### Escenario 8: Cotización que no puede enviarse

- Dado una cotización que no está Cotizado o cuyo vencimiento ya pasó,
- Cuando el EC abre su detalle,
- Entonces el sistema no ofrece enviar el informe.

### Escenario 9: Falla del servicio

- Dado que el servidor de correo o el servicio de WhatsApp no responde o rechaza el envío,
- Cuando el EC confirma,
- Entonces el sistema informa el error en lenguaje comprensible y permite reintentar,
  - Y conserva el informe, el asunto y el mensaje editados,
  - Y registra el intento como **fallido**.

### Escenario 10: Tiempo de respuesta

- Dado que el EC confirmó un envío,
- Cuando pasan como máximo 30 segundos,
- Entonces el sistema ya le informó si fue enviado o falló.

### Escenario 11: Registro de envíos

- Dado que el informe se envió por correo y después por WhatsApp,
- Cuando el EC consulta los envíos desde el detalle de la cotización,
- Entonces ve ambos con canal, destinatario, fecha y hora, usuario y resultado,
  - Y en el enviado por correo, también el asunto.

### Escenario 12: Reenvío

- Dado un informe ya enviado,
- Cuando el EC lo envía otra vez,
- Entonces el sistema lo permite y agrega un registro nuevo, sin modificar el anterior.

### Escenario 13: La cotización no cambia

- Dado una cotización Cotizado,
- Cuando se envía su informe, con éxito o con falla,
- Entonces conserva su estado, sus precios y su fecha de vencimiento.

### Escenario 14: Canal sin configurar

- Dado que no hay credenciales cargadas para WhatsApp,
- Cuando el EC elige enviar el informe,
- Entonces el sistema informa que ese canal no está disponible y permite usar el correo.

### Escenario 15: Cancelar

- Dado que el EC está preparando el envío,
- Cuando cancela,
- Entonces el sistema no envía nada ni registra un envío.

### Escenario 16: Acceso restringido

- Dado un usuario sin rol Encargado de Cotización,
- Cuando intenta enviar un informe,
- Entonces el sistema no se lo permite.
