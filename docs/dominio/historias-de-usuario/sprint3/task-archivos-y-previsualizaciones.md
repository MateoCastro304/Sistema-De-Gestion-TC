# Task — Archivos y previsualizaciones (CU-13, CU-14.1)

**Jira:** DTC-245 · **Sprint:** 3

Tarea técnica que reúne todo el manejo de la documentación de las solicitudes:
cómo se sube, cómo se preparan sus vistas previas, cómo se ve, se imprime y se
descarga, y quién puede hacerlo. La usan HU-13 (registrar la solicitud con su
documentación) y HU-14.1 (vincular archivos a un ítem y verlos durante la
carga). El contrato de la API está en
[`API_CONTRACT_SPRINT_3.md`](../../../api-contract/API_CONTRACT_SPRINT_3.md),
sección 3.15, y las decisiones, en su sección 8 (D-57 a D-59 y D-83 a D-95).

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
  archivos en S3. La cola de tareas y el conversor están definidos en
  [ADR-017](../../../decisiones/017-cola-y-conversor-de-vistas-previas.md).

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

**Todo archivo pertenece a una solicitud desde que se crea: no hay archivos sueltos.**

1. El ERP completa el formulario y elige los archivos. El frontend los valida
   (formato y 50 MB) y los guarda en memoria.
2. Al confirmar, el frontend registra la solicitud (`POST /quotation-requests`).
   Si el ERP cancela antes, no se registró nada ni se subió ningún archivo.
3. Por cada archivo, el frontend pide permiso para subirlo a esa solicitud:
   grupo, nombre, tipo MIME y tamaño (`POST /quotation-requests/{requestId}/documents`).
4. El backend valida la solicitud (que exista y esté abierta), la extensión según
   el grupo y el tamaño máximo; crea el registro del archivo, ya asociado a la
   solicitud, en estado **procesando**, y devuelve una URL firmada de subida
   (vence en 30 minutos).
5. El frontend sube el archivo **directo a S3**, sin pasar por la API.
6. El frontend confirma la subida
   (`POST /quotation-requests/{requestId}/documents/{fileId}/confirm`). El
   backend verifica que el original esté en S3 y que su tamaño coincida con el
   declarado, y encola la tarea de procesamiento. Desde ahí, el archivo aparece en
   la documentación de la solicitud.

Si la subida de un archivo falla, la solicitud ya está registrada: desde su
detalle se reintenta con los mismos pasos 3 a 6. Un registro cuya subida nunca se
confirmó no se muestra y el backend lo elimina 24 horas después de creado.

Los identificadores de los archivos son UUID.

### Archivo y pieza

Cuando el EC vincula un archivo a un ítem, el archivo queda asociado a la pieza
del ítem. Un archivo es de **una sola pieza**: si ya es de otra, no se puede
vincular. Así, los planos de una pieza a lo largo del tiempo, aunque hayan
llegado en solicitudes distintas, son los archivos asociados a ella. Cada ítem
conserva además qué archivos usó.

### 2. Procesamiento en segundo plano

Un worker genera dos derivados por archivo y los guarda junto al original:

| Original             | Miniatura                            | Vista para la web        |
| -------------------- | ------------------------------------ | ------------------------ |
| PDF                  | PNG de la primera página             | El mismo PDF             |
| DWG, DXF             | PNG                                  | PDF generado del dibujo  |
| STEP, STP, IGES, IGS | PNG renderizado (vista isométrica) ¹ | GLB comprimido con Draco |
| STL, OBJ             | PNG renderizado ¹                    | GLB                      |
| SLDPRT               | No tiene                             | No tiene                 |
| JPG, JPEG, PNG       | PNG reducido                         | La misma imagen          |

¹ Hasta 10 MB (10.485.760 bytes) inclusive se dibuja del modelo; por encima es una miniatura genérica, la
misma para todos.

- Al terminar, el estado pasa a **listo**.
- Si la conversión falla, pasa a **sin vista previa** y el error queda en el
  log del backend. El original se sigue pudiendo descargar.
- Un SLDPRT no tiene conversor: queda sin vista previa. Lo mismo un archivo que no entra en los límites de
  tiempo o memoria de la conversión, aunque esté dentro de los 50 MB.
- Los derivados no se regeneran. Un archivo no se modifica: si cambia, se sube
  como un archivo nuevo.
- Para los modelos 3D, el worker **puede** generar además un PDF imprimible con
  las vistas estándar (frente, lateral e isométrica).

### 3. API

| Endpoint | Para qué |
| --- | --- |
| `POST /quotation-requests/{requestId}/documents` | Pedir la subida: valida y devuelve la URL firmada |
| `POST /quotation-requests/{requestId}/documents/{fileId}/confirm` | Confirmar la subida y encolar el procesamiento |
| `GET /files/{fileId}` | Estado y miniatura (consulta periódica mientras procesa) |
| `GET /files/{fileId}/preview` | URL firmada de la vista web y su formato (PDF, GLB o imagen) |
| `GET /files/{fileId}/printable` | URL firmada del PDF imprimible de un 3D, si existe |
| `GET /files/{fileId}/download` | URL firmada del original. Queda en la auditoría |

Cada archivo, al pedir una solicitud o un ítem, viaja así:

```json
{
	"id": "c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12",
	"type": "MODEL_3D",
	"category": "THREE_D",
	"fileName": "P-4501 Camisa bomba.step",
	"extension": "step",
	"sizeBytes": 3993600,
	"status": "READY",
	"thumbnailUrl": "URL firmada, vence en 1 hora",
	"hasPrintable": false,
	"partId": 3
}
```

`category` es `TWO_D`, `THREE_D` o `IMAGE`; `status`, `PROCESSING`, `READY` o
`NO_PREVIEW`; `thumbnailUrl` es `null` si el archivo no está listo; `partId` es la pieza a la
que quedó asociado, o `null`.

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

- Dado que el ERP registró la solicitud COT-123 con el plano "EDA-PL-1043 Eje transmisión.dwg" elegido en el formulario,
- Cuando el frontend pide la subida para esa solicitud, sube el archivo directo a S3 y confirma,
- Entonces el archivo aparece en la documentación de COT-123 con un indicador de carga mientras se procesa,
  - Y al quedar listo muestra su miniatura.

### Escenario 2: Formato no permitido

- Dado que el ERP carga "plano.doc" en el grupo "Planos",
- Cuando el frontend lo valida o, si llega a pedir la subida, cuando la valida el backend,
- Entonces se rechaza con "El archivo «plano.doc» no tiene un formato permitido. Formatos admitidos: PDF, DWG o DXF.",
  - Y no se crea ningún registro,
  - Y el formulario conserva los demás datos y archivos.

### Escenario 3: Archivo de más de 50 MB

- Dado que el ERP carga un archivo de 60 MB,
- Cuando el frontend lo valida o, si llega a pedir la subida, cuando la valida el backend,
- Entonces se rechaza indicando el tamaño máximo de 50 MB por archivo,
  - Y el formulario conserva los demás datos y archivos.

### Escenario 4: Tamaño subido distinto del declarado

- Dado que el archivo subido a S3 no tiene el tamaño que se declaró al pedir la subida,
- Cuando el frontend confirma la subida,
- Entonces el backend lo rechaza y descarta el archivo.

### Escenario 5: Confirmar sin haber subido

- Dado que la subida a S3 no terminó,
- Cuando el frontend confirma la subida,
- Entonces el backend informa que el archivo todavía no se subió,
  - Y el archivo no aparece en la documentación de la solicitud.

### Escenario 6: Cancelar el alta

- Dado que el ERP cargó datos y eligió tres archivos,
- Cuando cancela antes de confirmar,
- Entonces no se registra la solicitud,
  - Y no se sube ni se guarda ningún archivo.

### Escenario 7: Subida que no se confirma

- Dado que el frontend pidió la subida de un archivo y nunca la confirmó,
- Cuando pasan 24 horas,
- Entonces el backend elimina ese registro,
  - Y el archivo nunca apareció en la documentación de la solicitud.

### Escenario 8: Reintentar una subida fallida

- Dado que la solicitud COT-123 se registró y la subida de uno de sus planos falló,
- Cuando el ERP la reintenta desde el detalle de la solicitud,
- Entonces el plano se sube con los mismos pasos y queda en la documentación de COT-123.

### Escenario 9: Archivo de otra pieza

- Dado que el plano "P-450 rev B Brida ciega.pdf" ya está asociado a la pieza P-450 rev. B,
- Cuando el EC intenta vincularlo a un ítem de otra pieza,
- Entonces el backend lo rechaza,
  - Y si lo vincula a otro ítem de la misma pieza, se acepta.

### Escenario 10: Vistas previas por formato

- Dado un archivo de cada formato admitido, ya procesado,
- Cuando se pide su vista,
- Entonces un PDF devuelve el mismo PDF; un DWG o un DXF, un PDF generado; un STEP, STP, IGES o IGS, un GLB comprimido con Draco; un STL o un OBJ, un GLB; y una imagen, la misma imagen. Un SLDPRT queda sin vista previa.

### Escenario 11: Conversión fallida

- Dado un archivo cuya conversión falla,
- Cuando el worker termina,
- Entonces el archivo queda en "sin vista previa" y el error queda registrado,
  - Y el frontend muestra el ícono del tipo de archivo con solo la opción de descargar,
  - Y "Descargar original" funciona.

### Escenario 12: Vista pedida mientras procesa

- Dado un archivo en "procesando",
- Cuando se pide su vista,
- Entonces el backend informa que la vista todavía no está lista,
  - Y el frontend sigue mostrando el indicador de carga.

### Escenario 13: Ver en grande un modelo 3D

- Dado que el EC vinculó "P-4501 Camisa bomba.step" a un ítem,
- Cuando toca su miniatura,
- Entonces se abre la ventana, se pide la vista y se carga el visor 3D con import dinámico,
  - Y el EC puede girar, acercar y "Restablecer vista",
  - Y al cerrar la ventana se liberan los recursos del visor.

### Escenario 14: Descargar el original

- Dado un DWG con su vista PDF ya generada,
- Cuando el usuario selecciona "Descargar original",
- Entonces descarga el DWG tal como se subió, con su nombre original, y no el PDF,
  - Y la descarga queda registrada con su usuario, el archivo y la fecha y hora.

### Escenario 15: Imprimir

- Dado un plano 2D abierto en la ventana,
- Cuando el usuario selecciona "Imprimir",
- Entonces se imprime el PDF de la vista a escala.
- Si es un modelo 3D con PDF imprimible, se imprime ese PDF; si no lo tiene, se imprime la vista actual del visor.

### Escenario 16: Acceso restringido

- Dado un usuario sin rol Encargado de Recepción ni Encargado de Cotización,
- Cuando pide el archivo, su vista o su descarga,
- Entonces el backend responde como si el archivo no existiera.

### Escenario 17: Las URLs no se reutilizan

- Dado que el usuario abrió la vista de un archivo hace más de una hora,
- Cuando la vuelve a abrir,
- Entonces el frontend pide una URL nueva: no usa la anterior.

## Pendientes

- **Cola de tareas y conversor:** resuelto en
  [ADR-017](../../../decisiones/017-cola-y-conversor-de-vistas-previas.md); las herramientas de cada formato,
  en [ADR-026](../../../decisiones/026-herramientas-del-conversor.md). Cierra el punto P-09 del contrato.
- **SLDPRT:** resuelto en ADR-017: no tiene conversor y queda en "sin vista previa" (P-10).
- **Plazos propuestos:** los vencimientos de las URLs y las 24 horas de las
  subidas sin confirmar están a validar por el equipo (P-06).
- **ADR-015 (propuesta):** registra la asociación archivo–pieza y la vinculación
  ítem–archivo, que ADR-014 no prevé.
- **Foto de la pieza sin plano** (HU-14.1, escenario 11): pendiente de definir
  (P-02).

**Fuera de alcance:** el Jefe de Taller no tiene acceso a los archivos en este
sprint (lo tendrá con las órdenes de trabajo); avisos por websocket (se usa
consulta periódica); reemplazar o borrar un archivo ya adjunto.
