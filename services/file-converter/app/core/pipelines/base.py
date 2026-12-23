"""La estrategia de conversión de un formato y el registro que la elige por extensión (ADR-017)."""

from abc import ABC, abstractmethod
from collections.abc import Mapping
from pathlib import Path

from app.core.errors import UnsupportedFormat
from app.core.result import PipelineResult


class Pipeline(ABC):
    @abstractmethod
    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        """Deja la vista (y la miniatura, si puede) en `work_dir`.

        Las bibliotecas pesadas se importan acá adentro: cada trabajo es un proceso nuevo.
        """


class PipelineRegistry:
    """Agregar un formato es una estrategia nueva y una entrada acá."""

    def __init__(self, pipelines: Mapping[str, Pipeline]) -> None:
        self._pipelines = dict(pipelines)

    def ensure_supports(self, extension: str) -> None:
        self.for_extension(extension)

    def for_extension(self, extension: str) -> Pipeline:
        pipeline = self._pipelines.get(extension)
        if pipeline is None:
            raise UnsupportedFormat(f"No hay conversor para la extensión .{extension}.")
        return pipeline
