"""PDF: la vista es el mismo archivo; la miniatura, su primera página."""

from pathlib import Path
from typing import TYPE_CHECKING

from app.core.errors import CorruptFile
from app.core.pipelines.base import Pipeline
from app.core.pipelines.thumbnail import Thumbnailer
from app.core.result import PipelineResult

if TYPE_CHECKING:
    from PIL import Image


class PdfRasterizer:
    """Dibuja la primera página de un PDF. También la usa el pipeline de los planos (DXF y DWG)."""

    def first_page(self, source: Path, max_side: int) -> "Image.Image":
        """La página con `max_side` píxeles en su lado mayor: es vectorial, no pierde calidad al escalarla."""
        import pypdfium2

        try:
            with pypdfium2.PdfDocument(source) as document:
                if len(document) == 0:
                    raise CorruptFile("El PDF no tiene páginas.")
                page = document[0]
                return page.render(scale=max_side / max(page.get_size())).to_pil()
        except pypdfium2.PdfiumError:
            raise CorruptFile("El PDF está dañado o protegido con contraseña.") from None


class PdfPipeline(Pipeline):
    def __init__(self, rasterizer: PdfRasterizer, thumbnailer: Thumbnailer) -> None:
        self._rasterizer = rasterizer
        self._thumbnailer = thumbnailer

    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        page = self._rasterizer.first_page(source, self._thumbnailer.MAX_SIDE)
        thumbnail = self._thumbnailer.write(page, work_dir)
        return PipelineResult("PDF", source, "application/pdf", thumbnail)
