"""Las fallas de una conversión, sin HTTP.

`exit_code` es cómo el subproceso del trabajo le dice al servicio cuál fue; las que no lo tienen no ocurren
dentro del subproceso.
"""


class ConversionError(Exception):
    exit_code: int | None = None


# Definitivas: el problema es del archivo y reintentar no lo arregla.


class UnsupportedFormat(ConversionError):
    exit_code = 10


class CorruptFile(ConversionError):
    exit_code = 11


# De infraestructura: el backend las reintenta.


class ToolFailed(ConversionError):
    exit_code = 12


class ResourceLimitExceeded(ConversionError):
    exit_code = 13


class StorageFailed(ConversionError):
    pass


# Del pedido o del momento.


class InvalidRequest(ConversionError):
    pass


class ConverterBusy(ConversionError):
    pass
