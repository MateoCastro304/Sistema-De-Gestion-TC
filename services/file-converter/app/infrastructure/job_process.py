"""Un subproceso vigilado: sus límites, su memoria y cómo terminó."""

import contextlib
import os
import signal
import subprocess
import time
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

import psutil

from app.core.errors import ConversionError, CorruptFile, ResourceLimitExceeded, ToolFailed


@dataclass(frozen=True)
class JobLimits:
    timeout_seconds: float
    memory_mb: int

    def enforce(self, elapsed_seconds: float, memory_bytes: int) -> None:
        if elapsed_seconds > self.timeout_seconds:
            raise ResourceLimitExceeded(f"El trabajo superó los {self.timeout_seconds:g} segundos.")
        if memory_bytes > self.memory_mb * 1024 * 1024:
            raise ResourceLimitExceeded("El trabajo superó el límite de memoria.")


@dataclass(frozen=True)
class ExitStatus:
    """El código con el que terminó un subproceso; negativo es la señal que lo mató."""

    _CRASH_SIGNALS = frozenset({signal.SIGSEGV, signal.SIGABRT, signal.SIGBUS, signal.SIGFPE, signal.SIGILL})

    code: int

    @property
    def succeeded(self) -> bool:
        return self.code == 0

    def failure(self, message: str | None) -> ConversionError:
        if self.code >= 0:
            return ConversionError.from_exit_code(
                self.code, message or f"El trabajo terminó con el código {self.code}."
            )
        if -self.code in self._CRASH_SIGNALS:
            return CorruptFile("El lector del archivo se cayó: está dañado o no es del formato de su extensión.")
        # SIGKILL que no mandó este proceso: lo más probable es que lo haya matado el sistema por memoria.
        return ResourceLimitExceeded(f"El sistema terminó el trabajo (señal {-self.code}).")


class JobProcess:
    """Corre un comando en un grupo propio; al salir del `with` se mata todo lo que haya lanzado."""

    _POLL_SECONDS = 0.05

    def __init__(self, command: Sequence[str], environment: Mapping[str, str], limits: JobLimits) -> None:
        self._command = list(command)
        self._environment = dict(environment)
        self._limits = limits
        self._process: subprocess.Popen | None = None

    def __enter__(self) -> "JobProcess":
        try:
            self._process = subprocess.Popen(
                self._command, env=self._environment, stdin=subprocess.DEVNULL, start_new_session=True
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo iniciar el trabajo: {error}") from error
        return self

    def __exit__(self, *_exception) -> None:
        with contextlib.suppress(ProcessLookupError):
            os.killpg(self._process.pid, signal.SIGKILL)
        self._process.wait()

    def wait(self) -> ExitStatus:
        """Espera el final dentro de los límites; si los pasa, lanza `ResourceLimitExceeded`."""
        started = time.monotonic()
        while self._process.poll() is None:
            self._limits.enforce(time.monotonic() - started, self._memory_bytes())
            time.sleep(self._POLL_SECONDS)
        return ExitStatus(self._process.returncode)

    def _memory_bytes(self) -> int:
        """Memoria residente del trabajo y de sus procesos hijos."""
        total = 0
        with contextlib.suppress(psutil.NoSuchProcess):
            job = psutil.Process(self._process.pid)
            for process in [job, *job.children(recursive=True)]:
                with contextlib.suppress(psutil.NoSuchProcess):
                    total += process.memory_info().rss
        return total
