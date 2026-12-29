"""Corre cada trabajo en un subproceso con límites de tiempo y de memoria (ADR-017).

Los parsers son código nativo: si se caen o se cuelgan, muere el subproceso y el servicio sigue.
"""

import os
import sys
from collections.abc import Sequence
from pathlib import Path

from app.core.job_folder import JobFolder
from app.core.ports import JobRunner
from app.core.result import PipelineResult
from app.infrastructure.job_process import JobLimits, JobProcess


class SubprocessJobRunner(JobRunner):
    _WORKER_COMMAND = (sys.executable, "-m", "app.worker")
    _SERVICE_ROOT = Path(__file__).resolve().parents[2]

    def __init__(self, limits: JobLimits, command: Sequence[str] = _WORKER_COMMAND) -> None:
        self._limits = limits
        self._command = tuple(command)

    def run(self, extension: str, folder: JobFolder) -> PipelineResult:
        command = [*self._command, extension, str(folder.path)]
        with JobProcess(command, self._environment(folder), self._limits) as process:
            status = process.wait()
        if not status.succeeded:
            raise status.failure(folder.read_failure_message())
        return folder.read_result()

    def _environment(self, folder: JobFolder) -> dict[str, str]:
        """Solo lo necesario para ejecutar: las variables del servicio no llegan al trabajo."""
        path = str(folder.path)
        return {
            "PATH": os.environ.get("PATH", os.defpath),
            "PYTHONPATH": str(self._SERVICE_ROOT),
            "PYTHONDONTWRITEBYTECODE": "1",
            "LANG": "C.UTF-8",
            # El sistema de archivos es de solo lectura: lo que las bibliotecas quieran escribir va acá.
            "HOME": path,
            "TMPDIR": path,
            "XDG_CACHE_HOME": path,
            "MPLCONFIGDIR": path,
        }
