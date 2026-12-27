"""La miniatura, igual para todos los formatos: un PNG de hasta 480 px en el lado mayor."""

from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from PIL import Image


class Thumbnailer:
    MAX_SIDE = 480

    _FILE_NAME = "thumbnail.png"
    #: Los modos que un PNG guarda y cualquier navegador muestra tal cual.
    _PNG_MODES = frozenset({"RGB", "RGBA", "L"})

    def write(self, image: "Image.Image", work_dir: Path) -> Path:
        """Achica la imagen (nunca la agranda), la endereza y la guarda. Modifica la imagen recibida."""
        from PIL import ImageOps

        # Antes de enderezar: así un JPEG grande se decodifica ya reducido y ocupa mucha menos memoria.
        image.thumbnail((self.MAX_SIDE, self.MAX_SIDE))
        # Las fotos de celular vienen giradas por EXIF, y el navegador respeta ese dato al mostrar la original.
        upright = ImageOps.exif_transpose(image)

        path = work_dir / self._FILE_NAME
        self._as_png_mode(upright).save(path, format="PNG")
        return path

    def _as_png_mode(self, image: "Image.Image") -> "Image.Image":
        if image.mode in self._PNG_MODES:
            return image
        return image.convert("RGBA" if image.has_transparency_data else "RGB")
