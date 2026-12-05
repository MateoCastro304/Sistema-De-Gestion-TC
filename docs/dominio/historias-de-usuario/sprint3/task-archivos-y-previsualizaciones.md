# Task — Archivos y previsualizaciones (CU-13, CU-14.1)

**Jira:** DTC-245 · **Sprint:** 3

Tarea técnica que reúne todo el manejo de la documentación de las solicitudes:
cómo se sube, cómo se preparan sus vistas previas, cómo se ve, se imprime y se
descarga, y quién puede hacerlo. La usan HU-13 (registrar la solicitud con su
documentación) y HU-14.1 (vincular archivos a un ítem y verlos durante la
carga). El contrato de la API está en
[`API_CONTRACT_SPRINT_3.md`](../../../api-contract/API_CONTRACT_SPRINT_3.md),
sección 3.15, y las decisiones, en su sección 8 (D-57 a D-59 y D-83 a D-93).

## Contexto

- Los clientes envían, junto con cada solicitud de cotización, el PDF del pedido,
  planos, fotos de la pieza patrón y modelos 3D.
- El Encargado de Recepción adjunta esos archivos al registrar la solicitud
  (HU-13).
- Al cotizar un ítem, el Encargado de Cotización vincula uno o más de esos
  archivos al ítem, sin archivo principal (HU-14.1, RN47).
- En los pasos de carga del ítem, cada archivo vinculado se muestra como
  miniatura en "Plano del ítem". Al tocarla se abre una ventana con la vista
  previa grande y las opciones "Descargar original" e "Imprimir"; si el archivo es
  3D, también "Restablecer vista".
- Stack: frontend SPA React, backend NestJS, base PostgreSQL y almacenamiento de
  archivos en S3. La cola de tareas y el worker están pendientes de un ADR (ver
  "Pendientes").

## Principio

**El backend prepara todo cuando se sube el archivo.** El frontend nunca
convierte formatos: solo muestra versiones ya listas para la web. **La descarga
siempre entrega el archivo original**, nunca el convertido.

## Formatos admitidos

| Grupo en la solicitud | `DocumentType`  | Extensiones                                          | Cantidad por solicitud |
| --------------------- | --------------- | ---------------------------------------------------- | ---------------------- |
| PDF de la solicitud   | `REQUEST_PDF`   | `pdf`                                                | 0 o 1                  |
| Planos                | `DRAWING`       | `pdf`, `dwg`, `dxf`                                  | 0 o más                |
| Fotos de pieza patrón | `PATTERN_PHOTO` | `jpg`, `jpeg`, `png`                                 | 0 o más                |
| Diseños 3D            | `MODEL_3D`      | `step`, `stp`, `iges`, `igs`, `sldprt`, `stl`, `obj` | 0 o más                |

- Hasta **50 MB** por archivo (RNF07). Sin tope de cantidad por solicitud.
- La extensión se compara sin distinguir mayúsculas.
- Cada archivo tiene una **categoría de vista** que sale de su extensión: 2D
  (`pdf`, `dwg`, `dxf`), 3D (`step`, `stp`, `iges`, `igs`, `sldprt`, `stl`,
  `obj`) o imagen (`jpg`, `jpeg`, `png`).

## Flujo

### 1. Subida

1. El frontend pide permiso para subir el archivo: grupo, nombre, tipo MIME y
   tamaño (`POST /files`).
2. El backend valida la extensión según el grupo y el tamaño máximo, crea el
   registro del archivo en estado **procesando**, a nombre del usuario, y
   devuelve una URL firmada de subida (vence en 30 minutos).
3. El frontend sube el archivo **directo a S3**, sin pasar por la API.
4. El frontend confirma la subida (`POST /files/{fileId}/confirm`). El backend
   verifica que el original esté en S3 y que su tamaño coincida con el
   declarado, y encola la tarea de procesamiento.
5. Al registrar la solicitud (`POST /quotation-requests`), el frontend envía los
   identificadores de los archivos ya subidos. Desde ese momento los archivos
   pertenecen a la solicitud.

Mientras un archivo no pertenece a ninguna solicitud, está **suelto**: solo lo
ve y lo borra quien lo subió. "Quitar" un archivo del formulario o cancelar el
alta lo borra (`DELETE /files/{fileId}`); el backend elimina además los archivos
que sigan sueltos 24 horas después de creados.

### 2. Procesamiento en segundo plano

Un worker genera dos derivados por archivo y los guarda junto al original:

| Original                     | Miniatura                           | Vista para la web        |
| ---------------------------- | ----------------------------------- | ------------------------ |
| PDF                          | PNG de la primera página            | El mismo PDF             |
| DWG, DXF                     | PNG                                 | PDF generado del dibujo  |
| STEP, STP, IGES, IGS, SLDPRT | PNG renderizado (vista isométrica)  | GLB comprimido con Draco |
| STL, OBJ                     | PNG renderizado                     | GLB                      |
| JPG, JPEG, PNG               | PNG reducido                        | La misma imagen          |

- Al terminar, el estado pasa a **listo**.
- Si la conversión falla, pasa a **sin vista previa** y el error queda en el
  log del backend. El original se sigue pudiendo descargar.
- Los derivados no se regeneran. Un archivo no se modifica: si cambia, se sube
  como un archivo nuevo.
- Para los modelos 3D, el worker **puede** generar además un PDF imprimible con
  las vistas estándar (frente, lateral e isométrica).

### 3. API

| Endpoint                         | Para qué                                                                 |
| -------------------------------- | ------------------------------------------------------------------------ |
| `POST /files`                    | Pedir la subida: valida y devuelve la URL firmada                        |
| `POST /files/{fileId}/confirm`   | Confirmar la subida y encolar el procesamiento                           |
| `DELETE /files/{fileId}`         | Borrar un archivo suelto                                                 |
| `GET /files/{fileId}`            | Estado y miniatura (consulta periódica mientras procesa)                 |
| `GET /files/{fileId}/preview`    | URL firmada de la vista web y su formato (PDF, GLB o imagen)             |
| `GET /files/{fileId}/printable`  | URL firmada del PDF imprimible de un 3D, si existe                       |
| `GET /files/{fileId}/download`   | URL firmada del original. Queda en la auditoría                          |

Cada archivo, al pedir una solicitud o un ítem, viaja así:

```json
{
	"id": 412,
	"type": "MODEL_3D",
	"category": "THREE_D",
	"fileName": "P-4501 Camisa bomba.step",
	"extension": "step",
	"sizeBytes": 3993600,
	"status": "READY",
	"thumbnailUrl": "URL firmada, vence en 1 hora",
	"hasPrintable": false
}
```

`category` es `TWO_D`, `THREE_D` o `IMAGE`; `status`, `PROCESSING`, `READY` o
`NO_PREVIEW`; `thumbnailUrl` es `null` si el archivo no está listo.

### 4. Frontend

- **Miniatura:** se muestra directo desde `thumbnailUrl`.
  - Procesando: indicador de carga y consulta periódica de `GET /files/{fileId}`
    hasta que cambie el estado.
  - Sin vista previa: el ícono del tipo de archivo y solo la opción de
    descargar.
- **Ventana "Ver en grande":** recién al abrirla se pide la vista
  (`/preview`) y se cargan los visores con import dinámico (no van en el bundle
  inicial):
  - 2D: pdf.js, con zoom y cambio de páginas.
  - 3D: three.js con `GLTFLoader`, `DRACOLoader` y `OrbitControls`: girar
    arrastrando, acercar con la rueda y "Restablecer vista".
  - Imágenes: la imagen, con zoom.
- **Al cerrar la ventana:** liberar todos los recursos de three.js (geometrías,
  materiales, texturas y renderer) para no acumular memoria.
- **"Descargar original":** pedir `/download` y navegar a la URL devuelta.
- **"Imprimir":**
  - 2D: cargar el PDF de la vista en un iframe oculto y llamar a `print()`, para
    que salga a escala.
  - Imágenes: imprimir la imagen.
  - 3D: usar `/printable` si existe; si no, capturar la vista actual del visor
    como imagen e imprimirla.

## Requisitos no funcionales

- Las URLs firmadas vencen rápido y se piden cada vez; nunca se guardan en el
  frontend. Subida: 30 minutos. Miniatura, vista e imprimible: 1 hora. Descarga:
  5 minutos.
- El bucket de S3 permite CORS desde el origen del frontend y peticiones
  parciales (`Range`), que usan pdf.js y three.js.
- Control de permisos: un archivo de una solicitud lo ven y lo descargan los
  usuarios con acceso a las solicitudes y cotizaciones (Encargado de Recepción y
  Encargado de Cotización). Para cualquier otro usuario, el archivo no existe.
- Auditoría de cada descarga: usuario, archivo y fecha y hora. No se modifica ni
  se borra.
- El original se guarda y se descarga sin alterarse (RNF17): el hash del archivo
  subido coincide con el del descargado.
- Los textos de la interfaz van en español rioplatense: "Ver en grande",
  "Descargar original", "Imprimir", "Restablecer vista".

## Criterios de aceptación

### Escenario 1: Subida de un plano

- Dado que el ERP está registrando una solicitud,
- Cuando arrastra "EDA-PL-1043 Eje transmisión.dwg" al grupo "Planos",
- Entonces el frontend pide la subida, sube el archivo directo a S3 y confirma,
  - Y el archivo aparece en el formulario con un indicador de carga mientras se procesa,
  - Y al quedar listo muestra su miniatura.

### Escenario 2: Formato no permitido

- Dado que el ERP carga "plano.doc" en el grupo "Planos",
- Cuando el frontend pide la subida,
- Entonces el backend la rechaza con "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF.",
  - Y no se crea ningún registro,
  - Y el formulario conserva los demás datos y archivos.

### Escenario 3: Archivo de más de 50 MB

- Dado que el ERP carga un archivo de 60 MB,
- Cuando el frontend pide la subida,
- Entonces el backend la rechaza indicando el tamaño máximo de 50 MB por archivo,
  - Y el formulario conserva los demás datos y archivos.

### Escenario 4: Tamaño subido distinto del declarado

- Dado que el archivo subido a S3 no tiene el tamaño que se declaró al pedir la subida,
- Cuando el frontend confirma la subida,
- Entonces el backend lo rechaza y descarta el archivo.

### Escenario 5: Confirmar sin haber subido

- Dado que la subida a S3 no terminó,
- Cuando el frontend confirma la subida o registra la solicitud con ese archivo,
- Entonces el backend informa que el archivo todavía no se subió.

### Escenario 6: Quitar un archivo y cancelar

- Dado que el ERP subió tres archivos y todavía no registró la solicitud,
- Cuando quita uno, o cancela el alta,
- Entonces el frontend borra esos archivos,
  - Y los que hayan quedado sueltos se eliminan a las 24 horas,
  - Y ningún archivo suelto queda asociado a una solicitud.

### Escenario 7: La documentación de una solicitud no se borra

- Dado que un archivo ya pertenece a una solicitud registrada,
- Cuando se intenta borrarlo,
- Entonces el backend lo rechaza.

### Escenario 8: Vistas previas por formato

- Dado un archivo de cada formato admitido, ya procesado,
- Cuando se pide su vista,
- Entonces un PDF devuelve el mismo PDF; un DWG o un DXF, un PDF generado; un STEP, STP, IGES, IGS o SLDPRT, un GLB comprimido con Draco; un STL o un OBJ, un GLB; y una imagen, la misma imagen.

### Escenario 9: Conversión fallida

- Dado un archivo cuya conversión falla,
- Cuando el worker termina,
- Entonces el archivo queda en "sin vista previa" y el error queda registrado,
  - Y el frontend muestra el ícono del tipo de archivo con solo la opción de descargar,
  - Y "Descargar original" funciona.

### Escenario 10: Vista pedida mientras procesa

- Dado un archivo en "procesando",
- Cuando se pide su vista,
- Entonces el backend informa que la vista todavía no está lista,
  - Y el frontend sigue mostrando el indicador de carga.

### Escenario 11: Ver en grande un modelo 3D

- Dado que el EC vinculó "P-4501 Camisa bomba.step" a un ítem,
- Cuando toca su miniatura,
- Entonces se abre la ventana, se pide la vista y se carga el visor 3D con import dinámico,
  - Y el EC puede girar, acercar y "Restablecer vista",
  - Y al cerrar la ventana se liberan los recursos del visor.

### Escenario 12: Descargar el original

- Dado un DWG con su vista PDF ya generada,
- Cuando el usuario selecciona "Descargar original",
- Entonces descarga el DWG tal como se subió, con su nombre original, y no el PDF,
  - Y la descarga queda registrada con su usuario, el archivo y la fecha y hora.

### Escenario 13: Imprimir

- Dado un plano 2D abierto en la ventana,
- Cuando el usuario selecciona "Imprimir",
- Entonces se imprime el PDF de la vista a escala.
- Si es un modelo 3D con PDF imprimible, se imprime ese PDF; si no lo tiene, se imprime la vista actual del visor.

### Escenario 14: Acceso restringido

- Dado un usuario sin rol Encargado de Recepción ni Encargado de Cotización, o un archivo suelto subido por otro usuario,
- Cuando pide el archivo, su vista o su descarga,
- Entonces el backend responde como si el archivo no existiera.

### Escenario 15: Las URLs no se reutilizan

- Dado que el usuario abrió la vista de un archivo hace más de una hora,
- Cuando la vuelve a abrir,
- Entonces el frontend pide una URL nueva: no usa la anterior.

## Pendientes

- **Cola de tareas y worker:** son infraestructura nueva y requieren un ADR
  antes de implementarse, junto con la elección de los conversores (ODA File
  Converter o LibreDWG para DWG; OpenCascade, CadQuery o FreeCAD sin interfaz
  para STEP e IGES; gltf-transform con Draco para el GLB). Punto abierto P-09 del
  contrato.
- **SLDPRT:** es un formato propietario de SolidWorks y hay que confirmar con
  qué herramienta se convierte. Sin conversor, esos archivos quedan en "sin
  vista previa" y solo se descargan (P-10).
- **Plazos propuestos:** los vencimientos de las URLs y las 24 horas de los
  archivos sueltos están a validar por el equipo (P-06).
- **Foto de la pieza sin plano** (HU-14.1, escenario 11): pendiente de definir
  (P-02).

**Fuera de alcance:** el Jefe de Taller no tiene acceso a los archivos en este
sprint (lo tendrá con las órdenes de trabajo); avisos por websocket (se usa
consulta periódica); reemplazar un archivo ya adjunto; adjuntar archivos a una
solicitud ya registrada.
