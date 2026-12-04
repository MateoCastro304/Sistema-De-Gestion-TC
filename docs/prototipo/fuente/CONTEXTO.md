# Castro Tornería — contexto del proyecto

Archivo de contexto permanente. Actualizarlo en cada cambio relevante (última actualización: 04/12/2026, Sprint 3: solicitud, cotización, ítem, condiciones comerciales, consulta de cotizaciones y cambio de contraseña).

## Qué es

Sistema interno de **Castro Tornería S.R.L.** (Córdoba, desde 1977). El estilo sigue la landing institucional de la empresa. Fuente de verdad del negocio: Casos de Uso, ERS y Modelo de Dominio V1.1 (en `uploads/`).

- Sprint 1 (cerrado): Proveedores, Encargados, Fábricas y Rubros.
- Sprint 2 (cerrado): sesión y roles, Empleados, Usuarios, Tipos de proceso, Materiales y Solicitudes de cotización.
- Sprint 3: Registrar solicitud (HU-13, rehecha), Registrar cotización (HU-14), Ítem de cotización (HU-14.1), Condiciones comerciales (HU-14.3), Consultar cotizaciones (HU-15), Cambiar contraseña (HU-54) y cambios en Fábricas (código, condición de pago, baja en cascada). Fuente: historias en `docs/sprint-3/`, máquinas de estado `docs/sprint-3/06-maquinas-de-estado.md`, permisos `docs/Matriz de permisos.md`. Supuestos: `docs/Supuestos Sprint 3.md`.

## Archivo de trabajo

**`Castro Tornería - Prototipo.dc.html`** es el prototipo único, navegable y funcional. Todos los cambios se hacen sobre este archivo.

Los archivos `Sprint 1 - Estilo Landing*.dc.html`, `Menu Lateral.dc.html`, `Proveedores - Prototipos.dc.html`, `export/` y `entrega/` son la etapa anterior. Quedan como referencia histórica; no se editan. `prototipo/` es el paquete descargable (regenerado el 04/12/2026 con el Sprint 3): `fuente/` (dc.html, support.js, assets, CONTEXTO.md) + versión de un solo archivo.

## Cómo está armado

- Un solo `.dc.html`: plantilla con estilos inline + clase `Component` al final.
- Sesión: `state.sesion = { uid }` (null → pantalla de ingreso). `state.lg` guarda el formulario de ingreso y su aviso.
- Navegación por estado: `state.pantalla` = `solicitudes | cotizaciones | cotNueva | cotizacion | item | condiciones | clientes | gestion | administracion | encargados | fabricas | rubros | proveedores | materiales | tipos | empleados | usuarios | nuevo | detalle | cotizacion | inicio | denegado | 404 | error`.
  - `clientes`, `gestion` y `administracion` son paneles de tarjetas (`PANELES`). `PADRE` indica de qué ítem del menú cuelga cada pantalla (marca el menú y arma la miga de pan).
  - `cotNueva`: datos generales de una cotización nueva, `state.cn = { solId, f, f0, intento }`.
  - `cotizacion`: detalle (solo lectura) o carga del borrador, `state.cz = { id, modo: 'ver'|'editar', abiertos, volver }`. `volver` = `{ t: 'sol', id }` o `'cotizaciones'`.
  - `item`: carga guiada de un ítem en 9 pasos (`PASOS`), `state.it = { cotId, itemId, paso, max, f, f0, intento, cant0, volver }`.
  - `condiciones`: `state.cc = { cotId, f, f0, intento, volver }`. Se registran recién al confirmar el resumen.
  - `state.mp` = selector de materiales (buscador, agregar, editar); elige el material del ítem.
  - `state.fc` = filtros de la consulta de cotizaciones; `state.sim = { sinEC, apiCaida }` = simulaciones de la barra; `state.mErr` = errores explícitos del modal (cambio de contraseña).
  - `state.nuevo` = `prov | enc | fab | emp | usu | tp | sol`; `state.editId` = id del tipo de proceso cuando el formulario de `tp` se usa para modificar.
  - `state.det` = `{ t: 'prov'|'enc'|'fab'|'emp'|'usu'|'tp'|'sol', id }`.
  - Se recuerda pantalla y usuario en `localStorage` (`castro-prototipo-nav`). Ítem y condiciones vuelven a la cotización al recargar.
  - `navGo(fn)` pide confirmación al salir por el menú o la miga de pan con datos sin guardar (solicitud, ítem, condiciones).
- Permisos: `PERM` (módulo → roles). `puede(sec, roles)`; `home(roles)` = primer módulo permitido o `inicio`. Si no hay permiso, la pantalla efectiva pasa a `denegado`.
- Menú lateral (`NAV_G`): Cotizaciones (Solicitudes, Cotizaciones) · Catálogos (Clientes, Gestión) · Administración (Empleados, Usuarios). Solo muestra lo que el rol puede ver; las tarjetas de los paneles también se filtran por permiso.
- Datos de ejemplo en `semilla()`; viven en memoria (`state.d`: `rub, fab, enc, prov, emp, usu, ses, tp, mat, sol, pz, cot`). Al recargar vuelven a la semilla. Botón "Reiniciar datos" en la barra del prototipo.
- Formularios declarados como datos (`defsProv`, `defsEnc`, `defsFab`, `defsEmp`, `defsUsu`, `defsTp`, `defsSol`): `{ k, label, tipo, full, ph, futuro, max, upper, opciones, link, nota, ayuda, prefijo, pick }`. Secciones: `{ titulo, cols, aviso, campos }`.
  - `tipo`: `text | area | select | check | tipos | lock | fecha | money | pass | roles | rolesSel | pick | combo | archivos | ro | titulo`. `ro` = valor fijo con candado («No se puede modificar»); `titulo` = subtítulo dentro de un modal. `alerta`/`alertaBtn`/`alertaGo` = recuadro rojo bajo el campo; `disabled` = select deshabilitado. `campo()` los convierte para la plantilla. `pick` = buscador con tarjeta del elegido. `rolesSel` = desplegable de roles múltiples. `req` = asterisco. `digits` = solo números. `vinc` = precios vinculados del tipo de proceso (`setTp`).
  - Validaciones en `validar(tipo, valores, id, datos)`.
- Modal genérico: `this.abrir({ icon, tono:'rojo', titulo, pre/strong/post, items, datos, dcols, aviso, campos, cols, validar, fijo, okLabel, ok, cancelLabel, sinOk, visor, extraLabel, extra })`. `campos` puede ser una función de los valores (cambia según lo elegido). `extra` = tercer botón. `datos` = grilla etiqueta/valor (resúmenes, cambios "anterior → nuevo"). `visor` = vista previa de foto o PDF simulado. En celular se muestra como panel inferior.
- Avisos (toast): `this.aviso(texto, 'ok'|'error'|'info')`.
- Celular (≤ 760px): cabecera con logo + menú desplegable (incluye usuario, roles y cerrar sesión), listados en tarjetas, formularios a una columna.
- Barra superior oscura "Prototipo": estados de listado (Normal / Cargando / Vacío / Error), pantallas 404 y Error, **Simular**: «Sin EC activos» (HU-13 esc. 3) y «API del dólar caída» (HU-14 esc. 5), "Ingresar como…" (un usuario por rol, uno con dos roles y uno bloqueado), "Roles (n)" con sesión abierta (sumar/quitar roles en vivo; `state.sesion.roles` pisa los roles del usuario), "Simular sesión expirada", contraseña demo **Castro1977** y "Reiniciar datos".
- Solo prototipo, en el ingreso: "Ingresar con roles" (elegir varios; entra como wcastro con esos roles). Si al quitar un rol la pantalla actual queda sin permiso, vuelve al inicio del rol.

## Roles y permisos

Los permisos efectivos son la suma de los roles del usuario.

- Encargado de Recepción: Solicitudes (registra y consulta), Cotizaciones (consulta y detalle en solo lectura, sin «Retomar»), Encargados, Fábricas, Rubros.
- Administrativo Técnico: Proveedores, Materiales, Tipos de proceso.
- Encargado de Cotización: lo del Administrativo Técnico + Solicitudes en solo lectura con «Cotizar» + Cotizaciones (crear, cargar ítems y condiciones, emitir, eliminar borradores, consultar, «Retomar»).
- Administrador del Sistema: Empleados, Usuarios.
- Todos los roles: Cambiar contraseña desde el menú de usuario.
- Jefe de Taller y Encargado de Reportes: sin acceso a Cotizaciones (Acceso denegado); pantalla de inicio "Todavía no hay módulos disponibles para tu rol".

Usuarios de ejemplo: wcastro (AS), mrios (ERP), fpaz (EC), lbenitez (AT), rsanchez (JT), gtorres (ER), dcastro (ERP + EC), hfunes (bloqueado), ogimenez (EC inactivo: no se ofrece para asignar).

## Reglas de negocio presentes

Sprint 1
- Proveedor: varios tipos por registro (Material, Tercerizado, Repuesto, Pintura); al editar, el tipo no se modifica. Baja física, individual o múltiple, "no se puede deshacer".
- CUIT con formato XX-XXXXXXXX-X, opcional; no se repite.
- Encargado: baja lógica (queda inactivo, se puede reactivar). Email obligatorio y único dentro de la misma fábrica. La fábrica no se cambia al editar.
- Fábrica: sin encargados activos muestra el aviso de que no se podrán enviar informes de cotización.
- Rubro: no se elimina si alguna fábrica lo tiene asignado. Nombre de 3 caracteres como mínimo y sin repetir.

Sprint 2
- Ingreso (CU-53, RNF08): campo vacío se marca y no cuenta como intento. Datos incorrectos o usuario inactivo → "Usuario o contraseña incorrectos" (conserva el usuario, limpia la contraseña). Al 5.º intento fallido consecutivo se bloquea el usuario y se rechaza aunque la contraseña sea correcta. Sesión expira a los 30 min sin actividad.
- Cerrar sesión (CU-52): si hay datos sin guardar pide confirmación.
- Empleado: nombre, apellido, puesto (Administración, Jefe de taller, Jefe, Empleado) y DNI (7 u 8 números, no se repite) obligatorios; dirección, email (formato) y teléfono opcionales. Obligatorios con *. Baja lógica sin reactivación; si tiene usuario, se desactiva también (RN44).
- Usuario: tarjeta propia dentro de Administración, junto a Empleados. Un empleado activo tiene como máximo un usuario. Nombre de usuario obligatorio y único (se propone inicial + apellido). Contraseña de 8 caracteres como mínimo + Repetir contraseña (tienen que coincidir; error en línea), con "Generar". Permisos: desplegable con los roles del sistema, al menos uno, se pueden elegir varios. Las contraseñas no se muestran. Último acceso = última sesión.
- Tipo de proceso: nombre obligatorio y único; precio hora en pesos y en dólares vinculados por el tipo de cambio (ARS → USD = ARS / TC; USD → ARS = USD × TC; dos decimales). Tipo de cambio precargado con la cotización del backend (`TC`, simulado: $ 1.385,50 al 15/10/2026 09:30), editable; al cambiarlo se mantiene el precio en pesos y se recalcula el de dólares. "Restablecer cotización actual". Al modificar: modal con "anterior → nuevo", "No hay cambios para guardar" si no cambió nada. Historial (fecha y hora, usuario, valor anterior y nuevo en US$, tipo de cambio usado), no editable.
- Material: nombre (combo con los existentes o nuevo) + calidad, ambos obligatorios; la combinación no se repite. Sin precio, proveedor ni presentación en el catálogo.
- ~~Cotización (CU-14, próximo sprint)~~ reemplazada en el Sprint 3: se entra con "Cotizar" desde el detalle de la solicitud (solo EC). Datos generales (fecha, moneda, valor del dólar, validez en días → vencimiento, observaciones), pieza individual (plano, N.º de plano, descripción, cantidad), material (selector con buscador, "Agregar material" y "Editar"; presentación, proveedor, kg, costo por kg) y procesos propios (tipo, horas, costo hora del tipo de proceso). Resumen con precio unitario y total. Conjunto, Reparación, tercerizados, repuestos, tratamientos y pintura: "A futuro". Confirmar muestra el resumen pero no guarda.
- ~~Solicitud de cotización (CU-13) del Sprint 2~~: rehecha en el Sprint 3 (ver abajo).

Sprint 3
- Fecha del prototipo: **viernes 20/11/2026** (`HOY`), para que la emisión del ejemplo de HU-14 venza el martes 01/12/2026. Tipo de cambio de la «API»: $ 1.385,50.
- Fábrica: **Código** obligatorio, exactamente 3 letras/números, se guarda en mayúsculas, único sin distinguir mayúsculas e incluyendo las dadas de baja; no editable al modificar (tipo `ro`). **Condición de pago** = un texto opcional. **Dar de baja** (baja lógica `activo:false`): el modal lista y avisa que se dan de baja sus encargados; la fábrica queda sin acciones y sus encargados no se pueden reactivar. Listado con «Incluir dadas de baja».
- Solicitud (HU-13): número `COT-123` (correlativo, se calcula al confirmar). Encargado cliente = encargado activo de fábrica activa, con «+ Nuevo cliente» (modal: fábrica nueva + encargado, o solo encargado de una fábrica existente; vuelve al formulario con el encargado elegido). Fecha (hoy, editable, no futura), N.º de pedido opcional, descripción obligatoria, **Encargado de Cotización asignado** (usuarios activos con rol EC; si no hay, alerta y no se puede registrar). Documentación **opcional**. Se registra en **Pendiente**, sin crear cotizaciones. Cancelar o salir por el menú con datos → confirmación.
- Estado de la solicitud **derivado** de sus cotizaciones (`estadoSol`): Pendiente (sin cotizaciones), En cotización, Concretada (todas finales y ≥ 1 adjudicada), Desestimada (`desest`).
- Cotización (HU-14): «Cotizar» / «Nueva cotización» desde el detalle de la solicitud (solo EC y solicitud abierta). Datos generales: moneda (no se cambia después), valor del dólar (propuesto por la API o vacío), validez en días hábiles (parámetro 7), observaciones; a la vista los datos y documentos de la solicitud y el aviso si no tiene pedido ni documentación. Crea `COT-123-n` en **Borrador** con el usuario como responsable (`sol.ultN` asegura que un número eliminado no se reutiliza). Borrador: ítems con acumulado y desglose, «Editar datos generales» (moneda bloqueada), eliminar ítem, «Eliminar borrador» (si es el único, la solicitud vuelve a Pendiente), «Salir». **Emitir**: requiere ≥ 1 ítem y condición de pago; resumen con «Volver a los ítems», «Condiciones comerciales» y «Confirmar emisión»; registra fecha de cotización = hoy y vencimiento = hoy + validez en días hábiles (lunes a viernes, feriados cuentan) → **Cotizado**.
- Ítem (HU-14.1), 10 pasos: tipo (solo pieza individual) y archivos de la solicitud; pieza (por plano + revisión, comparando sin mayúsculas/espacios/guiones y solo en la fábrica de la solicitud: existente con cantidad de cotizaciones **emitidas**, revisión nueva, variante nueva con diferencia obligatoria, o sin plano con código `OXY-0001` correlativo por fábrica); cantidad y plazo (enteros > 0); material (uno, obligatorio, precio por kg o por metro en caño/cilindro hueco); procesos propios (costo hora propuesto del catálogo en la moneda, editable solo para la cotización); tercerizados; pintura; repuestos; costos y confirmar. La consulta obligatoria de tercerizaciones es una confirmación (modal) al pasar de Repuestos a Costos: «Sí, falta cargar» vuelve a Tercerizados; también se pide si se intenta ir a Costos o confirmar sin haberla respondido. Altas en línea de material, proveedor y tipo de proceso. Al editar, tipo y pieza bloqueados y aviso al cambiar la cantidad. Eliminar un ítem elimina la pieza si no figura en otro ítem.
- Cálculo (`costosItem`, `precioDe`, `calcCot`): costo total = lote (material + tercerizados + insumo de pintura) + cantidad × por unidad (procesos + pintado + repuestos); precio unitario = costo ÷ cantidad a 2 decimales; total = unitario × cantidad. Con condiciones: primero descuento general, después el del ítem; precio final = suma de totales; seña = final × %.
- Condiciones (HU-14.3): condición de pago sugerida de la fábrica (obligatoria), descuento general y por ítem con motivo obligatorio, seña; porcentajes > 0 y < 100 (0,01 a 99,99); vista previa en vivo; se registran al confirmar el resumen. No disponibles sin ítems.
- Consultar cotizaciones (HU-15): menú Cotizaciones (ERP y EC). Filtros: cliente, fábrica, N.º de plano o código interno (parcial), estado, responsable, descripción (buscador), fecha de solicitud desde/hasta (inclusive; rango invertido → error y sin búsqueda). Orden: fecha de solicitud descendente. Detalle en solo lectura con desglose por ítem; «Retomar» solo en Borrador, solo EC y solo desde el detalle de la cotización (en el detalle de la solicitud cada cotización tiene únicamente «Ver»). El resumen azul de la cotización tiene solo «Emitir cotización»; la confirmación de emisión tiene «Volver» y «Confirmar emisión».
- Cambiar contraseña (HU-54): modal desde el menú de usuario; confirmación distinta se avisa en el cliente; contraseña actual incorrecta; política mínimo 8 caracteres y un número; tiene que ser distinta de la actual. La anterior deja de servir para ingresar.

Datos de ejemplo del Sprint 3: solicitudes COT-114 a COT-123 (Pendiente: 123, 122 sin pedido ni archivos, 114; En cotización: 121, 120, 117, 116; Concretada: 119, 118; Desestimada: 115). Cotizaciones: COT-121-1 y COT-120-2 Borrador (fpaz), COT-116-1 Borrador sin ítems (dcastro), COT-120-1 Cotizado (dcastro), COT-117-1 Vencido, COT-119-1 Adjudicado (USD), COT-118-1 Adjudicado parcial. Piezas de OxyCAM: P-450 rev. A (1 cotización), P-450 rev. B (2), P-4501 (solo en borrador → 0), OXY-0001 y OXY-0002 sin plano, OXY-PL-210 rev. C. Fábrica dada de baja: Tornería Del Valle (TDV) con su encargado.

## Etiqueta "A futuro" (se ve, todavía no funciona)

WhatsApp y Observaciones del encargado, "+ Nuevo rubro" dentro de la fábrica, Modificar y Dar de baja usuario (CU-06, CU-08), ítems Conjunto y Reparación (CU-14.2), Modificar una cotización emitida (CU-18), Generar y enviar informe (CU-20, CU-21), Registrar orden de compra (CU-23) y Desestimar solicitud (CU-62). Historial de cotizaciones de una pieza y cotizar a partir de una anterior (CU-16, CU-17) no se muestran.

## Estilo

Montserrat. Marino `#172645` (menú, títulos), botón `#0f3483`, acento `#3b5998`, suave `#eef1f7`, texto `#555b66`, fondo `#fcfcfc`, peligro `#b3261e`, verde `#1f7a45`/`#e6f4ec`. Títulos en mayúsculas 800 con línea de 50×3px. Menú lateral azul con muesca en el ítem activo, colapsable y agrupado. Íconos de trazo 20×20 en `IC` (solicitud, cotización `IC.cot`, material, tipo de proceso, empleado, usuario, rol, archivos por tipo). Fotos del taller en `assets/`.

## Estados (chips)

Cotización: Borrador (ámbar), Cotizado (azul), Vencido (gris), Adjudicado y Adjudicado parcial (verde). Solicitud: Pendiente (ámbar), En cotización (azul), Concretada (verde), Desestimada (gris). Colores en `EST_COT` y `EST_SOL`.

## Controles (ajustes posteriores al Sprint 3)

- Desplegables: todos los `<select>` (y los combos `input[data-dl]` con `<datalist>`) usan la lista propia del prototipo (`selMontar`, `selAbrir`, `comboAbrir`): fondo blanco, fila marcada con franja azul, ✓ en la opción elegida, teclado (Enter/espacio abre, flechas, Escape). El texto de ayuda de un select («Elegí…») es una opción oculta. Estilo del campo cerrado en el `<style>` del encabezado.
- Modales: alto máximo con scroll propio y fondo fijo mientras están abiertos (`componentDidUpdate` bloquea el scroll del documento). El botón de cancelar acepta `onCancel`.
- «+ Nuevo cliente»: elección en dos tarjetas (tipo de campo `seg`): Cliente nuevo / Encargado nuevo de una fábrica existente.
- Pantallas con resumen a la derecha (cotizar, cotización, ítem, condiciones): el resumen baja debajo del contenido cuando no hay ancho; los campos de la carga del ítem pasan a una columna.
- «Cancelar» es siempre el botón secundario gris claro; el rojo queda para confirmar acciones destructivas (Eliminar, Dar de baja, Descartar).
