"""Corre cada trabajo en un subproceso con límites de tiempo y de memoria (ADR-017).

Los parsers son código nativo: si se caen o se cuelgan, muere el subproceso y el servicio sigue.
"""

import contextlib
import json
import os
import signal
import subprocess
import sys
import time
from collections.abc import Sequence
from pathlib import Path

import psutil

from app.core.errors import ConversionError, CorruptFile, ResourceLimitExceeded, ToolFailed, UnsupportedFormat
from app.core.result import PipelineResult
from app.worker import ERROR_FILE, RESULT_FILE

WORKER_COMMAND = (sys.executable, "-m", "app.worker")
SERVICE_ROOT = Path(__file__).resolve().parents[2]

_POLL_SECONDS = 0.05
_CRASH_SIGNALS = {signal.SIGSEGV, signal.SIGABRT, signal.SIGBUS, signal.SIGFPE, signal.SIGILL}
_ERRORS_BY_EXIT_CODE: dict[int, type[ConversionError]] = {
    error.exit_code: error for error in (UnsupportedFormat, CorruptFile, ToolFailed, ResourceLimitExceeded)
}


class SubprocessJobRunner:
    def __init__(self, timeout_seconds: float, memory_mb: int, command: Sequence[str] = WORKER_COMMAND) -> None:
        self._timeout_seconds = timeout_seconds
        self._memory_bytes = memory_mb * 1024 * 1024
        self._command = tuple(command)

    def run(self, extension: str, source: Path, work_dir: Path) -> PipelineResult:
        try:
            process = subprocess.Popen(
                [*self._command, extension, str(source), str(work_dir)],
                env=self._environment(work_dir),
                stdin=subprocess.DEVNULL,
                # Grupo propio: al terminar se matan también los procesos que haya lanzado el trabajo.
                start_new_session=True,
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo iniciar el trabajo: {error}") from error

        try:
            self._wait(process)
        finally:
            self._kill_group(process)

        if process.returncode != 0:
            raise self._failure(process.returncode, work_dir)
        return self._result(work_dir)

    def _wait(self, process: subprocess.Popen) -> None:
        deadline = time.monotonic() + self._timeout_seconds
        while process.poll() is None:
            if time.monotonic() > deadline:
                raise ResourceLimitExceeded(f"El trabajo superó los {self._timeout_seconds:g} segundos.")
            if self._memory_of(process.pid) > self._memory_bytes:
                raise ResourceLimitExceeded("El trabajo superó el límite de memoria.")
            time.sleep(_POLL_SECONDS)

    @staticmethod
    def _memory_of(pid: int) -> int:
        """Memoria residente del trabajo y de sus procesos hijos."""
        total = 0
        with contextlib.suppress(psutil.NoSuchProcess):
            job = psutil.Process(pid)
            for process in [job, *job.children(recursive=True)]:
                with contextlib.suppress(psutil.NoSuchProcess):
                    total += process.memory_info().rss
        return total

    @staticmethod
    def _kill_group(process: subprocess.Popen) -> None:
        with contextlib.suppress(ProcessLookupError):
            os.killpg(process.pid, signal.SIGKILL)
        process.wait()

    @staticmethod
    def _environment(work_dir: Path) -> dict[str, str]:
        """Solo lo necesario para ejecutar: las variables del servicio no llegan al trabajo."""
        folder = str(work_dir)
        return {
            "PATH": os.environ.get("PATH", os.defpath),
            "PYTHONPATH": str(SERVICE_ROOT),
            "PYTHONDONTWRITEBYTECODE": "1",
            "LANG": "C.UTF-8",
            # El sistema de archivos es de solo lectura: lo que las bibliotecas quieran escribir va acá.
            "HOME": folder,
            "TMPDIR": folder,
            "XDG_CACHE_HOME": folder,
            "MPLCONFIGDIR": folder,
        }

    def _failure(self, returncode: int, work_dir: Path) -> ConversionError:
        if returncode < 0:
            if -returncode in _CRASH_SIGNALS:
                return CorruptFile("El lector del archivo se cayó: está dañado o no es del formato de su extensión.")
            # SIGKILL que no mandó este proceso: lo más probable es que lo haya matado el sistema por memoria.
            return ResourceLimitExceeded(f"El sistema terminó el trabajo (señal {-returncode}).")
        error = _ERRORS_BY_EXIT_CODE.get(returncode, ToolFailed)
        return error(self._message(work_dir) or f"El trabajo terminó con el código {returncode}.")

    @staticmethod
    def _message(work_dir: Path) -> str | None:
        try:
            return str(json.loads((work_dir / ERROR_FILE).read_text(encoding="utf-8"))["message"])
        except (OSError, ValueError, KeyError):
            return None

    @staticmethod
    def _result(work_dir: Path) -> PipelineResult:
        try:
            result = PipelineResult.from_dict(json.loads((work_dir / RESULT_FILE).read_text(encoding="utf-8")))
        except (OSError, ValueError, KeyError) as error:
            raise ToolFailed("El trabajo no dejó un resultado legible.") from error

        # El subproceso leyó un archivo de terceros: no se sube nada que esté fuera de su carpeta.
        root = work_dir.resolve()
        for path in (result.preview_path, result.thumbnail_path):
            if path is not None and not (path.is_file() and path.resolve().is_relative_to(root)):
                raise ToolFailed("El trabajo dejó un resultado fuera de su carpeta.")
        return result
