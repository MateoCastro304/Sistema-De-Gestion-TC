"""DWG: se pasa a DXF y sigue como un DXF."""

from pathlib import Path
from typing import Protocol

from app.core.pipelines.base import Pipeline
from app.core.result import PipelineResult


class DxfExporter(Protocol):
    def to_dxf(self, source: Path, work_dir: Path) -> Path:
        """Escribe en `work_dir` el DXF del archivo; lanza `CorruptFile` si no lo puede leer."""


class DwgPipeline(Pipeline):
    def __init__(self, exporter: DxfExporter, dxf: Pipeline) -> None:
        self._exporter = exporter
        self._dxf = dxf

    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        return self._dxf.convert(self._exporter.to_dxf(source, work_dir), work_dir)
