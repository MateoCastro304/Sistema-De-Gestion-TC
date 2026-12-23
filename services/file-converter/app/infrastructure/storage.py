"""Leer el original y escribir los derivados con las URL firmadas que manda el backend.

El servicio no tiene credenciales. Los mensajes de error no llevan la URL: la firma da acceso al archivo.
"""

import logging
from pathlib import Path

import httpx

from app.core.errors import StorageFailed, UnsupportedFormat
from app.core.ports import Storage
from app.infrastructure.allowed_hosts import AllowedHosts


class HttpStorage(Storage):
    # RNF07: el backend no admite archivos más grandes.
    MAX_ORIGINAL_BYTES = 52_428_800

    _TIMEOUT_SECONDS = 30.0

    def __init__(
        self,
        allowed_hosts: AllowedHosts,
        max_original_bytes: int = MAX_ORIGINAL_BYTES,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._allowed_hosts = allowed_hosts
        self.max_original_bytes = max_original_bytes
        self._silence_client_logs()
        # Sin redirecciones ni proxy del entorno: se habla solo con el host de la URL.
        self._client = httpx.Client(
            timeout=self._TIMEOUT_SECONDS, transport=transport, follow_redirects=False, trust_env=False
        )

    def ensure_allowed(self, url: str) -> None:
        self._allowed_hosts.ensure_allows(url)

    def download(self, url: str, destination: Path) -> None:
        self.ensure_allowed(url)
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
        self.ensure_allowed(url)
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
                if received > self.max_original_bytes:
                    raise UnsupportedFormat("El archivo supera el tamaño que admite el conversor (50 MB).")
                file.write(chunk)

    @staticmethod
    def _silence_client_logs() -> None:
        """httpx registra cada pedido con la URL completa, firma incluida."""
        for name in ("httpx", "httpcore"):
            logging.getLogger(name).setLevel(logging.WARNING)
