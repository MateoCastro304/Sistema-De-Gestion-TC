"""`gltf-transform` (Node), como proceso aparte, para la compresión Draco (ADR-026).

Corre dentro del subproceso del trabajo, así que el tiempo y la memoria ya están vigilados.
"""

import signal
import subprocess
from collections.abc import Sequence
from pathlib import Path

from app.core.errors import ResourceLimitExceeded, ToolFailed


class GltfTransform:
    def __init__(self, command: Sequence[str] = ("gltf-transform",)) -> None:
        self._command = tuple(command)

    def compress(self, source: Path, target: Path) -> None:
        try:
            done = subprocess.run(
                [*self._command, "draco", str(source), str(target)],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                check=False,
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo ejecutar gltf-transform: {error.strerror}.") from error

        if done.returncode == -signal.SIGKILL:
            raise ResourceLimitExceeded("El sistema terminó la compresión del modelo, lo más probable por memoria.")
        # La entrada la escribió el conversor: si esto falla, no es culpa del archivo.
        if done.returncode != 0 or not target.is_file():
            raise ToolFailed(f"gltf-transform no pudo comprimir el modelo (código {done.returncode}).")
