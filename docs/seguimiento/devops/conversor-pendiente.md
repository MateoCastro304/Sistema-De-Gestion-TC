# Conversor de vistas previas — pendiente de DevOps

Lo que falta para llevar a producción el servicio [`file-converter`](../../../services/file-converter/README.md)
(DTC-291). El servicio, los Compose y el job de CI ya están en el repo; **nada de esto se probó en una EC2**.

Prioridad, como en el [backlog](backlog-devops.md): **P1** = antes del primer despliegue · **P2** = antes de
cargar datos reales o en este sprint · **P3** = mejora.

| Hecho | Pri |  #  | Tarea                                                          | Responsable |
| :---: | :-: | :-: | -------------------------------------------------------------- | ----------- |
|  [ ]  | P1  |  1  | Decidir la instancia: la memoria no alcanza con margen         |             |
|  [ ]  | P1  |  2  | Construir y probar la imagen en arm64                          |             |
|  [ ]  | P1  |  3  | Cargar las variables de producción                             |             |
|  [ ]  | P1  |  4  | Impedir que el conversor tome las credenciales de la instancia |             |
|  [ ]  | P2  |  5  | Limitar la salida de red del conversor a S3                    |             |
|  [ ]  | P2  |  6  | Exigir el check `file-converter` en `main` y `develop`         |             |
|  [ ]  | P2  |  7  | Medir en la EC2 con archivos reales                            |             |
|  [ ]  | P2  |  8  | Monitorear la cola y el conversor                              |             |

---

## 1. Instancia y memoria (P1)

Los límites de `docker-compose.prod.yaml` suman **2048 MB** y la instancia planificada, `t4g.small`, tiene 2 GB.

| Servicio       | Límite | Reserva |
| -------------- | ------ | ------- |
| backend        | 512 MB | 256 MB  |
| postgres       | 512 MB | 256 MB  |
| web            | 256 MB | 128 MB  |
| file-converter | 768 MB | 256 MB  |

Son topes, no memoria apartada, pero el sistema operativo y Docker también usan la suya. Si todos se acercan a
su tope a la vez, el núcleo mata un proceso, que puede ser PostgreSQL.

| Opción                                                 | Consecuencia                                                                                    |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `t4g.medium` (4 GB)                                    | Sobra margen; cuesta más                                                                        |
| Seguir con `t4g.small` y agregar swap                  | Sin costo extra; con la memoria llena, todo se vuelve lento                                     |
| Seguir con `t4g.small` y bajar el límite del conversor | Más archivos quedan sin vista previa. Hay que bajar también `CONVERTER_JOB_MEMORY_MB` (hoy 650) |

**Listo cuando:** la elección está anotada y, si cambia la instancia, actualizada en el backlog y en ADR-009.

## 2. Imagen en arm64 (P1)

La imagen solo se construyó en x86. Falta saber si sus dependencias (VTK, cascadio, pypdfium2, LibreDWG y
`gltf-transform`) funcionan en arm64.

```bash
docker buildx build --platform linux/arm64 --target production --load -t file-converter:arm64 services/file-converter
```

- Con emulación en una máquina x86 tarda bastante más que en la EC2.
- La imagen pesa unos 2 GB (medido en x86): hay que contarlo en el tamaño del disco.
- `make prod-build` compila en la propia instancia. Lo recomendable es construir la imagen afuera y publicarla
  (sección 3 del backlog, "Despliegue continuo").
- En producción el backend **espera a que el conversor esté sano**: si el conversor no arranca, el backend
  tampoco.

**Listo cuando:** la imagen arm64 arranca, responde `GET /health` y convierte un archivo de cada formato.

## 3. Variables de producción (P1)

El conversor no recibe `.env.prod` ni credenciales. Compose arma su única variable obligatoria,
`CONVERTER_ALLOWED_HOSTS`, como `<S3_BUCKET>.s3.<S3_REGION>.amazonaws.com`.

En `infrastructure/docker/.env.prod`:

- `STORAGE_DRIVER=s3`, `S3_REGION`, `S3_BUCKET` y `S3_BUCKET_UPLOADS`.
- **Sin** `S3_ENDPOINT`, `S3_PUBLIC_ENDPOINT`, `S3_FORCE_PATH_STYLE` ni las claves de S3: son de desarrollo.
- El nombre del bucket, **sin puntos**: con puntos, el SDK firma las URL con otro host y el conversor las
  rechaza.
- `CONVERTER_ALLOWED_HOSTS` solo se define si el host de las URL firmadas es otro.

El rol de la instancia necesita leer y escribir el bucket de archivos, incluido el prefijo `derivatives/`: las
URL que usa el conversor las firma el backend con esos permisos.

**Listo cuando:** un archivo subido en producción pasa a tener vista previa. Si el log del conversor muestra
respuestas `400`, el host no coincide.

## 4. Credenciales de la instancia (P1)

El backend corre en un contenedor y toma los permisos del rol de la EC2 desde el servicio de metadatos
(`169.254.169.254`). Para eso el límite de saltos tiene que ser 2, y con 2 **cualquier contenedor** llega,
también el conversor, que procesa archivos de terceros con código nativo. Si lo comprometen, podría tomar las
credenciales del rol.

```bash
aws ec2 modify-instance-metadata-options --instance-id <id> --http-tokens required --http-put-response-hop-limit 2
```

Bloquear los metadatos desde la red del conversor, en el host:

```bash
SUBRED=$(docker network inspect torneria_converter-network -f '{{(index .IPAM.Config 0).Subnet}}')
sudo iptables -I DOCKER-USER -s "$SUBRED" -d 169.254.169.254 -j DROP
```

- La regla no sobrevive a un reinicio: hay que persistirla.
- La subred puede cambiar si se recrea la red. Conviene fijarla en `docker-compose.yaml` (cambio en el repo).

**Listo cuando:** este comando falla por tiempo agotado y el backend sigue subiendo y leyendo archivos.

```bash
docker exec torneria-file-converter-prod python -c "import socket; socket.create_connection(('169.254.169.254', 80), 3)"
```

## 5. Salida de red del conversor (P2)

La task y ADR-017 piden que solo salga hacia S3. La aplicación ya lo cumple (solo acepta URL del host del
almacenamiento y no sigue redirecciones), pero `converter-network` es una red `bridge` común: un proceso
comprometido podría conectarse a cualquier lado ([DOC-62](../inconsistencias-documentales.md)).

Un grupo de seguridad no sirve, porque actúa sobre toda la instancia. Con reglas en `DOCKER-USER`, en este
orden, para la subred del conversor:

1. Permitir el tráfico dentro de la propia subred (el backend tiene que recibir la respuesta).
2. Permitir las conexiones ya establecidas y la resolución de nombres.
3. Permitir HTTPS (443) hacia los rangos de S3 de la región, publicados en
   <https://ip-ranges.amazonaws.com/ip-ranges.json>. Cambian con el tiempo: hay que actualizarlos.
4. Descartar el resto. Esto incluye los metadatos de la tarea 4.

- `DOCKER-USER` no filtra lo que va al propio host (cadena `INPUT`).
- Un proxy de salida no sirve sin cambiar el código: el conversor ignora las variables de proxy.

**Listo cuando:** desde el contenedor no se puede conectar a otro sitio y las conversiones siguen funcionando.

## 6. Check obligatorio en GitHub (P2)

El job `file-converter` corre en los PR a `main` y `develop`. Hay que sumarlo a los checks obligatorios de
las dos ramas ([config-repo-pendiente.md](config-repo-pendiente.md)).

Es necesario aunque `docker-build` dependa de él: si `file-converter` falla, `docker-build` queda como
**omitido**, y GitHub da por cumplido un check obligatorio omitido.

El job nunca corrió en GitHub: en la primera ejecución, revisar que termine dentro de los 30 minutos y que la
segunda use la caché de capas.

**Listo cuando:** un PR con un test del conversor roto no se puede mergear.

## 7. Medir en la EC2 (P2)

Los tiempos y la memoria se midieron en x86 con archivos sintéticos y muestras chicas. La `t4g` tiene CPU por
créditos y puede ser bastante más lenta.

- Convertir un archivo real de cada formato, incluido un **DWG de AutoCAD 2010 o posterior** y del taller.
- Cada trabajo se corta a los **90 s** (`CONVERTER_JOB_TIMEOUT_SECONDS`) y el backend espera **120 s**
  (`FILE_CONVERTER_TIMEOUT_MS`). El primero tiene que quedar siempre por debajo del segundo.

**Listo cuando:** ningún archivo real razonable queda sin vista previa por tiempo, o el límite está ajustado.

## 8. Monitoreo (P2)

Un conversor caído no afecta a la API, así que puede pasar inadvertido. Métricas que pide la task:

- Archivos en `PROCESSING` y antigüedad del más viejo.
- Proporción de archivos sin vista previa.
- Memoria y reinicios del contenedor.

El conversor registra por salida estándar el `fileId`, la extensión, el resultado y el tiempo, sin las URL
firmadas. Antes de enviar los logs a CloudWatch hace falta la rotación de logs de Docker (AUD-11 en el
[backlog](backlog-devops.md)), que también tiene que incluir a este servicio.

**Listo cuando:** hay una alerta para un archivo que lleva demasiado en `PROCESSING` (por ejemplo, 30 minutos:
las esperas entre reintentos suman 21).
