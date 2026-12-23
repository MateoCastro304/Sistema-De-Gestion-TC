"""Los formatos que convierte el servicio. Una extensión que no está responde `422`."""

from app.core.pipelines.base import Pipeline, PipelineRegistry
from app.core.pipelines.image import ImagePipeline
from app.core.pipelines.pdf import PdfPipeline, PdfRasterizer
from app.core.pipelines.thumbnail import Thumbnailer

_thumbnailer = Thumbnailer()
_jpeg = ImagePipeline("JPEG", "image/jpeg", _thumbnailer)

PIPELINES = PipelineRegistry(
    {
        "pdf": PdfPipeline(PdfRasterizer(), _thumbnailer),
        "jpg": _jpeg,
        "jpeg": _jpeg,
        "png": ImagePipeline("PNG", "image/png", _thumbnailer),
    }
)

__all__ = ["PIPELINES", "Pipeline", "PipelineRegistry"]
