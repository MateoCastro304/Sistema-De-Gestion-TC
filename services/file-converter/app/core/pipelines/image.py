"""JPG y PNG: la vista es la misma imagen; la miniatura, una copia reducida."""

from pathlib import Path

from app.core.errors import CorruptFile
from app.core.pipelines.base import Pipeline
from app.core.pipelines.thumbnail import Thumbnailer
from app.core.result import PipelineResult


class ImagePipeline(Pipeline):
    def __init__(self, image_format: str, content_type: str, thumbnailer: Thumbnailer) -> None:
        self._image_format = image_format
        self._content_type = content_type
        self._thumbnailer = thumbnailer

    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        from PIL import Image, UnidentifiedImageError

        try:
            # Solo el lector de este formato: un archivo de otro tipo con esta extensión no pasa.
            with Image.open(source, formats=[self._image_format]) as image:
                thumbnail = self._thumbnailer.write(image, work_dir)
        except UnidentifiedImageError:
            raise CorruptFile(f"El archivo no es una imagen {self._image_format}.") from None

        return PipelineResult("IMAGE", source, self._content_type, thumbnail)
