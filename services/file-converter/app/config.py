"""Configuración del servicio. No hay credenciales: el almacenamiento se usa solo con URL firmadas."""

from collections.abc import Mapping
from dataclasses import dataclass

# El bloqueo de la cola del backend es de 10 minutos: un trabajo nunca puede durar tanto (ADR-017).
QUEUE_LOCK_SECONDS = 600

# Menor que la espera del backend por defecto (FILE_CONVERTER_TIMEOUT_MS, 2 minutos), con lugar para
# descargar el original y subir los derivados.
DEFAULT_JOB_TIMEOUT_SECONDS = 90.0
DEFAULT_JOB_MEMORY_MB = 650


class ConfigurationError(Exception):
    """El servicio no puede arrancar con lo que se le configuró."""


@dataclass(frozen=True)
class Settings:
    #: `host:puerto` (o solo `host`) desde donde se puede leer y a donde se puede escribir.
    allowed_hosts: tuple[str, ...]
    job_timeout_seconds: float = DEFAULT_JOB_TIMEOUT_SECONDS
    job_memory_mb: int = DEFAULT_JOB_MEMORY_MB

    def __post_init__(self) -> None:
        if not 0 < self.job_timeout_seconds < QUEUE_LOCK_SECONDS:
            raise ConfigurationError(f"El tiempo por trabajo tiene que estar entre 0 y {QUEUE_LOCK_SECONDS} segundos.")
        if self.job_memory_mb <= 0:
            raise ConfigurationError("El límite de memoria por trabajo tiene que ser mayor que 0.")

    @classmethod
    def from_env(cls, env: Mapping[str, str]) -> "Settings":
        hosts = tuple(host.strip() for host in env.get("CONVERTER_ALLOWED_HOSTS", "").split(",") if host.strip())
        if not hosts:
            raise ConfigurationError("Falta CONVERTER_ALLOWED_HOSTS: el host del almacenamiento.")
        try:
            return cls(
                allowed_hosts=hosts,
                job_timeout_seconds=float(env.get("CONVERTER_JOB_TIMEOUT_SECONDS") or DEFAULT_JOB_TIMEOUT_SECONDS),
                job_memory_mb=int(env.get("CONVERTER_JOB_MEMORY_MB") or DEFAULT_JOB_MEMORY_MB),
            )
        except ValueError as error:
            raise ConfigurationError(f"Variable numérica inválida: {error}") from error
