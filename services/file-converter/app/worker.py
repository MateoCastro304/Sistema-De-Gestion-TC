"""El subproceso de un trabajo: `python -m app.worker <extension> <original> <carpeta>`.

Corre el pipeline y deja `result.json` o `error.json` en la carpeta. No recibe URL ni variables del servicio.
"""

import errno
import json
import sys
from pathlib import Path

from app.core.errors import ConversionError, CorruptFile, ResourceLimitExceeded, ToolFailed, UnsupportedFormat
from app.core.pipelines import PIPELINES

RESULT_FILE = "result.json"
ERROR_FILE = "error.json"

MAX_DETAIL_LENGTH = 300

# `OSError` es también lo que lanzan las bibliotecas ante un archivo dañado: solo estas son de la máquina.
_INFRASTRUCTURE_ERRNOS = {errno.EACCES, errno.EDQUOT, errno.EIO, errno.ENOENT, errno.ENOMEM, errno.ENOSPC, errno.EROFS}


def classify(error: Exception) -> ConversionError:
    """De quién es la falla: del archivo (definitiva) o de la infraestructura (se reintenta)."""
    if isinstance(error, ConversionError):
        return error
    if isinstance(error, MemoryError):
        return ResourceLimitExceeded("El trabajo se quedó sin memoria.")
    if isinstance(error, ImportError) or (isinstance(error, OSError) and error.errno in _INFRASTRUCTURE_ERRNOS):
        return ToolFailed(f"Falló una herramienta del conversor: {error}"[:MAX_DETAIL_LENGTH])
    return CorruptFile(f"El archivo está dañado o no es del formato de su extensión: {error}"[:MAX_DETAIL_LENGTH])


def main(arguments: list[str]) -> int:
    extension, source, work_dir = arguments[0], Path(arguments[1]), Path(arguments[2])
    try:
        pipeline = PIPELINES.get(extension)
        if pipeline is None:
            raise UnsupportedFormat(f"No hay conversor para la extensión .{extension}.")
        result = pipeline(source, work_dir)
    except Exception as error:  # el pipeline es código de terceros: cualquier cosa puede salir de ahí
        failure = classify(error)
        (work_dir / ERROR_FILE).write_text(json.dumps({"message": str(failure)}), encoding="utf-8")
        return failure.exit_code or ToolFailed.exit_code
    (work_dir / RESULT_FILE).write_text(json.dumps(result.to_dict()), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
