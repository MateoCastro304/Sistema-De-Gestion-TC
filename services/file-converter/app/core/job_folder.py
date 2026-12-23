"""La carpeta temporal de un trabajo: es también por donde se comunican el servicio y el subproceso."""

import json
from pathlib import Path

from app.core.errors import ConversionError, ToolFailed
from app.core.result import PipelineResult


class JobFolder:
    _RESULT_FILE = "result.json"
    _FAILURE_FILE = "error.json"

    def __init__(self, path: Path) -> None:
        self.path = path

    def original(self, extension: str) -> Path:
        return self.path / f"original.{extension}"

    def write_result(self, result: PipelineResult) -> None:
        self._write(self._RESULT_FILE, result.to_dict())

    def read_result(self) -> PipelineResult:
        try:
            result = PipelineResult.from_dict(self._read(self._RESULT_FILE))
        except (OSError, ValueError, KeyError) as error:
            raise ToolFailed("El trabajo no dejó un resultado legible.") from error

        # El subproceso leyó un archivo de terceros: no se sube nada que esté fuera de su carpeta.
        if not all(self._contains(path) for path in result.files()):
            raise ToolFailed("El trabajo dejó un resultado fuera de su carpeta.")
        return result

    def write_failure(self, failure: ConversionError) -> None:
        self._write(self._FAILURE_FILE, {"message": str(failure)})

    def read_failure_message(self) -> str | None:
        try:
            return str(self._read(self._FAILURE_FILE)["message"])
        except (OSError, ValueError, KeyError):
            return None

    def _contains(self, path: Path) -> bool:
        return path.is_file() and path.resolve().is_relative_to(self.path.resolve())

    def _write(self, name: str, content: dict) -> None:
        (self.path / name).write_text(json.dumps(content), encoding="utf-8")

    def _read(self, name: str) -> dict:
        return json.loads((self.path / name).read_text(encoding="utf-8"))
