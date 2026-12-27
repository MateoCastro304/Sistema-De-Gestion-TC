"""La miniatura de un modelo 3D: una vista isométrica dibujada con VTK, sin pantalla.

Se dibuja en un proceso aparte: el dibujo es código nativo, y si se cae se pierde la miniatura y no el modelo.
"""

import logging
import os
import signal
import subprocess
import sys
from collections.abc import Sequence
from pathlib import Path
from typing import TYPE_CHECKING

from app.core.errors import ResourceLimitExceeded, ToolFailed
from app.core.pipelines.thumbnail import Thumbnailer

if TYPE_CHECKING:
    from PIL import Image

logger = logging.getLogger(__name__)


class ModelRenderer:
    _COMMAND = (
        sys.executable,
        "-c",
        "import sys; from app.core.pipelines.render import draw; draw(*sys.argv[1:])",
    )
    _FILE_NAME = "thumbnail.png"
    #: Sin pantalla se dibuja con EGL; sin esto VTK prueba antes con X11 y llena el log de avisos.
    _ENVIRONMENT = {"VTK_DEFAULT_OPENGL_WINDOW": "vtkEGLRenderWindow"}

    def __init__(self, command: Sequence[str] = _COMMAND) -> None:
        self._command = tuple(command)

    def render(self, model: Path, work_dir: Path) -> Path | None:
        target = work_dir / self._FILE_NAME
        try:
            done = subprocess.run(
                [*self._command, str(model), str(work_dir)],
                env={**os.environ, **self._ENVIRONMENT},
                stdin=subprocess.DEVNULL,
                check=False,
            )
        except OSError as error:
            raise ToolFailed(f"No se pudo iniciar el dibujo de la miniatura: {error.strerror}.") from error

        if done.returncode == -signal.SIGKILL:
            raise ResourceLimitExceeded("El sistema terminó el dibujo del modelo, lo más probable por memoria.")
        if done.returncode != 0 or not target.is_file():
            logger.warning("El modelo quedó sin miniatura: el dibujo terminó con el código %s.", done.returncode)
            return None
        return target


class GenericThumbnail:
    """La miniatura de un modelo que no se dibuja por su tamaño: un cubo y «3D», sin leer el modelo.

    Lleva una igual porque sin miniatura el backend deja el archivo sin vista previa, y el modelo no se vería.
    """

    _COLOR = (150, 158, 170)

    def render(self, model: Path, work_dir: Path) -> Path:
        from PIL import Image, ImageDraw, ImageFont

        size = Thumbnailer.MAX_SIDE * 2
        image = Image.new("RGB", (size, size), "white")
        pen = ImageDraw.Draw(image)

        x, y, radius = size / 2, size * 0.42, size * 0.27
        side = radius * 0.866
        top, bottom = (x, y - radius), (x, y + radius)
        upper_right, lower_right = (x + side, y - radius / 2), (x + side, y + radius / 2)
        upper_left, lower_left = (x - side, y - radius / 2), (x - side, y + radius / 2)
        outline = [top, upper_right, lower_right, bottom, lower_left, upper_left, top, upper_right]
        pen.line(outline, fill=self._COLOR, width=16, joint="curve")
        for corner in (upper_left, upper_right, bottom):
            pen.line([(x, y), corner], fill=self._COLOR, width=16)
        pen.text((x, size * 0.84), "3D", fill=self._COLOR, font=ImageFont.load_default(size=150), anchor="mm")

        return Thumbnailer().write(image, work_dir)


class IsometricView:
    """El modelo visto desde una esquina, sin perspectiva, con fondo blanco."""

    #: Se dibuja al doble y se achica: así los bordes no salen escalonados.
    SIZE = Thumbnailer.MAX_SIDE * 2

    _COLOR = (0.62, 0.66, 0.72)
    #: Dirección e intensidad de cada luz, respecto de la cámara. Con la luz de frente, las tres caras de una
    #: isométrica salen del mismo gris.
    _LIGHTS = (((-0.6, 0.8, 1.0), 0.75), ((1.0, 0.1, 0.5), 0.35), ((0.2, -1.0, 0.4), 0.15))

    def draw(self, model: Path) -> "Image.Image":
        import numpy
        import trimesh
        import vtkmodules.vtkRenderingOpenGL2  # noqa: F401  registra el dibujo con OpenGL
        from PIL import Image
        from vtkmodules.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray, vtk_to_numpy
        from vtkmodules.vtkCommonCore import vtkPoints
        from vtkmodules.vtkCommonDataModel import vtkCellArray, vtkPolyData
        from vtkmodules.vtkRenderingCore import (
            vtkActor,
            vtkLight,
            vtkPolyDataMapper,
            vtkRenderer,
            vtkRenderWindow,
            vtkWindowToImageFilter,
        )

        mesh = trimesh.load(model, force="mesh")
        points = vtkPoints()
        points.SetData(numpy_to_vtk(numpy.ascontiguousarray(mesh.vertices, dtype=numpy.float32)))
        cells = numpy.column_stack((numpy.full(len(mesh.faces), 3), mesh.faces)).astype(numpy.int64).ravel()
        triangles = vtkCellArray()
        triangles.SetCells(len(mesh.faces), numpy_to_vtkIdTypeArray(cells))
        data = vtkPolyData()
        data.SetPoints(points)
        data.SetPolys(triangles)

        mapper = vtkPolyDataMapper()
        mapper.SetInputData(data)
        actor = vtkActor()
        actor.SetMapper(mapper)
        actor.GetProperty().SetColor(*self._COLOR)
        actor.GetProperty().SetInterpolationToFlat()
        actor.GetProperty().SetAmbient(0.15)

        renderer = vtkRenderer()
        renderer.SetBackground(1, 1, 1)
        renderer.AddActor(actor)
        renderer.AutomaticLightCreationOff()
        for position, intensity in self._LIGHTS:
            light = vtkLight()
            light.SetLightTypeToCameraLight()
            light.SetPosition(*position)
            light.SetIntensity(intensity)
            renderer.AddLight(light)

        window = vtkRenderWindow()
        window.SetOffScreenRendering(1)
        window.SetSize(self.SIZE, self.SIZE)
        window.AddRenderer(renderer)

        # El GLB va con el eje Y hacia arriba.
        camera = renderer.GetActiveCamera()
        camera.ParallelProjectionOn()
        camera.SetPosition(1, 1, 1)
        camera.SetViewUp(0, 1, 0)
        renderer.ResetCameraScreenSpace()
        window.Render()

        shot = vtkWindowToImageFilter()
        shot.SetInput(window)
        shot.Update()
        width, height, _ = shot.GetOutput().GetDimensions()
        pixels = vtk_to_numpy(shot.GetOutput().GetPointData().GetScalars()).reshape(height, width, -1)
        # VTK guarda la imagen de abajo hacia arriba.
        return Image.fromarray(numpy.ascontiguousarray(pixels[::-1]))


def draw(model: str, work_dir: str) -> None:
    """La entrada del proceso aparte."""
    image = IsometricView().draw(Path(model))
    if all(low == high for low, high in image.getextrema()):
        # Sin una placa que sirva, VTK puede terminar bien y dejar la imagen de un solo color.
        sys.exit("El dibujo salió vacío.")
    Thumbnailer().write(image, Path(work_dir))
