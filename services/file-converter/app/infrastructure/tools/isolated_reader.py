"""La lectura de un modelo en un proceso aparte (`app.model_worker`).

Corre dentro del subproceso del trabajo, así que el tiempo y la memoria ya están vigilados.
"""

import subprocess
import sys
from collections.abc import Sequence
from pathlib import Path

from app.core.errors import ToolFailed
from app.core.job_folder import JobFolder
from app.infrastructure.job_process import ExitStatus


class IsolatedReader:
    _COMMAND = (sys.executable, "-m", "app.model_worker")

    def __init__(self, file_type: str, command: Sequence[str] = _COMMAND) -> None:
        self._file_type = file_type
        self._command = tuple(command)

    def to_glb(self, source: Path, target: Path) -> None:
        try:
            done = subprocess.run(
                [*self._command, self._file_type, str(source), str(target)], stdin=subprocess.DEVNULL, check=False
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo iniciar la lectura del modelo: {error.strerror}.") from error

        if done.returncode != 0:
            raise ExitStatus(done.returncode).failure(JobFolder(target.parent).read_failure_message())
        if not target.is_file():
            raise ToolFailed("La lectura del modelo terminó sin dejar el resultado.")
