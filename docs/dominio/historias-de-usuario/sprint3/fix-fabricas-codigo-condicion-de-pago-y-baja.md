# Fix — Fábricas: código, condición de pago, baja en cascada y reactivación (CU-58 a CU-61)

**Jira:** sin historia propia · **Sprint:** 3

Ajuste de las fábricas del Sprint 1 que incorpora el prototipo V3.1
(`docs/prototipo/Castro Torneria - Prototipo (un solo archivo) V3.1.html`) y que
piden RN01 y RN02. Se describe completo a partir del prototipo. Lo necesitan el
número interno de las piezas sin plano (HU-14.1, escenario 12: `OXY-0001`), la
condición de pago sugerida al cotizar (HU-14.3, escenarios 2 y 3) y los
encargados que se ofrecen al registrar una solicitud (HU-13, escenario 4).

El 07/12/2026 el equipo agregó al prototipo la baja con motivo opcional, el bloqueo por
cotizaciones en curso y la reactivación al registrar de nuevo la fábrica con su CUIT
(escenarios 18 y 19). Estos escenarios reemplazan lo que decían HU-61 y HU-04 sobre
la reactivación por separado.

## Historia de usuario

- Como Encargado de Recepción,
- Quiero registrar cada fábrica con un código propio y su condición de pago, darla de baja junto con sus encargados cuando ya no se opera con ella y recuperarla cuando se vuelve a trabajar con ella,
- Para identificar sus piezas sin plano, que quien cotiza conozca la forma de pago acordada y no se registren pedidos de clientes con los que ya no se trabaja.

## Escenarios

### Escenario 1: Alta con código y condición de pago

- Dado que el ERP abre "+ Nueva fábrica",
- Cuando ingresa el nombre "Metalúrgica San Justo", el código "msj", el rubro "Metalúrgica" y la condición de pago "30 días fecha factura", deja vacíos el CUIT y la dirección,
  - Y confirma,
- Entonces el sistema registra la fábrica activa con el código "MSJ" (en mayúsculas), sin CUIT y sin dirección,
  - Y muestra "Fábrica creada. Ya podés cargar sus encargados."

### Escenario 2: Formato del código

- Dado que el ERP ingresa un código que no tiene exactamente 3 caracteres, o que tiene caracteres que no son letras ni números (por ejemplo, "OX", "OXYC" u "O-X"),
- Cuando confirma,
- Entonces el sistema marca el código con "Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)",
  - Y no registra la fábrica.

### Escenario 3: Código obligatorio

- Dado que el ERP deja vacío el código,
- Cuando confirma,
- Entonces el sistema marca el campo con "El código es obligatorio" y no registra la fábrica.

### Escenario 4: Código repetido

- Dado que existe la fábrica OxyCAM con código "OXY",
- Cuando el ERP registra otra fábrica con el código "oxy",
- Entonces el sistema informa "El código ya está en uso" sin distinguir mayúsculas,
  - Y no registra la fábrica.

### Escenario 5: El código de una fábrica dada de baja no se reutiliza

- Dado que la fábrica Tornería Del Valle, código "TDV", está dada de baja,
- Cuando el ERP registra una fábrica nueva con el código "TDV",
- Entonces el sistema informa "El código ya está en uso" y no la registra.

### Escenario 6: CUIT opcional

- Dado que el ERP no conoce el CUIT de la fábrica,
- Cuando la registra sin CUIT,
- Entonces el sistema la registra y muestra "Sin CUIT" donde corresponde.
- Si ingresa un CUIT, debe tener el formato XX-XXXXXXXX-X y no puede coincidir con el de otra fábrica activa ("Ya existe una fábrica registrada con ese CUIT XX-XXXXXXXX-X."). Si coincide con el de una fábrica dada de baja, el sistema la reactiva (escenario 18). Al modificar una fábrica, el CUIT tampoco puede coincidir con el de otra, aunque esté dada de baja.

### Escenario 7: El código no se modifica

- Dado que el ERP modifica la fábrica OxyCAM,
- Cuando abre el formulario de modificación,
- Entonces el código se muestra bloqueado, con la leyenda "No se puede modificar",
  - Y puede cambiar el nombre, el CUIT, el rubro, la dirección y la condición de pago.

### Escenario 8: Modificar la condición de pago

- Dado que la fábrica OxyCAM tiene la condición de pago "Cheque a 60 días",
- Cuando el ERP la cambia por "Transferencia a 30 días" y guarda,
- Entonces la fábrica queda con la condición nueva,
  - Y las cotizaciones que se carguen desde entonces la sugieren en sus condiciones comerciales,
  - Y las cotizaciones que ya tienen condición de pago registrada la conservan.

### Escenario 9: Fábrica sin condición de pago

- Dado que la fábrica Metalúrgica Tecnovial no tiene condición de pago,
- Cuando el ERP consulta su detalle,
- Entonces el sistema muestra "Sin condición de pago registrada."

### Escenario 10: Baja de la fábrica con sus encargados

- Dado que la fábrica EDASA tiene los encargados activos Laura Gómez y Sofía Herrera, y el encargado Carlos Díaz ya dado de baja,
- Cuando el ERP selecciona "Dar de baja",
- Entonces el sistema pide confirmación con el mensaje "¿Seguro que querés dar de baja EDASA? Su código EDA no se va a poder volver a usar.", la lista de sus encargados activos y el aviso "También se dan de baja sus 2 encargados (los de la lista).",
  - Y puede indicar, si quiere, el motivo de la baja,
  - Y al confirmar, la fábrica y sus encargados quedan dados de baja en la misma operación, con la fecha de la baja y el usuario que la registró,
  - Y muestra "Fábrica dada de baja junto con sus 2 encargados."

### Escenario 11: Baja de una fábrica sin encargados activos

- Dado que la fábrica no tiene encargados activos,
- Cuando el ERP selecciona "Dar de baja",
- Entonces la confirmación avisa "La fábrica no tiene encargados activos.",
  - Y al confirmar, la fábrica queda dada de baja (con la fecha, el usuario y, si lo indicó, el motivo) y muestra "Fábrica dada de baja."

### Escenario 12: No confirmar la baja

- Dado que el sistema pide confirmar la baja,
- Cuando el ERP cancela,
- Entonces la fábrica y sus encargados no cambian.

### Escenario 13: Fábrica dada de baja

- Dado que la fábrica Tornería Del Valle está dada de baja,
- Cuando el ERP abre su detalle,
- Entonces el sistema muestra "Esta fábrica está dada de baja, igual que sus encargados. Su código TDV no se puede volver a usar.",
  - Y no ofrece modificarla, darla de baja ni agregarle encargados (para recuperarla se la registra de nuevo con su CUIT, escenario 18),
  - Y su historial (solicitudes y cotizaciones) sigue consultable.

### Escenario 14: Encargados de una fábrica dada de baja

- Dado que la fábrica Tornería Del Valle está dada de baja y su encargado Rodolfo Vera quedó inactivo con ella,
- Cuando el ERP abre el detalle de ese encargado,
- Entonces el sistema muestra "Este encargado está inactivo porque su fábrica fue dada de baja: no se puede reactivar.",
  - Y no ofrece "Reactivar".
- Ningún encargado dado de baja se reactiva por separado: solo vuelven con su fábrica (escenario 18).

### Escenario 15: Las fábricas dadas de baja no se ofrecen

- Dado que la fábrica Tornería Del Valle está dada de baja,
- Cuando el ERP elige la fábrica de un encargado nuevo, o registra un encargado nuevo de una fábrica existente desde "+ Nuevo cliente" en una solicitud,
- Entonces esa fábrica no aparece entre las opciones,
  - Y sus encargados no aparecen en el buscador de encargado cliente de la solicitud (HU-13, escenario 4).

### Escenario 16: Listado con las dadas de baja

- Dado que existen fábricas activas y dadas de baja,
- Cuando el ERP abre el listado de fábricas,
- Entonces el sistema muestra solo las activas, con nombre, código, CUIT, rubro y cantidad de encargados activos, y el total de fábricas activas en el encabezado,
  - Y al tildar "Incluir dadas de baja" muestra también las dadas de baja, en gris y con la etiqueta "Dada de baja".
- La búsqueda es por nombre, código o CUIT, sin distinguir mayúsculas ni acentos, y se puede filtrar por rubro.

### Escenario 17: Alta de fábrica y encargado desde la solicitud

- Dado que el ERP está registrando una solicitud de un cliente que no está en el sistema,
- Cuando selecciona "+ Nuevo cliente", elige "Cliente nuevo" y completa la fábrica (nombre, código, CUIT opcional, rubro, condición de pago opcional y dirección opcional) y su encargado (nombre, apellido, teléfono opcional y email),
  - Y selecciona "Registrar y seleccionar",
- Entonces el sistema registra la fábrica y el encargado, con las mismas validaciones que en sus altas,
  - Y vuelve a la solicitud con el encargado elegido y los datos ya cargados (HU-13, escenario 13).
- Si elige "Encargado nuevo de una fábrica existente", el sistema ofrece solo las fábricas activas, mostradas con su nombre y código, y registra solo el encargado (HU-13, escenario 14).

### Escenario 18: Reactivación de una fábrica dada de baja

- Dado que la fábrica EDASA, código "EDA", CUIT 30-71234567-1, está dada de baja, junto con sus encargados Laura Gómez y Sofía Herrera, y su encargado Carlos Díaz ya estaba dado de baja antes por separado,
- Cuando el ERP registra una fábrica con ese CUIT, el código "eda" y los datos actuales,
- Entonces el sistema no crea otra fábrica: reactiva EDASA con el mismo código y con los datos ingresados,
  - Y reactiva a Laura Gómez y a Sofía Herrera, que se dieron de baja con ella, en la misma operación,
  - Y Carlos Díaz sigue dado de baja,
  - Y los datos no ingresados (dirección, condición de pago) quedan vacíos.
- Si el código ingresado no es el de la fábrica, el sistema informa "El código no coincide con el de la fábrica dada de baja" y no la reactiva.
- Una fábrica dada de baja que no tiene CUIT no se reactiva: si se registra otra con su código, el sistema informa "El código ya está en uso".

### Escenario 19: Baja bloqueada por cotizaciones en curso

- Dado que la fábrica tiene 2 cotizaciones que no están en un estado final (en borrador o cotizadas),
- Cuando el ERP intenta darla de baja,
- Entonces el sistema informa "No es posible dar de baja el cliente: tiene 2 cotizaciones en curso" y ofrece la lista de esas cotizaciones,
  - Y ni la fábrica ni sus encargados cambian.

## Datos de la fábrica

| Campo | Oblig. | Observación |
| --- | --- | --- |
| nombre | Sí | |
| código | Sí | Exactamente 3 letras o números; se guarda en mayúsculas; único sin distinguir mayúsculas, incluidas las fábricas dadas de baja; no se modifica ni se reutiliza (RN01) |
| CUIT | No | Formato XX-XXXXXXXX-X; único entre todas las fábricas; modificable |
| rubro | Sí | |
| dirección | No | |
| condición de pago | No | Texto libre; se sugiere al cargar las condiciones comerciales de sus cotizaciones (RN02) |
| estado | Sí | Activa o dada de baja (baja lógica; se reactiva al registrarla de nuevo con su CUIT, escenario 18). De la baja se guardan la fecha, el usuario y, si se indicó, el motivo (hasta 255 caracteres) |

**Fuera de alcance:** bloquear la baja por órdenes de trabajo en estado no final y advertir por las entregadas sin facturar (HU-61, escenarios 2 y 3), hasta que existan las órdenes de trabajo; y el alta de rubros desde la fábrica ("+ Nuevo rubro", marcado "A futuro" en el prototipo).
