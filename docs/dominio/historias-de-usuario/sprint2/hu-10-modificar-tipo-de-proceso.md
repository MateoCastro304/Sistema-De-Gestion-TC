# HU-10 — Modificar Tipo de Proceso (CU-10)

**Jira:** DTC-204 · **Sprint:** 2

## Historia de usuario

- Como Administrativo Técnico (o Encargado de Cotización, que hereda sus permisos),
- Quiero actualizar el nombre, la descripción o el precio por hora de un tipo de proceso,
- Para que las nuevas cotizaciones usen el valor vigente sin alterar las que ya se cargaron.

## Escenarios

### Escenario 1: Actualización por variación del dólar

- Dado que "Mecanizado Torno Manual" tiene $ 1.557,00, US$ 1,13 y tipo de cambio 1377,88,
- Cuando el Administrativo Técnico selecciona "Modificar", cambia el tipo de cambio a 1390 (el formulario recalcula US$ 1,12 y mantiene los pesos),
  - Y confirma en el modal "Confirmar cambios", que muestra cada campo como "anterior → nuevo",
- Entonces el sistema guarda US$ 1,12 y el tipo de cambio 1390 sin modificar los $ 1.557,00 (RN18),
  - Y agrega al historial un registro con fecha y hora, usuario, valor anterior US$ 1,13, valor nuevo US$ 1,12 y tipo de cambio 1390,
  - Y "Última actualización" pasa a ser la fecha y hora del cambio.

### Escenario 2: Actualización del precio en pesos

- Dado que el taller decidió aumentar el valor de su hora de herrería,
- Cuando el Administrativo Técnico modifica el precio en pesos (el formulario recalcula los dólares con el tipo de cambio) y confirma,
- Entonces el sistema guarda los dos precios y el tipo de cambio, y agrega un registro al historial,
  - Y el catálogo propone el nuevo valor desde ese momento.

### Escenario 3: Las cotizaciones ya cargadas no cambian

- Dado que existen cotizaciones que usan procesos de ese tipo,
- Cuando se modifica su precio hora,
- Entonces esas cotizaciones conservan el costo hora con el que fueron cargadas (RN17).

### Escenario 4: Historial de precios

- Dado que el tipo de proceso tuvo varias modificaciones de precio,
- Cuando el usuario abre su detalle,
- Entonces la tabla "Historial de precios" muestra cada cambio con Fecha y hora, Usuario, Valor anterior (US$), Valor nuevo (US$) y Tipo de cambio, del más reciente al más antiguo y sin paginar,
  - Y no ofrece ninguna opción para editar ni borrar esos registros (RNF10),
  - Y si nunca cambió de precio muestra "Todavía no hubo cambios en este tipo de proceso."

### Escenario 5: Datos inválidos o nombre duplicado

- Dado que el nuevo nombre ya es de **otro** tipo de proceso, o algún precio o el tipo de cambio es inválido,
- Cuando el Administrativo Técnico confirma,
- Entonces el sistema señala el error en el campo y conserva los valores anteriores.

### Escenario 6: Sin cambios

- Dado que el Administrativo Técnico abrió la edición pero no cambió ningún valor,
- Cuando confirma,
- Entonces el formulario informa "No hay cambios para guardar" sin llamar a la API, y no se registra nada en el historial.

### Escenario 7: Usuario sin permiso

- Dado que el usuario no tiene el rol Administrativo Técnico ni Encargado de Cotización,
- Cuando intenta modificar un tipo de proceso,
- Entonces el sistema lo deniega con "No tenés permisos para realizar esta operación." y no modifica nada.

### Escenario 8: Cambio de nombre o descripción

- Dado que el Administrativo Técnico cambia solo el nombre o la descripción,
- Cuando confirma,
- Entonces el sistema guarda el cambio y actualiza "Última actualización",
  - Y no agrega ningún registro al historial, que es solo de precios.

### Escenario 9: Tipo de proceso inexistente

- Dado que el tipo de proceso no existe (o el identificador de la URL no es un número),
- Cuando se intenta modificarlo o ver su historial,
- Entonces el sistema informa que no se encontró.
