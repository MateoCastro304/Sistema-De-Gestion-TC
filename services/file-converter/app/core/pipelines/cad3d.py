"""Modelos 3D: la vista es un GLB comprimido con Draco; la miniatura, una vista isométrica.

Acá están el pipeline, común a todos los formatos 3D, y la lectura de CAD (STEP e IGES).
"""

import json
import struct
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from app.core.errors import CorruptFile
from app.core.pipelines.base import Pipeline
from app.core.result import PipelineResult


class ModelReader(Protocol):
    def to_glb(self, source: Path, target: Path) -> None:
        """Escribe en `target` el modelo; lanza `CorruptFile` si no lo puede leer o no tiene superficies."""


class GlbCompressor(Protocol):
    def compress(self, source: Path, target: Path) -> None: ...


class Renderer(Protocol):
    def render(self, model: Path, work_dir: Path) -> Path | None:
        """La miniatura del GLB, o `None` si no se puede dibujar."""


class ModelPipeline(Pipeline):
    #: Hasta este tamaño se dibuja el modelo. Dibujar es la etapa que más memoria pide y la miniatura es
    #: decorativa: a los más grandes les va una genérica.
    DRAW_UP_TO_BYTES = 10 * 1024 * 1024

    _RAW_NAME = "model.raw.glb"
    _VIEW_NAME = "model.glb"

    def __init__(self, reader: ModelReader, compressor: GlbCompressor, renderer: Renderer, generic: Renderer) -> None:
        self._reader = reader
        self._compressor = compressor
        self._renderer = renderer
        self._generic = generic

    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        raw = work_dir / self._RAW_NAME
        self._reader.to_glb(source, raw)

        preview = work_dir / self._VIEW_NAME
        self._compressor.compress(raw, preview)
        renderer = self._renderer if source.stat().st_size <= self.DRAW_UP_TO_BYTES else self._generic
        # La miniatura sale del GLB sin comprimir: así no hace falta descomprimirlo para dibujarlo.
        return PipelineResult("GLB", preview, "model/gltf-binary", renderer.render(raw, work_dir))


@dataclass(frozen=True)
class Tolerance:
    """Cuánto se puede apartar la malla de la superficie original: cuanto menos, más triángulos."""

    linear: float
    angular: float


class CadReader:
    #: Desde este tamaño, la malla fina de un STEP o un IGES pasa los límites de un trabajo (ADR-026).
    COARSE_OVER_BYTES = 20 * 1024 * 1024
    FINE = Tolerance(0.1, 0.5)
    COARSE = Tolerance(0.5, 0.8)

    def __init__(self, file_type: str) -> None:
        self._file_type = file_type

    def to_glb(self, source: Path, target: Path) -> None:
        import cascadio

        tolerance = self.tolerance_for(source.stat().st_size)
        data = cascadio.load(
            source.read_bytes(),
            file_type=self._file_type,
            tol_linear=tolerance.linear,
            tol_angular=tolerance.angular,
        )
        if not self._has_surfaces(data):
            raise CorruptFile("No se pudo leer el modelo: está dañado o no tiene superficies para mostrar.")
        target.write_bytes(data)

    def tolerance_for(self, size_bytes: int) -> Tolerance:
        return self.COARSE if size_bytes > self.COARSE_OVER_BYTES else self.FINE

    @staticmethod
    def _has_surfaces(glb: bytes | None) -> bool:
        """Un archivo que se lee pero no tiene geometría da un GLB vacío, sin ningún error."""
        # El GLB empieza con 12 bytes de cabecera y el bloque JSON: largo, tipo y contenido.
        if not glb or len(glb) < 20:
            return False
        (length,) = struct.unpack_from("<I", glb, 12)
        return bool(json.loads(glb[20 : 20 + length]).get("meshes"))
