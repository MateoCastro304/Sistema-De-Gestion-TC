# Castro Tornería — contexto del proyecto

Archivo de contexto permanente. Actualizarlo en cada cambio relevante (última actualización: 11/12/2026, versión 3.3: el prototipo quedó igual a la app real al cierre del Sprint 3).

## Qué es

Sistema interno de **Castro Tornería S.R.L.** (Córdoba, desde 1977). El estilo sigue la landing institucional de la empresa. Fuente de verdad del negocio: Casos de Uso, ERS y Modelo de Dominio V1.1 (en `uploads/`).

- Sprint 1 (cerrado): Proveedores, Encargados, Fábricas y Rubros.
- Sprint 2 (cerrado): sesión y roles, Empleados, Usuarios, Tipos de proceso, Materiales y Solicitudes de cotización.
- Sprint 3: Registrar solicitud (HU-13, rehecha), Registrar cotización (HU-14), Ítem de cotización (HU-14.1), Condiciones comerciales (HU-14.3), Consultar cotizaciones (HU-15), Cambiar contraseña (HU-54) y cambios en Fábricas (código, condición de pago, baja en cascada). Fuente: historias en `docs/sprint-3/`, máquinas de estado `docs/sprint-3/06-maquinas-de-estado.md`, permisos `docs/Matriz de permisos.md`. Supuestos: `docs/Supuestos Sprint 3.md`.

## Versión 3.3 — igual a la app (11/12/2026)

El prototipo se alineó con la app React del repo (`frontend/`), pantalla por pantalla, para arrancar el próximo sprint desde lo que existe hoy. Lo que manda ahora es la app: si el prototipo y la app no coinciden en algo ya construido, gana la app.

- **Estilos de la app adentro del prototipo.** El `<helmet>` trae una copia de `frontend/src/styles/styles.css` y de `ToastProvider.css`. Las pantallas usan las mismas clases que la app (BEM: `page-header`, `card`, `form-field`, `toolbar`, `data-table`, `modal`, `item-steps`, `system-page`, `login__*`, `toast`, etc.), así que una pantalla nueva del prototipo se puede pasar a React copiando la estructura. Si cambia `styles.css` en la app, se vuelve a copiar en el `<helmet>`.
- **Escritorio a 0,8.** Igual que la app (`html { zoom: .8 }` desde 901 px). El corte a celular es **900 px** (antes 760).
- **Tablas** dentro del `.dc.html` con `<sc-raw-table>`, `<sc-raw-tr>`, `<sc-raw-td>`… (con `<table>` común el navegador saca los `<sc-for>` de la tabla).
- **Pantallas copiadas de la app:** ingreso, menú lateral y migas, menú de usuario, cambiar contraseña, paneles (Clientes, Gestión, Administración), todos los listados (encabezado con foto, buscador, filtros, selección múltiple, tarjetas, paginado de **20** por página), altas, detalles y edición de Proveedores, Encargados, Fábricas, Rubros, Tipos de proceso, Materiales, Empleados y Usuarios, todos los modales, Registrar solicitud, Cotizar (datos generales), Borrador, Condiciones comerciales, Ítem (7 pasos visibles), 404, Error, Acceso denegado, inicio sin módulos y avisos (toasts).
- **Pantallas que siguen siendo solo del prototipo** (todavía no están en la app; quedan como estaban): Consultar cotizaciones (HU-15), detalle de la solicitud, detalle de la cotización en solo lectura y emitir.
- **Datos:** siguen siendo los de ejemplo del prototipo (`semilla()`), no los mocks de la app.

Reglas que cambiaron para seguir a la app:

- Proveedor: **un solo tipo** por proveedor y campo **Observación**. Mensajes de error como la app (razón social obligatoria y única, CUIT XX-XXXXXXXX-X único, teléfono de 8 a 15 dígitos, email válido). El listado filtra por tipo.
- Encargado: sin WhatsApp ni observaciones; apellido opcional; tiene que tener al menos un medio de contacto (mail o teléfono). El listado muestra solo los activos.
- Fábrica: sin «+ Nuevo rubro» dentro del formulario; la baja pide **Motivo de la baja** (opcional).
- Rubro: la acción es «Dar de baja».
- Tipo de proceso: el tipo de cambio ocupa todo el ancho; los precios sin el sufijo «por hora».
- Usuario: el detalle no tiene acciones.
- Registrar solicitud: sin «+ Nuevo cliente»; documentación con el componente de archivos de la app; la confirmación no muestra el número (se asigna al registrar).
- Ítem: tipos de ítem, solo «Pieza individual». Los pasos se ven como en la app: Tipo, pieza y cantidad · Material · Procesos propios · Tercerizados · Pintura · Repuestos · Costos. El plano del ítem va arriba en el primer paso y en la columna derecha (debajo del costo) en los demás.

### Revisión final contra la app (13/12/2026)

Se recorrió la app y el prototipo pantalla por pantalla, modal por modal, en escritorio y en celular, comparando textos, títulos y estructura de clases de cada vista. Lo que se ajustó en esta pasada:

- **Visor de archivos** como el `FileViewerModal` de la app: PDF por páginas con zoom, imagen con zoom y **modelo 3D** con three.js (`assets/visor-3d.js`, armado desde three.js, y el modelo de ejemplo en `assets/modelo-camisa.js`). Estados de archivo como la app: *Procesando…* (pasa a listo a los 6 s), *sin vista previa* y listo; miniaturas en `assets/thumb-*.png` y páginas en `assets/visor-*.png`.
- **Ítem**: los 7 pasos y la búsqueda de pieza con el mismo marcado de la app (opciones, revisiones, pieza nueva, pieza bloqueada, sugerencias de material, pintura, totales de costos).
- **Modales**: tamaños, íconos, botones y textos de cada uno (Cerrar sesión, Cambiar contraseña, Registrar empleado, Nueva fábrica, Dar de baja, Eliminar, Emitir / No se puede emitir, Datos generales, Antes de confirmar el ítem, Cancelar ítem, Salir sin guardar, Confirmar condiciones, Confirmar solicitud, Nuevo proveedor/tipo de proceso rápidos). Escape cierra el modal y el cajón del menú en celular. El primer campo recibe el foco donde la app usa `autoFocus`.
- **Validaciones y avisos** iguales a la app: CUIT con dígito verificador, nombres y CUIT únicos, reactivación de fábrica dada de baja por CUIT, contraseña de 8 a 72 caracteres, mensajes y toasts con el texto exacto; el foco va al primer campo con error.
- **Listados**: estados vacíos y "sin resultados" con los textos de la app, encabezados centrados, casillas de selección, listas desplegables con el marcado `select__list` de la app.
- **Condiciones comerciales**: botón «Quitar» en el descuento general, en cada descuento por ítem y en la seña cuando tienen valor.
- **Navegación**: el menú lateral y las migas no piden confirmación al salir de una pantalla con datos sin guardar (la app no lo hace); sí la piden «Cancelar» / «Salir» de cada pantalla y «Cerrar sesión», como en la app.
- **Celular**: las grillas mantienen sus columnas (`card__grid--2/3`) y es el CSS de la app el que las apila.
- **Datos de ejemplo** sumados para cubrir lo que muestra la app: borradores COT-113-1 y COT-112-1, piezas P-450 rev. A/B (con variante), unidad del material (m para caños y cilindros huecos, kg el resto).

Diferencias que quedan a propósito: los datos de ejemplo son los del prototipo (más encargados, fábricas y proveedores que los mocks de la app), la fecha fija en 20/11/2026, las pantallas que la app todavía no tiene (Consultar cotizaciones y detalles) y la barra "Prototipo". Las listas desplegables de los filtros son un `<select>` nativo con el mismo aspecto que el botón de la app.

## Versión 4.0 — Sprint 4 (13/12/2026)

Se agregaron las HU del DTC Sprint 4 sobre la base de la 3.3. Las pantallas nuevas usan las clases de la app; las piezas que la app todavía no tiene están en el bloque «Sprint 4 (prototipo)» al final del `<helmet>` (`filters`, `stat-card`, `status-badge`, `history-list`, `report-sheet`, `notice-warn`, `item-history`), para pasarlas a `styles.css` con el mismo nombre.

- **CU-15 Consultar cotizaciones**: el listado pasó a la estructura de la app (PageHero, toolbar y tabla como Solicitudes). Filtros: encargado cliente, fábrica, N.º de plano o código interno (parcial, sin mayúsculas, espacios ni guiones, todas las revisiones), estado, responsable, descripción (buscador) y fecha de solicitud desde/hasta (inclusivas; rango invertido marca el campo y no busca). Columnas: número, fecha, cliente, estado, responsable, moneda, precio final, vencimiento. El ERP ve el detalle sin «Retomar».
- **CU-67 Consultar solicitudes**: para el EC, «Sólo las asignadas a mí» activado por defecto (*a confirmar*) y la etiqueta «Ofertas vencidas» cuando todas las cotizaciones están vencidas hace más de 5 días (`AVISO_VENCIDAS_DIAS`, *a confirmar*). Detalle con la estructura de la app: Datos, Documentación agrupada (PDF, planos, fotos, 3D), Cotizaciones (número, estado, responsable, ítems, precio final, vencimiento) e Historial. Acciones: EC «Cotizar»/«Nueva cotización» y «Desestimar»; ERP «Modificar» (a futuro); Concretada y Desestimada sin acciones.
- **CU-62 Desestimar solicitud**: modal con motivo obligatorio; lista los borradores que se eliminan (y sus piezas huérfanas) y las vencidas que se conservan. Si hay cotizaciones vigentes o adjudicadas muestra «No se puede desestimar» con cuáles. Queda fecha, hora, usuario y motivo en el banner y en el historial.
- **CU-14.2 Componentes de conjunto**: el tipo de ítem ofrece Pieza individual, Conjunto y Reparación. Conjunto y Reparación suman el paso «Componentes» después del primero. Cada componente se carga con la misma carga de ítems (pieza, **cantidad por conjunto**, costos), sin cantidad ni plazo propios, y puede ser a su vez un conjunto. Cantidad efectiva = por conjunto × cantidad del padre; costo = lote + efectiva × por unidad; el conjunto suma sus componentes en todos los niveles (ejemplo de la HU en COT-124-1: 39.000, unitario 13.000). Cambiar cantidades avisa revisar costos de lote. El material es opcional en conjuntos y reparaciones. Los componentes no tienen precio ni descuento propio.
- **CU-16 Historial de la pieza**: botón «Consultar historial» en la carga del ítem cuando hay plano o código. Agrupa por pieza (revisión y variante), sólo cotizaciones emitidas de la misma fábrica, con fecha, cotización, adjudicado, dólar, desvío (sólo si el trabajo terminó) y observaciones; «Ver detalle», «Hoja de ruta» si hubo OT y «Usar como base». Ejemplo: P-450 en COT-121-1.
- **CU-17 Usar como base**: copia material, procesos, tercerizados, pintura, repuestos y componentes tal como se cotizaron; no copia cantidad ni plazo; la pieza sigue siendo la del ítem nuevo. Avisos: importes a revisar, costos de lote, moneda distinta y proveedores dados de baja (COT-98-2 usa uno dado de baja). «Quitar la base» deja el ítem sin precarga.
- **CU-20 Informe de cotización**: «Generar informe» (EC) en cotizaciones emitidas. Opciones: componentes (no mostrar, descripción sin precio, con precio) y descuentos (discriminados o incluidos; «incluidos» no se puede con «con precio»). La vista previa reproduce el PDF con logo, datos del cliente, ítems, descuentos, precio final, seña y observaciones; nunca costos internos. Ejemplo de la HU: COT-125-1 (87.300 + 48.500 = 135.800, seña 40.740); con conjunto: COT-109-1.
- **CU-23 Orden de compra**: «Registrar orden de compra» (ERP) en cotizaciones Cotizado vigentes. Formal (número, fecha y documento PDF/XLSX/JPG/PNG ≤ 50 MB) o informal (referencia OCI-COT-x-n). Ítems de primer nivel con precio pactado precargado (descuentos incluidos); ajustar un precio obliga a observaciones. Resumen y confirmación; crea una OT por ítem (Pendiente de compra de material si el ítem o algún componente tiene material, si no Pendiente de construcción), con entrega = fecha de la OC + plazo en días hábiles. La cotización pasa a Adjudicado o Adjudicado parcial y el detalle muestra la OC y sus OT. Si el vencimiento pasó sin control diario, avisa que está vencida.
- **CU-19 Consultar órdenes de trabajo**: nuevo grupo «Taller» en el menú (Jefe de Taller y Encargado de Recepción). Indicadores clickeables (por comprar material, por construir, en construcción, demorados), filtro por estado (por defecto sin facturadas ni canceladas), descripción y orden. Detalle sin precios: datos, hoja de ruta, plano y archivos, historial; las acciones de los CU del Sprint 5 aparecen como «A futuro».
- **CU-22 y CU-29 controles diarios**: la barra "Prototipo" tiene **Fecha · Avanzar un día**, que corre el vencimiento de ofertas (Cotizado → Vencido, registrado por «Sistema») y marca las OT demoradas. «Reiniciar datos» vuelve al 20/11/2026.
- **Simular › Falla al guardar**: desestimar, registrar la OC y generar el informe fallan sin cambiar nada y permiten reintentar.
- **Simular › Control diario apagado**: al avanzar el día no corre el control; sirve para ver una oferta vencida que todavía figura Cotizado (CU-23 esc. 17) y el control omitido (CU-22 esc. 10, CU-29 esc. 8).
- **«Sólo las asignadas a mí»** arranca activado sólo si el EC tiene solicitudes asignadas (si no, arranca con todas).
- **Legibilidad (14/12/2026)**: en Solicitudes, Cotizaciones y Órdenes de trabajo (listados y detalles, orden de compra e historial de la pieza) el `.main` lleva la clase `main--legible`: textos de tabla a 15,5 px casi negros, rótulos a 12,5 px y grises mucho más oscuros (`--rp-texto: #1d2330`, `--rp-texto-sec: #3a404b`). El listado de Solicitudes queda con las columnas Solicitud, Cliente, Descripción (destacada en negrita), Asignada a, Estado y Fecha al final; sin Adjuntos ni N.º de pedido (el pedido se sigue pudiendo buscar). El de Cotizaciones queda igual de ordenado: Cotización, Cliente, Descripción (la de la solicitud, destacada), Responsable, Vencimiento, Estado y Fecha de solicitud al final; sin Moneda ni Precio final (se ven en el detalle). Las reglas están al final del bloque «Sprint 4 (prototipo)».
- **Revisión (13/12/2026)**: se recorrieron con pruebas automáticas los escenarios de las 11 HU (más de 200 verificaciones, todas OK) y las pantallas nuevas en escritorio y celular. Se agregó `.detail-main, .detail-aside { min-width: 0; }` para que una tabla ancha scrollee dentro de su tarjeta en celular (conviene llevarlo también a `styles.css` de la app).
- **Datos nuevos**: solicitudes 98, 101 a 104, 106, 108, 109, 124 y 125 con sus cotizaciones, órdenes de compra y 10 OT en todos los estados (OT-0031 a OT-0050), piezas pz11–pz22, historial de estados en cada cotización.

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
- Celular (≤ 900px, como la app): barra con logo, avatar y botón de menú; el menú lateral sale como cajón. Listados en tarjetas, formularios a una columna.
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
- Proveedor: un tipo por registro (Material, Tercerizado, Repuesto o Pintura), como la app; al editar, el tipo no se modifica. Baja física, individual o múltiple, "no se puede deshacer".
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
- Solicitud (HU-13): número `COT-123` (correlativo, se calcula al confirmar). Encargado cliente = encargado activo de fábrica activa (sin «+ Nuevo cliente», como la app). Fecha (hoy, editable, no futura), N.º de pedido opcional, descripción obligatoria, **Encargado de Cotización asignado** (usuarios activos con rol EC; si no hay, alerta y no se puede registrar). Documentación **opcional**. Se registra en **Pendiente**, sin crear cotizaciones. Cancelar o salir por el menú con datos → confirmación.
- Estado de la solicitud **derivado** de sus cotizaciones (`estadoSol`): Pendiente (sin cotizaciones), En cotización, Concretada (todas finales y ≥ 1 adjudicada), Desestimada (`desest`).
- Cotización (HU-14): «Cotizar» / «Nueva cotización» desde el detalle de la solicitud (solo EC y solicitud abierta). Datos generales: moneda (no se cambia después), valor del dólar (propuesto por la API o vacío), validez en días hábiles (parámetro 7), observaciones; a la vista los datos y documentos de la solicitud y el aviso si no tiene pedido ni documentación. Crea `COT-123-n` en **Borrador** con el usuario como responsable (`sol.ultN` asegura que un número eliminado no se reutiliza). Borrador: ítems con acumulado y desglose, «Editar datos generales» (moneda bloqueada), eliminar ítem, «Eliminar borrador» (si es el único, la solicitud vuelve a Pendiente), «Salir». **Emitir**: requiere ≥ 1 ítem y condición de pago; resumen con «Volver a los ítems», «Condiciones comerciales» y «Confirmar emisión»; registra fecha de cotización = hoy y vencimiento = hoy + validez en días hábiles (lunes a viernes, feriados cuentan) → **Cotizado**.
- Ítem (HU-14.1), 7 pasos visibles (internamente `PASOS` sigue separando tipo, pieza y cantidad): tipo (solo pieza individual) y archivos de la solicitud; pieza (por plano + revisión, comparando sin mayúsculas/espacios/guiones y solo en la fábrica de la solicitud: existente con cantidad de cotizaciones **emitidas**, revisión nueva, variante nueva con diferencia obligatoria, o sin plano con código `OXY-0001` correlativo por fábrica); cantidad y plazo (enteros > 0); material (uno, obligatorio, precio por kg o por metro en caño/cilindro hueco); procesos propios (costo hora propuesto del catálogo en la moneda, editable solo para la cotización); tercerizados; pintura; repuestos; costos y confirmar. La consulta obligatoria de tercerizaciones es una confirmación (modal) al pasar de Repuestos a Costos: «Sí, falta cargar» vuelve a Tercerizados; también se pide si se intenta ir a Costos o confirmar sin haberla respondido. Altas en línea de material, proveedor y tipo de proceso. Al editar, tipo y pieza bloqueados y aviso al cambiar la cantidad. Eliminar un ítem elimina la pieza si no figura en otro ítem.
- Cálculo (`costosItem`, `precioDe`, `calcCot`): costo total = lote (material + tercerizados + insumo de pintura) + cantidad × por unidad (procesos + pintado + repuestos); precio unitario = costo ÷ cantidad a 2 decimales; total = unitario × cantidad. Con condiciones: primero descuento general, después el del ítem; precio final = suma de totales; seña = final × %.
- Condiciones (HU-14.3): condición de pago sugerida de la fábrica (obligatoria), descuento general y por ítem con motivo obligatorio, seña; porcentajes > 0 y < 100 (0,01 a 99,99); vista previa en vivo; se registran al confirmar el resumen. No disponibles sin ítems.
- Consultar cotizaciones (HU-15): menú Cotizaciones (ERP y EC). Filtros: cliente, fábrica, N.º de plano o código interno (parcial), estado, responsable, descripción (buscador), fecha de solicitud desde/hasta (inclusive; rango invertido → error y sin búsqueda). Orden: fecha de solicitud descendente. Detalle en solo lectura con desglose por ítem; «Retomar» solo en Borrador, solo EC y solo desde el detalle de la cotización (en el detalle de la solicitud cada cotización tiene únicamente «Ver»). El resumen azul de la cotización tiene solo «Emitir cotización»; la confirmación de emisión tiene «Volver» y «Confirmar emisión».
- Cambiar contraseña (HU-54): modal desde el menú de usuario; confirmación distinta se avisa en el cliente; contraseña actual incorrecta; política mínimo 8 caracteres y un número; tiene que ser distinta de la actual. La anterior deja de servir para ingresar.

Datos de ejemplo del Sprint 3: solicitudes COT-114 a COT-123 (Pendiente: 123, 122 sin pedido ni archivos, 114; En cotización: 121, 120, 117, 116; Concretada: 119, 118; Desestimada: 115). Cotizaciones: COT-121-1 y COT-120-2 Borrador (fpaz), COT-116-1 Borrador sin ítems (dcastro), COT-120-1 Cotizado (dcastro), COT-117-1 Vencido, COT-119-1 Adjudicado (USD), COT-118-1 Adjudicado parcial. Piezas de OxyCAM: P-450 rev. A (1 cotización), P-450 rev. B (2), P-4501 (solo en borrador → 0), OXY-0001 y OXY-0002 sin plano, OXY-PL-210 rev. C. Fábrica dada de baja: Tornería Del Valle (TDV) con su encargado.

## Etiqueta "A futuro" (se ve, todavía no funciona)

Modificar y Dar de baja usuario (CU-06, CU-08), ítems Conjunto y Reparación (CU-14.2), Modificar una cotización emitida (CU-18), Generar y enviar informe (CU-20, CU-21), Registrar orden de compra (CU-23) y Desestimar solicitud (CU-62). Historial de cotizaciones de una pieza y cotizar a partir de una anterior (CU-16, CU-17) no se muestran.

## Estilo

Desde la versión 3.3 los colores, tipografía y medidas salen del `styles.css` de la app (variables `--rp-*`). Lo de abajo queda como referencia.


Montserrat. Marino `#172645` (menú, títulos), botón `#0f3483`, acento `#3b5998`, suave `#eef1f7`, texto `#555b66`, fondo `#fcfcfc`, peligro `#b3261e`, verde `#1f7a45`/`#e6f4ec`. Títulos en mayúsculas 800 con línea de 50×3px. Menú lateral azul con muesca en el ítem activo, colapsable y agrupado. Íconos de trazo 20×20 en `IC` (solicitud, cotización `IC.cot`, material, tipo de proceso, empleado, usuario, rol, archivos por tipo). Fotos del taller en `assets/`.

## Estados (chips)

Cotización: Borrador (ámbar), Cotizado (azul), Vencido (gris), Adjudicado y Adjudicado parcial (verde). Solicitud: Pendiente (ámbar), En cotización (azul), Concretada (verde), Desestimada (gris). Colores en `EST_COT` y `EST_SOL`.

## Controles (ajustes posteriores al Sprint 3)

- Desplegables: todos los `<select>` (y los combos `input[data-dl]` con `<datalist>`) usan la lista propia del prototipo (`selMontar`, `selAbrir`, `comboAbrir`): fondo blanco, fila marcada con franja azul, ✓ en la opción elegida, teclado (Enter/espacio abre, flechas, Escape). El texto de ayuda de un select («Elegí…») es una opción oculta. Estilo del campo cerrado en el `<style>` del encabezado.
- Modales: alto máximo con scroll propio y fondo fijo mientras están abiertos (`componentDidUpdate` bloquea el scroll del documento). El botón de cancelar acepta `onCancel`.
- Pantallas con resumen a la derecha (cotizar, cotización, ítem, condiciones): el resumen baja debajo del contenido cuando no hay ancho; los campos de la carga del ítem pasan a una columna.
- «Cancelar» es siempre el botón secundario gris claro; el rojo queda para confirmar acciones destructivas (Eliminar, Dar de baja, Descartar).

### Ajustes (14/12/2026)
- **Consultar historial (CU-16)**: está en la misma fila que N.º de plano y Revisión (inputs más chicos). Es un botón azul primario que se ve siempre y queda deshabilitado hasta que se escribe el plano (o se elige la pieza sin plano). Abajo aparece la línea «Historial: N cotizaciones emitidas de X en Fábrica». Para probarlo: P-450 u OXY-0001 en una cotización de OxyCAM (ej. COT-121-1).
- **Listados de Solicitudes, Cotizaciones y Órdenes de trabajo**: vuelven al formato anterior del prototipo (N.º en azul fuerte, cliente en negrita con la fábrica abajo, descripción destacada, estado en color y botón VER por fila). Se mantiene el orden de columnas pedido (Estado penúltima, Fecha al final).
- **Componentes de conjunto (CU-14.2)**: «Agregar componente» ya no saca al usuario del paso 2. La barra de pasos de arriba sigue en «Componentes» y el componente se carga adentro, en un recuadro propio («Agregando un componente a «X»»), con la ruta, los componentes que ya están y sus propios sub-pasos (pieza y cantidad por conjunto, material, procesos, tercerizados, pintura, repuestos, costos). Botones: «Cancelar componente» y «Agregar al conjunto» / «Guardar componente».
- **Historial de pieza**: cada fila tiene «Ver» (abre la cotización), «Hoja de ruta» y «Usar como base», todos en una línea. La hoja de ruta queda **a futuro**: el botón se ve (punteado, gris), pero sólo avisa que se incorpora más adelante.
- **Ítem basado en una cotización (CU-17)**: aviso verde grande «Usando como base COT-xx · ítem n · pieza» con «Quitar la base», en todos los pasos; en los pasos de costos además aparece la etiqueta «Precargado de COT-xx» junto al número de paso.
- **Pasos del componente**: se muestran como pestañas con subrayado azul oscuro (estilo Jira), distintas de los pasos del ítem de arriba.
- **Pestañas del componente**: sin barra de scroll; letra más grande (15 px); si no entran en una línea, pasan a la siguiente.
- **Desglose del ítem** (detalle de cotización): era ilegible porque usaba los colores de la tarjeta oscura sobre fondo blanco. Ahora es una tabla clara con Costo total, Precio unitario y Precio total destacado.
- **Filtros de Cotizaciones**: «N.º de plano o código interno» pasó a «Plano o código» y los campos se alinean abajo; ninguno queda más bajo que los demás.

## V5.0 · Sprint 5 (29/12/2026)

HU del sprint «DTC Sprint 5» en Jira: DTC-9 CU-21, DTC-12 CU-25, DTC-13 CU-26, DTC-14 CU-27, DTC-21 CU-28, DTC-16 CU-30, DTC-23 CU-31, DTC-200 CU-46 y DTC-202 CU-48. Lo anterior no se tocó, salvo que el detalle de la orden de trabajo ahora muestra la hoja de ruta real (desde En construcción), las compras, las entregas y los desvíos.

- **Pantallas nuevas**: «Compras de material», «Recepción de material», «Modificar hoja de ruta», «Finalizar trabajo» y «Registrar entrega» (misma estructura: tarjetas a la izquierda y resumen oscuro con las acciones a la derecha). Inicio de construcción, envío del informe y confirmaciones son ventanas.
- **Permisos**: CU-25 a CU-30 sólo Jefe de Taller; CU-31 sólo Encargado de Recepción; CU-21 sólo Encargado de Cotización; CU-46/48 sólo Administrador del Sistema. En el detalle de la OT el Jefe de Taller no ve importes (CU-19 esc. 11); el precio cotizado del material lo ve al registrar la compra (CU-25 esc. 15) y los desvíos con importe, al finalizar (CU-30 esc. 6).
- **Datos de ejemplo**: solicitud COT-105 y cotización COT-105-1 adjudicada (2 reductores; eje con 43,16 kg de SAE 1045 Ø 50 mm por $ 172.640, torneado 2 h por unidad, tratamiento térmico cotizado $ 30.000 y contratado $ 32.000; arenado sin contratar), con su OT-0051 en Pendiente de compra y tres envíos del informe. Las OT que ya estaban avanzadas toman sus compras y su hoja de ruta de lo cotizado.
- **Desvíos** (contra lo cotizado y con el costo hora cotizado): horas = real − cotizado; material = cantidad utilizada − cotizada y costo de compra − costo cotizado; tercerizado = contratado − cotizado (sin contratación queda parcial); procesos no planificados al precio hora vigente del catálogo (en dólares, con el dólar de la cotización).
- **A futuro** (otros sprints, se ve el botón con aviso): calculadora de material (CU-69), contratación de tercerizados (CU-63) y facturación (CU-32).
- **Listado de Solicitudes**: se incorporó el rediseño hecho en el canvas (fila desplegable con las cotizaciones de cada solicitud y «Cotizar» si no tiene).
- **Ajustes del recorrido (29/12)**: en «Compras de material», el formulario de la compra ocupa todo el ancho, debajo de las tablas y del resumen de la derecha; «Largo total» es numérico y no admite negativos ni cero; después de registrar o corregir una compra se queda en «Compras de material».
- **Modificar hoja de ruta (CU-28)**: cada proceso es una tarjeta con su pieza, proceso, horas, cotizado y una descripción a todo el ancho. El orden se cambia arrastrando desde el ícono ⠿ (sin flechas): mientras se arrastra, los demás procesos se corren con una animación y el que se mueve queda punteado donde va a caer; si se suelta afuera, vuelve al orden anterior. Los componentes aparecen como «Eje de reductor (componente)». La ventana de confirmación es más ancha y tiene más espacio.
- **Finalizar trabajo (CU-30)**: cada proceso es una ficha con sus datos (pieza, planificado, cotizado) y los campos responsable, horas reales, «No se hizo» y observaciones, que se acomodan al ancho (sin scroll horizontal). Al marcar «No se hizo», responsable y horas quedan grises y bloqueados, y las observaciones pasan a ser obligatorias. Procesos no planificados, material, pintura y repuestos, y tercerizados ocupan todo el ancho, debajo del resumen.
- **Registrar entrega (CU-31)**: la tabla de órdenes del remito ocupa todo el ancho y, si no hay otras órdenes Finalizado de la misma fábrica, lo avisa.

## Ajustes del 30/12 (revisión con Facundo)
- **CU-21 envío del informe:** el asunto es editable y obligatorio; por defecto es el n.º de pedido de la solicitud.
- **CU-25 compra de material:** se quitó el campo «Largo total» (era para la calculadora CU-69, que no se hace por ahora).
- **Detalle de la OT:** el título muestra el número de OT y, al lado y en grande, el nombre de la pieza o del conjunto.
- **CU-26 recepción:** el modal de confirmación pide la fecha de recepción (propone hoy; no puede ser futura ni anterior a la última compra). Si es anterior a hoy, queda una nota en el historial; la fecha se ve en Compras de material («Recibido dd/mm/aaaa»).
- **CU-28 modificar hoja de ruta:** «Quitar» ya no borra: el proceso pasa a «Procesos quitados» (en gris, sin tachar) y se puede volver a agregar con sus datos. Se agregó la «Observación inicial».
- **Hoja de ruta impresa:** ahora sigue el diseño «Hoja de ruta · Diseño 1» (A4 apaisada): denominación, cliente, plano/rev., material, observación inicial, cantidad inicial/realizada, tabla Fecha · Proceso · Responsable · Observaciones · Hs inicio · Hs final · Hs totales, Hs total, Retrabajos Sí/No y Motivo del retraso.
- **CU-30 finalización:** se cargan los mismos campos de la hoja: por proceso Fecha (oblig.), Responsable, Hs inicio y Hs final (opcionales; con las dos se calculan las Hs totales), Hs totales y Observaciones; y la tarjeta «Cierre de la hoja de ruta» con Cantidad realizada (oblig., no supera la inicial), Retrabajos (oblig.) y Motivo del retraso (oblig. si la orden pasó la fecha de entrega o está demorada). Queda en el historial.
- **Errores en tablas:** el mensaje va debajo del input sin moverlo.
- **CU-46/CU-48 revisados contra las HU de Jira:** sin cambios → «No hay cambios para guardar»; largos máximos; la baja pide motivo obligatorio y registra fecha y quién; muestra el usuario con sus roles, avisa solicitudes abiertas asignadas (reasignar con CU-68); rechaza si es el único Administrador del Sistema activo; si falla, nada cambia y se puede reintentar.
- **Textos:** en todo el prototipo «Dar de baja» pasó a «Eliminar» (y «dado de baja» a «eliminado»); sigue siendo una baja lógica.
- **Canvas:** otra persona había sacado las filas desplegables de Solicitudes; se respetó ese cambio.
- **Hoja de ruta completada:** en las OT Finalizadas, Entregadas o Facturadas el detalle ofrece «Hoja de ruta completada»: la misma hoja (Diseño 1) con lo registrado al finalizar (fechas, responsables, observaciones, horas, Hs total, cantidad realizada, retrabajos y motivo del retraso), para ver, imprimir o descargar en PDF. Mientras está En construcción se sigue imprimiendo en blanco para completarla a mano.
