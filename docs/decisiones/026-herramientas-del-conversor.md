# ADR-026 — Herramientas del conversor de vistas previas

**Fecha:** 2026-12
**Estado:** Aceptada (23/12/2026)
**Responsables de la decisión:** Equipo técnico backend y DevOps

---

## Contexto y problema

[ADR-017](017-cola-y-conversor-de-vistas-previas.md) definió el conversor (`services/file-converter/`) y dejó para un spike (fase 0) la herramienta de cada formato, los límites por trabajo y la memoria del contenedor (resto de P-09). Este ADR registra ese spike, hecho en la tarea DTC-291.

## Cómo se midió

- Cada conversión en un proceso nuevo, como en el servicio, limitada a **1 CPU** (el límite propuesto para producción). Memoria: pico residente del proceso.
- En una máquina de desarrollo x86 con Docker. **No se midió en la EC2**, donde los tiempos pueden ser mayores.
- Muestras reales chicas (STEP, IGES, STL, OBJ de hasta 1,2 MB; un DXF; un DWG R2000) y archivos sintéticos de 10 a 52 MB, armados repitiendo una pieza. Un ensamblaje real puede comportarse distinto.

## Decisión

| Formato                    | Herramienta                                | Versión probada |
| -------------------------- | ------------------------------------------ | --------------- |
| PDF (miniatura)            | pypdfium2                                  | 5.16.0          |
| JPG, PNG                   | Pillow                                     | 13.0.0          |
| DXF → PDF                  | ezdxf con el dibujo de matplotlib          | 1.4.5 y 3.11.2  |
| DWG → DXF                  | `dwg2dxf` de LibreDWG, como proceso aparte | 0.15            |
| STEP, STP, IGES, IGS → GLB | cascadio                                   | 0.1.1           |
| STL, OBJ → GLB             | trimesh                                    | 5.2.6           |
| Compresión Draco           | `gltf-transform` (necesita Node 22)        | 4.5.1           |
| Miniatura 3D               | VTK sin pantalla, con EGL de Mesa          | 9.6.2           |

Cómo se usan:

- **Tolerancia del mallado según el tamaño:** lineal `0,1` y angular `0,5` hasta 20 MB; `0,5` y `0,8` por encima. Con la gruesa, una pieza de 22 mm se ve facetada; con la fina, un STEP de 52 MB pasa los límites.
- **DXF:** se abre con la lectura tolerante de ezdxf (`recover`) y se dibuja con los colores del plano sobre fondo blanco. Forzar todo a negro tapa el texto escrito sobre un relleno.
- **Miniatura 3D:** se importan solo los módulos de VTK que hacen falta (el pico con un STL de 1 M de triángulos baja de 829 a 393 MB). Lleva luces fuera del eje de la cámara: con la luz de frente, las tres caras de una isométrica salen del mismo gris. El GLB de cascadio viene con el eje Y hacia arriba.
- **LibreDWG** se compila desde el fuente de GNU, sin escritura de DWG ni JSON, y a la imagen final va solo `dwg2dxf` (unos 11 MB).
- **Etapas del 3D en procesos separados:** la lectura, la compresión y la miniatura corren una detrás de otra, cada una en su proceso, porque un proceso devuelve su memoria recién al terminar. Con un STEP de 10 MB el pico baja de 812 MB a unos 585.
- **Miniatura genérica por encima de 10 MB** (10.485.760 bytes): el modelo se convierte igual. Dibujarlo es la etapa que más memoria pide y la vista previa es decorativa.

## Límites

| Límite                                          | Valor                           | Motivo                                                                           |
| ----------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------- |
| Tiempo por trabajo                              | 90 s                            | El peor 3D medido queda holgado                                                  |
| Memoria por trabajo (`CONVERTER_JOB_MEMORY_MB`) | 650 MB                          | Entra en el contenedor junto al servicio, que en reposo usa unos 41 MB           |
| Contenedor en producción                        | 768 MB (reserva 256 MB) y 1 CPU | Las vistas previas son decorativas y no pueden llevarse la mitad de la instancia |

No entran en esos límites, entre los casos medidos, un STEP de 52 MB, un IGES de 50 MB y un DXF de 50 000 líneas: quedan sin vista previa.

Con el conversor, los límites de memoria de producción suman 2048 MB ([ADR-009](009-deploy-infrastructure.md)). **DevOps tiene que confirmar la instancia** antes de desplegar.

## Mediciones

| Caso                                            | Tiempo       | Pico de memoria            | Resultado               |
| ----------------------------------------------- | ------------ | -------------------------- | ----------------------- |
| STEP o IGES real (≤ 0,12 MB), tolerancia `0,01` | 0,4 a 0,8 s  | 90 a 115 MB                | GLB                     |
| STEP sintético de 10 MB, tolerancia `0,01`      | 21 s         | 455 MB                     | 2,6 M de triángulos     |
| STEP de 20 MB, `0,1` / `0,5`                    | 12 s         | 438 MB                     | 1,4 M                   |
| STEP de 52 MB, `0,01` / `0,5`                   | 107 s        | 1847 MB                    | 13,4 M: fuera de límite |
| STEP de 52 MB, `0,1` / `0,5`                    | 31 s         | 965 MB                     | 3,6 M                   |
| STEP de 52 MB, `0,5` / `0,8`                    | 17 s         | 750 MB                     | 1,0 M                   |
| IGES de 50 MB, `0,01` / `0,5`                   | más de 8 min | más de 4 GB                | No termina              |
| IGES de 50 MB, `0,5` / `0,8`                    | 15 s         | 659 MB                     | 0,6 M                   |
| STL de 52 MB (1 M de triángulos) a GLB          | 7 s          | 643 MB                     | GLB                     |
| OBJ de 38 MB a GLB                              | 2 s          | 302 MB                     | GLB                     |
| Draco sobre un GLB de 25 MB                     | 2 s          | 233 MB                     | Queda en 4 MB           |
| Miniatura de 1 M de triángulos                  | 3 s          | 393 MB (STL), 667 MB (GLB) | PNG                     |
| Miniatura del STEP de 20 MB (1,4 M)             | 3 s          | 764 MB                     | PNG                     |
| DXF real (72 entidades) a PDF                   | 1,3 s        | 99 MB                      | PDF                     |
| DXF de 6 MB (50 000 líneas) a PDF               | 23 s         | 689 MB                     | PDF                     |
| DXF de 36 MB (300 000 líneas) a PDF             | 133 s        | 3656 MB                    | Fuera de límite         |
| DWG R2000 real (0,7 MB) a DXF                   | 0,1 s        | 11 MB                      | DXF legible             |

## Alternativas consideradas

| Opción                                      | Por qué no                                                                                                                                            |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| cadquery-ocp (OpenCascade) para STEP e IGES | cascadio lee los dos formatos con un tercio de la memoria y ocupa 99 MB contra 443 MB. El paquete probado (8.0.1.1.0) no puede escribir GLB con Draco |
| ODA File Converter para DWG                 | No se probó: su licencia limita la redistribución                                                                                                     |
| OSMesa para la miniatura                    | No hace falta: EGL funciona en el contenedor sin pantalla                                                                                             |

## Cosas a resolver al implementar

- **trimesh necesita `charset-normalizer`** para leer STL y OBJ de texto. Sin él, un archivo roto lanza `ImportError` y se tomaría como falla de la máquina (`5xx`, se reintenta) en vez de `422`.
- **Un DXF cortado por la mitad se abre sin error y con 0 entidades:** un dibujo vacío se trata como archivo dañado.
- **Los archivos truncados o con basura no tumbaron a ninguna herramienta** (DWG, DXF, STEP, IGES): fallan con un error que se puede capturar.
- **cascadio entrega el GLB de un STEP en metros y el de un IGES en milímetros.** Hay que probarlo en el visor del frontend.
- **Planos con muchas entidades:** el dibujo de matplotlib gasta mucha memoria. Por encima de unas 50 000 entidades no entra en los límites y el archivo queda sin vista previa, salvo que el paso de DXF agrupe las líneas.
- **La miniatura de un modelo de hasta 10 MB es una etapa más del trabajo:** si se pasa de memoria o de tiempo, se pierde el trabajo entero; el backend reintenta y, agotados los intentos, el archivo queda sin vista previa.

## Consecuencias

- La imagen de producción pesa unos 2 GB (2,02 GB en x86): suma Node, VTK (unos 640 MB) y las bibliotecas de Mesa.
- Compilar LibreDWG lleva unos 40 segundos; el CI usa caché de capas.
- LibreDWG es GPL-3. Se ejecuta como proceso aparte, sin enlazarse; si la imagen se distribuye a terceros, hay que ofrecer su fuente.
- cascadio es un proyecto chico: si deja de mantenerse, la alternativa es escribir la lectura con OpenCascade, detrás de la misma estrategia.

## Sin verificar

- **DWG de versiones nuevas (AutoCAD 2010 en adelante) y del taller.** El único DWG R2010 de las muestras no era un DWG real (relleno con un patrón fijo). Antes de dar por buena la fase 2 hay que probar planos reales.
- Tiempos en la EC2, y la imagen en arm64, la arquitectura de la instancia planificada.
- El aspecto de los GLB comprimidos en el visor del frontend.
