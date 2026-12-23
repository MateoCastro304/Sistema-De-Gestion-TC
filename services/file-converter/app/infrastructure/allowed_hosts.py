"""A qué hosts se puede leer y escribir. Las URL llegan en el pedido: sin esto se podría apuntar a cualquiera."""

from collections.abc import Collection

import httpx

from app.core.errors import InvalidRequest


class AllowedHosts:
    _DEFAULT_PORTS = {"http": 80, "https": 443}

    def __init__(self, hosts: Collection[str]) -> None:
        self._hosts = frozenset(host.lower() for host in hosts)

    def ensure_allows(self, url: str) -> None:
        """Solo `http(s)` contra un host permitido, sin usuario en la URL."""
        try:
            # El mismo lector de URL que hace el pedido: no puede entender otro host que el que se controla.
            parsed = httpx.URL(url)
        except httpx.InvalidURL:
            raise InvalidRequest("Una de las URL no es válida.") from None

        default_port = self._DEFAULT_PORTS.get(parsed.scheme)
        if default_port is None or parsed.userinfo:
            raise InvalidRequest("Una de las URL no es válida.")

        # Un host permitido sin puerto vale solo para el puerto por defecto del esquema.
        accepted = {f"{parsed.host}:{parsed.port or default_port}"}
        if parsed.port is None:
            accepted.add(parsed.host)
        if not accepted & self._hosts:
            raise InvalidRequest("Una de las URL no apunta al almacenamiento.")
