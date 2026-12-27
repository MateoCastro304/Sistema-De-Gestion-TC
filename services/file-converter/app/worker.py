"""El subproceso de un trabajo: `python -m app.worker <extension> <carpeta>`.

Corre el pipeline del formato y deja el resultado o la falla en la carpeta. No recibe URL ni variables del servicio.
"""

import errno
import sys
from pathlib import Path

from app.core.errors import ConversionError, CorruptFile, ResourceLimitExceeded, ToolFailed
from app.core.job_folder import JobFolder
from app.core.pipelines import PIPELINES, PipelineRegistry


class FailureClassifier:
    """De quién es la falla de un pipeline: del archivo (definitiva) o de la máquina (se reintenta)."""

    # `OSError` es también lo que lanzan las bibliotecas ante un archivo dañado: solo estas son de la máquina.
    _INFRASTRUCTURE_ERRNOS = frozenset(
        {errno.EACCES, errno.EDQUOT, errno.EIO, errno.ENOENT, errno.ENOMEM, errno.ENOSPC, errno.EROFS}
    )
    _MAX_DETAIL_LENGTH = 300

    def classify(self, error: Exception) -> ConversionError:
        if isinstance(error, ConversionError):
            return error
        if isinstance(error, MemoryError):
            return ResourceLimitExceeded("El trabajo se quedó sin memoria.")
        if self._is_from_the_machine(error):
            return ToolFailed(self._shorten(f"Falló una herramienta del conversor: {error}"))
        return CorruptFile(self._shorten(f"El archivo está dañado o no es del formato de su extensión: {error}"))

    def _is_from_the_machine(self, error: Exception) -> bool:
        if isinstance(error, ImportError):
            return True
        return isinstance(error, OSError) and error.errno in self._INFRASTRUCTURE_ERRNOS

    def _shorten(self, message: str) -> str:
        return message[: self._MAX_DETAIL_LENGTH]


class JobWorker:
    def __init__(self, pipelines: PipelineRegistry, classifier: FailureClassifier | None = None) -> None:
        self._pipelines = pipelines
        self._classifier = classifier or FailureClassifier()

    def run(self, extension: str, folder: JobFolder) -> int:
        """Devuelve el código de salida del subproceso."""
        try:
            pipeline = self._pipelines.for_extension(extension)
            result = pipeline.convert(folder.original(extension), folder.path)
        except Exception as error:  # el pipeline es código de terceros: cualquier cosa puede salir de ahí
            failure = self._classifier.classify(error)
            folder.write_failure(failure)
            return failure.exit_code or ToolFailed.exit_code
        folder.write_result(result)
        return 0


if __name__ == "__main__":
    extension, path = sys.argv[1:]
    sys.exit(JobWorker(PIPELINES).run(extension, JobFolder(Path(path))))
