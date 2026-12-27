"""Lo que devuelve un pipeline (archivos en la carpeta del trabajo) y lo que se le responde al backend."""

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

PreviewFormat = Literal["PDF", "GLB", "IMAGE"]


@dataclass(frozen=True)
class PipelineResult:
    preview_format: PreviewFormat
    preview_path: Path
    preview_content_type: str
    #: `None` si no se pudo generar (solo le pasa a un modelo 3D). Siempre es un PNG.
    thumbnail_path: Path | None

    def files(self) -> tuple[Path, ...]:
        return tuple(path for path in (self.preview_path, self.thumbnail_path) if path is not None)

    def to_dict(self) -> dict[str, str | None]:
        return {
            "previewFormat": self.preview_format,
            "previewPath": str(self.preview_path),
            "previewContentType": self.preview_content_type,
            "thumbnailPath": None if self.thumbnail_path is None else str(self.thumbnail_path),
        }

    @classmethod
    def from_dict(cls, data: dict) -> "PipelineResult":
        thumbnail = data["thumbnailPath"]
        return cls(
            preview_format=data["previewFormat"],
            preview_path=Path(data["previewPath"]),
            preview_content_type=data["previewContentType"],
            thumbnail_path=None if thumbnail is None else Path(thumbnail),
        )


@dataclass(frozen=True)
class ConversionOutcome:
    preview_format: PreviewFormat
    thumbnail: bool
    #: El imprimible de los 3D no se genera (fase 4 de ADR-017).
    printable: bool = False

    @classmethod
    def from_result(cls, result: PipelineResult) -> "ConversionOutcome":
        return cls(preview_format=result.preview_format, thumbnail=result.thumbnail_path is not None)
