"""`dwg2dxf` de LibreDWG, como proceso aparte (ADR-026).

Corre dentro del subproceso del trabajo, así que el tiempo y la memoria ya están vigilados.
"""

import signal
import subprocess
from collections.abc import Sequence
from pathlib import Path

from app.core.errors import CorruptFile, ResourceLimitExceeded, ToolFailed


class Dwg2Dxf:
    _OUTPUT_NAME = "from-dwg.dxf"

    def __init__(self, command: Sequence[str] = ("dwg2dxf",)) -> None:
        self._command = tuple(command)

    def to_dxf(self, source: Path, work_dir: Path) -> Path:
        target = work_dir / self._OUTPUT_NAME
        try:
            # Sin capturar la salida: con un archivo raro puede escribir miles de avisos.
            done = subprocess.run(
                [*self._command, "-y", "-o", str(target), str(source)],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo ejecutar dwg2dxf: {error.strerror}.") from error

        if done.returncode == -signal.SIGKILL:
            raise ResourceLimitExceeded("El sistema terminó la lectura del DWG, lo más probable por memoria.")
        # Que se caiga o que falle es por el archivo: reintentar no cambia nada.
        if done.returncode != 0 or not target.is_file() or target.stat().st_size == 0:
            raise CorruptFile("No se pudo leer el DWG: está dañado o es de una versión que no se admite.")
        return target
