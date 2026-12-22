"""Leer el original y escribir los derivados con las URL firmadas que manda el backend.

El servicio no tiene credenciales. Los mensajes de error no llevan la URL: la firma da acceso al archivo.
"""

import logging
from collections.abc import Collection
from pathlib import Path

import httpx

from app.core.errors import InvalidRequest, StorageFailed, UnsupportedFormat

# RNF07: el backend no admite archivos más grandes.
MAX_ORIGINAL_BYTES = 52_428_800

_TIMEOUT_SECONDS = 30.0
_DEFAULT_PORTS = {"http": 80, "https": 443}

# httpx registra cada pedido con la URL completa, firma incluida.
for _noisy in ("httpx", "httpcore"):
    logging.getLogger(_noisy).setLevel(logging.WARNING)


class HttpStorage:
    def __init__(
        self,
        allowed_hosts: Collection[str],
        max_original_bytes: int = MAX_ORIGINAL_BYTES,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._allowed_hosts = {host.lower() for host in allowed_hosts}
        self._max_original_bytes = max_original_bytes
        # Sin redirecciones ni proxy del entorno: se habla solo con el host de la URL.
        self._client = httpx.Client(
            timeout=_TIMEOUT_SECONDS, transport=transport, follow_redirects=False, trust_env=False
        )

    def check_url(self, url: str) -> None:
        """Solo `http(s)` contra un host permitido, sin usuario en la URL."""
        try:
            parsed = httpx.URL(url)
        except httpx.InvalidURL:
            raise InvalidRequest("Una de las URL no es válida.") from None

        default_port = _DEFAULT_PORTS.get(parsed.scheme)
        if default_port is None or parsed.userinfo:
            raise InvalidRequest("Una de las URL no es válida.")

        # Un host permitido sin puerto vale solo para el puerto por defecto del esquema.
        accepted = {f"{parsed.host}:{parsed.port or default_port}"}
        if parsed.port is None:
            accepted.add(parsed.host)
        if not accepted & self._allowed_hosts:
            raise InvalidRequest("Una de las URL no apunta al almacenamiento.")

    def download(self, url: str, destination: Path) -> None:
        self.check_url(url)
        try:
            with self._client.stream("GET", url) as response:
                if response.status_code != 200:
                    raise StorageFailed(f"El almacenamiento respondió {response.status_code} al leer el original.")
                self._save(response, destination)
        except httpx.HTTPError as error:
            raise StorageFailed(f"No se pudo leer el original ({type(error).__name__}).") from None
        except OSError as error:
            raise StorageFailed(f"No se pudo guardar el original: {error.strerror}.") from None

    def upload(self, url: str, source: Path, content_type: str) -> None:
        self.check_url(url)
        # S3 no acepta un `PUT` sin `Content-Length`; el tipo es el que después recibe el navegador.
        headers = {"Content-Type": content_type, "Content-Length": str(source.stat().st_size)}
        try:
            with source.open("rb") as content:
                response = self._client.put(url, content=content, headers=headers)
        except httpx.HTTPError as error:
            raise StorageFailed(f"No se pudo escribir un derivado ({type(error).__name__}).") from None
        if not response.is_success:
            raise StorageFailed(f"El almacenamiento respondió {response.status_code} al escribir un derivado.")

    def close(self) -> None:
        self._client.close()

    def _save(self, response: httpx.Response, destination: Path) -> None:
        received = 0
        with destination.open("wb") as file:
            for chunk in response.iter_bytes():
                received += len(chunk)
                if received > self._max_original_bytes:
                    raise UnsupportedFormat("El archivo supera el tamaño que admite el conversor (50 MB).")
                file.write(chunk)
