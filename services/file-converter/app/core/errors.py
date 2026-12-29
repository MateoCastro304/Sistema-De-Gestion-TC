"""Las fallas de una conversión, sin HTTP, agrupadas por lo que tiene que hacer quien las recibe.

`exit_code` es cómo el subproceso del trabajo le dice al servicio cuál fue; las que no lo tienen no ocurren
dentro del subproceso.
"""

from typing import ClassVar


class ConversionError(Exception):
    exit_code: ClassVar[int | None] = None

    _by_exit_code: ClassVar[dict[int, type["ConversionError"]]] = {}

    def __init_subclass__(cls, **kwargs) -> None:
        super().__init_subclass__(**kwargs)
        # Solo quien declara su propio código: una subclase que lo hereda no le roba el lugar.
        if "exit_code" in cls.__dict__:
            ConversionError._by_exit_code[cls.__dict__["exit_code"]] = cls

    @classmethod
    def from_exit_code(cls, exit_code: int, message: str) -> "ConversionError":
        """La falla que informó el subproceso; un código desconocido es una falla de la máquina."""
        return cls._by_exit_code.get(exit_code, ToolFailed)(message)


class DefinitiveFailure(ConversionError):
    """El problema es del archivo: reintentar no lo arregla."""


class InfrastructureFailure(ConversionError):
    """El problema es de la máquina o de lo que la rodea: se puede reintentar."""


class UnsupportedFormat(DefinitiveFailure):
    exit_code = 10


class CorruptFile(DefinitiveFailure):
    exit_code = 11


class ToolFailed(InfrastructureFailure):
    exit_code = 12


class ResourceLimitExceeded(InfrastructureFailure):
    exit_code = 13


class StorageFailed(InfrastructureFailure):
    pass


class InvalidRequest(ConversionError):
    """El pedido está mal formado o apunta a donde no debe."""


class ConverterBusy(ConversionError):
    """Ya hay un trabajo en curso."""
