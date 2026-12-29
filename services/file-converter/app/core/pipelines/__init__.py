"""Los formatos que convierte el servicio. Una extensión que no está responde `422`."""

from app.core.pipelines.base import Pipeline, PipelineRegistry
from app.core.pipelines.cad3d import ModelPipeline
from app.core.pipelines.drawing_sheet import SheetSelector
from app.core.pipelines.dwg import DwgPipeline
from app.core.pipelines.dxf import DrawingPlotter, DxfPipeline
from app.core.pipelines.image import ImagePipeline
from app.core.pipelines.pdf import PdfPipeline, PdfRasterizer
from app.core.pipelines.render import GenericThumbnail, ModelRenderer
from app.core.pipelines.thumbnail import Thumbnailer
from app.infrastructure.tools.dwg2dxf import Dwg2Dxf
from app.infrastructure.tools.gltf_transform import GltfTransform
from app.infrastructure.tools.isolated_reader import IsolatedReader

_thumbnailer = Thumbnailer()
_rasterizer = PdfRasterizer()
_jpeg = ImagePipeline("JPEG", "image/jpeg", _thumbnailer)
_dxf = DxfPipeline(SheetSelector(), DrawingPlotter(), _rasterizer, _thumbnailer)

_compressor = GltfTransform()
_renderer = ModelRenderer()
_generic = GenericThumbnail()
# Un 3D por formato de lectura: lo demás (comprimir y la miniatura) es igual para todos.
_models = {
    file_type: ModelPipeline(IsolatedReader(file_type), _compressor, _renderer, _generic)
    for file_type in ("step", "iges", "stl", "obj")
}

PIPELINES = PipelineRegistry(
    {
        "pdf": PdfPipeline(_rasterizer, _thumbnailer),
        "jpg": _jpeg,
        "jpeg": _jpeg,
        "png": ImagePipeline("PNG", "image/png", _thumbnailer),
        "dxf": _dxf,
        "dwg": DwgPipeline(Dwg2Dxf(), _dxf),
        "step": _models["step"],
        "stp": _models["step"],
        "iges": _models["iges"],
        "igs": _models["iges"],
        "stl": _models["stl"],
        "obj": _models["obj"],
    }
)

__all__ = ["PIPELINES", "Pipeline", "PipelineRegistry"]
