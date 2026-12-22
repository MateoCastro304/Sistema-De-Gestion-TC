"""Convertir un archivo: descargar, procesar aislado, subir los derivados y no dejar nada atrás."""

import logging
import tempfile
import threading
import time
from collections.abc import Collection
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from app.core.errors import ConversionError, ConverterBusy, UnsupportedFormat
from app.core.result import ConversionOutcome, PipelineResult

logger = logging.getLogger("converter")

THUMBNAIL_CONTENT_TYPE = "image/png"


@dataclass(frozen=True)
class ConvertRequest:
    file_id: str
    extension: str
    original_url: str
    thumbnail_upload_url: str
    preview_upload_url: str


class Storage(Protocol):
    def download(self, url: str, destination: Path) -> None: ...

    def upload(self, url: str, source: Path, content_type: str) -> None: ...


class JobRunner(Protocol):
    def run(self, extension: str, source: Path, work_dir: Path) -> PipelineResult: ...


class ConvertFile:
    """Atiende un trabajo a la vez (ADR-017): hay una sola instancia por proceso."""

    def __init__(self, storage: Storage, runner: JobRunner, extensions: Collection[str]) -> None:
        self._storage = storage
        self._runner = runner
        self._extensions = extensions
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
        if request.extension not in self._extensions:
            raise UnsupportedFormat(f"No hay conversor para la extensión .{request.extension}.")
        if not self._busy.acquire(blocking=False):
            raise ConverterBusy("El conversor está ocupado con otro archivo.")
        try:
            with tempfile.TemporaryDirectory(prefix="job-") as folder:
                return self._run_job(request, Path(folder))
        finally:
            self._busy.release()

    def _run_job(self, request: ConvertRequest, work_dir: Path) -> ConversionOutcome:
        source = work_dir / f"original.{request.extension}"
        self._storage.download(request.original_url, source)
        job = self._runner.run(request.extension, source, work_dir)

        # Se sube recién con todo generado: un archivo que falla no deja derivados a medias.
        self._storage.upload(request.preview_upload_url, job.preview_path, job.preview_content_type)
        if job.thumbnail_path is not None:
            self._storage.upload(request.thumbnail_upload_url, job.thumbnail_path, THUMBNAIL_CONTENT_TYPE)

        return ConversionOutcome(preview_format=job.preview_format, thumbnail=job.thumbnail_path is not None)
