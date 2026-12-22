"""Registro de pipelines: cada uno es `(archivo_local, carpeta_temporal) -> PipelineResult` (ADR-017).

Agregar un formato es agregar un módulo y una línea acá. Una extensión que no está responde `422`.
"""

from collections.abc import Callable
from pathlib import Path

from app.core.result import PipelineResult

Pipeline = Callable[[Path, Path], PipelineResult]

PIPELINES: dict[str, Pipeline] = {}
