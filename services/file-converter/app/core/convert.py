"""Convertir un archivo: descargar, procesar aislado, subir los derivados y no dejar nada atrás."""

import logging
import tempfile
import threading
import time
from dataclasses import dataclass
from pathlib import Path

from app.core.errors import ConversionError, ConverterBusy
from app.core.job_folder import JobFolder
from app.core.pipelines import PipelineRegistry
from app.core.ports import JobRunner, Storage
from app.core.result import ConversionOutcome, PipelineResult

logger = logging.getLogger("converter")


@dataclass(frozen=True)
class ConvertRequest:
    file_id: str
    extension: str
    original_url: str
    thumbnail_upload_url: str
    preview_upload_url: str

    def urls(self) -> tuple[str, ...]:
        return (self.original_url, self.thumbnail_upload_url, self.preview_upload_url)


class ConvertFile:
    """Atiende un trabajo a la vez (ADR-017): hay una sola instancia por proceso."""

    _THUMBNAIL_CONTENT_TYPE = "image/png"

    def __init__(self, storage: Storage, runner: JobRunner, pipelines: PipelineRegistry) -> None:
        self._storage = storage
        self._runner = runner
        self._pipelines = pipelines
        self._busy = threading.Lock()

    def execute(self, request: ConvertRequest) -> ConversionOutcome:
        started = time.monotonic()
        result = "error"
        try:
            outcome = self._convert(request)
            result = "ok"
            return outcome
        except ConversionError as error:
            result = type(error).__name__
            raise
        finally:
            # Sin las URL: van firmadas, y quien las tenga puede leer o escribir el archivo.
            logger.info(
                "conversión fileId=%s extension=%s resultado=%s tiempo=%.2fs",
                request.file_id,
                request.extension,
                result,
                time.monotonic() - started,
            )

    def _convert(self, request: ConvertRequest) -> ConversionOutcome:
        for url in request.urls():
            self._storage.ensure_allowed(url)
        self._pipelines.ensure_supports(request.extension)
        if not self._busy.acquire(blocking=False):
            raise ConverterBusy("El conversor está ocupado con otro archivo.")
        try:
            with tempfile.TemporaryDirectory(prefix="job-") as path:
                return self._run_job(request, JobFolder(Path(path)))
        finally:
            self._busy.release()

    def _run_job(self, request: ConvertRequest, folder: JobFolder) -> ConversionOutcome:
        self._storage.download(request.original_url, folder.original(request.extension))
        result = self._runner.run(request.extension, folder)
        self._publish(request, result)
        return ConversionOutcome.from_result(result)

    def _publish(self, request: ConvertRequest, result: PipelineResult) -> None:
        """Se sube recién con todo generado: un archivo que falla no deja derivados a medias."""
        self._storage.upload(request.preview_upload_url, result.preview_path, result.preview_content_type)
        if result.thumbnail_path is not None:
            self._storage.upload(request.thumbnail_upload_url, result.thumbnail_path, self._THUMBNAIL_CONTENT_TYPE)
