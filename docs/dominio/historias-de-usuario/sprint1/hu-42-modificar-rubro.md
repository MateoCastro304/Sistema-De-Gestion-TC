# HU-42 — Modificar Rubro (CU-42)

**Jira:** DTC-103 · **Sprint:** 1

## Historia de usuario

- Como Encargado de Recepción,
- Quiero actualizar el nombre o la descripción de un rubro existente,
- Para corregir errores de carga o adaptar la clasificación a cambios en la cartera de clientes.

## Escenarios

### Escenario 1: Modificación exitosa

- Dado que el ERP consulta el rubro "Autoparte" (con error de tipeo),
- Cuando selecciona "Editar", corrige el nombre a "Autopartes" y guarda,
- Entonces el sistema actualiza el registro,
- Y el cambio se refleja automáticamente en todas las fábricas asociadas,
- Y queda asentado en el historial con fecha, hora y usuario.

### Escenario 2: Colisión con un rubro existente

- Dado que existen los rubros "Metalúrgica" y "Metalmecánica",
- Cuando el ERP intenta renombrar "Metalmecánica" como "Metalúrgica",
- Entonces el sistema muestra el error "Ya existe un rubro con ese nombre",
- Y conserva el valor anterior sin modificar.

### Escenario 3: Modificación de un rubro inactivo

- Dado que el rubro seleccionado se encuentra en estado _Inactivo_,
- Cuando el ERP intenta editarlo,
- Entonces el sistema informa que debe reactivarlo antes de modificarlo.
