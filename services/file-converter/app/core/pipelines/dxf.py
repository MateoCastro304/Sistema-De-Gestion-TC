"""DXF: la vista es un PDF del dibujo a escala; la miniatura, ese PDF."""

from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING

from app.core.errors import CorruptFile
from app.core.pipelines.base import Pipeline
from app.core.pipelines.drawing_sheet import PrintPlan, Sheet, SheetSelector
from app.core.pipelines.pdf import PdfRasterizer
from app.core.pipelines.thumbnail import Thumbnailer
from app.core.result import PipelineResult

if TYPE_CHECKING:
    from ezdxf.addons.drawing.recorder import Player
    from ezdxf.document import Drawing
    from ezdxf.layouts import BaseLayout

_MM_PER_INCH = 25.4


@dataclass(frozen=True)
class DrawingView:
    """La parte del dibujo que se imprime, ya trazada, en sus propias unidades."""

    trace: "Player"
    center_x: float
    center_y: float
    width: float
    height: float
    mm_per_unit: float
    #: La hoja que definió quien dibujó, si la hay.
    sheet: Sheet | None

    @property
    def width_mm(self) -> float:
        return self.width * self.mm_per_unit

    @property
    def height_mm(self) -> float:
        return self.height * self.mm_per_unit


class DxfDocument:
    def __init__(self, document: "Drawing") -> None:
        self.document = document

    @classmethod
    def open(cls, source: Path) -> "DxfDocument":
        import ezdxf
        from ezdxf import recover
        from ezdxf.lldxf.validator import is_binary_dxf_file

        try:
            if is_binary_dxf_file(source):
                document = ezdxf.readfile(source)
            else:
                # La lectura tolerante: los DXF de otros programas, y los de `dwg2dxf`, no siempre son estrictos.
                document, _auditor = recover.readfile(source)
        except ezdxf.DXFError:
            raise CorruptFile("El archivo no es un DXF válido o está dañado.") from None
        return cls(document)

    def view(self) -> DrawingView:
        """La hoja que armó quien dibujó; si no armó ninguna, el espacio modelo."""
        view = self._sheet_view() or self._model_view()
        if view is None:
            # También es lo que queda de un DXF cortado: se abre sin error y sin nada adentro.
            raise CorruptFile("El dibujo no tiene nada para mostrar.")
        return view

    def _sheet_view(self) -> DrawingView | None:
        for name in self.document.layout_names_in_taborder()[1:]:
            layout = self.document.layout(name)
            setup = layout.dxf_layout.dxf
            drawn_on = any(not self._is_the_paper_itself(entity) for entity in layout)
            if drawn_on and setup.paper_width > 0 and setup.paper_height > 0:
                # Las coordenadas de la hoja van en pulgadas (0) o en milímetros.
                mm_per_unit = _MM_PER_INCH if setup.plot_paper_units == 0 else 1.0
                view = self._view_of(layout, mm_per_unit, Sheet(setup.paper_width, setup.paper_height))
                if view is not None:
                    return view
        return None

    def _model_view(self) -> DrawingView | None:
        return self._view_of(self.document.modelspace(), self._model_mm_per_unit(), None)

    def _model_mm_per_unit(self) -> float:
        from ezdxf import units

        declared = self.document.header.get("$INSUNITS", 0)
        # Sin unidades declaradas se toman milímetros, que es como dibuja el taller.
        if not declared:
            return 1.0
        return units.conversion_factor(declared, units.MM)

    def _view_of(self, layout: "BaseLayout", mm_per_unit: float, sheet: Sheet | None) -> DrawingView | None:
        trace = self._trace(layout)
        # Lo que se traza, no lo que declara cada entidad: una capa apagada o la caja ancha de un texto no cuentan.
        box = trace.bbox()
        if not box.has_data:
            return None
        return DrawingView(
            trace=trace,
            center_x=box.center.x,
            center_y=box.center.y,
            width=box.size.x,
            height=box.size.y,
            mm_per_unit=mm_per_unit,
            sheet=sheet,
        )

    def _trace(self, layout: "BaseLayout") -> "Player":
        from ezdxf.addons.drawing import Frontend, RenderContext
        from ezdxf.addons.drawing.config import BackgroundPolicy, ColorPolicy, Configuration
        from ezdxf.addons.drawing.recorder import Recorder

        recorder = Recorder()
        # Los colores del plano sobre blanco: pasar todo a negro taparía el texto escrito sobre un relleno.
        config = Configuration(background_policy=BackgroundPolicy.WHITE, color_policy=ColorPolicy.COLOR)
        Frontend(RenderContext(self.document), recorder, config=config).draw_layout(layout)
        return recorder.player()

    @staticmethod
    def _is_the_paper_itself(entity) -> bool:
        """Toda hoja trae una ventana que la representa a ella: no es contenido."""
        return entity.dxftype() == "VIEWPORT" and 1 in (entity.dxf.get("id"), entity.dxf.get("status"))


class DrawingPlotter:
    """Imprime la vista en un PDF del tamaño de la hoja, centrada y a la escala pedida."""

    def plot(self, view: DrawingView, plan: PrintPlan, target: Path) -> None:
        from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
        from matplotlib.figure import Figure

        figure = Figure(figsize=(plan.sheet.width_mm / _MM_PER_INCH, plan.sheet.height_mm / _MM_PER_INCH))
        axes = figure.add_axes((0, 0, 1, 1))
        view.trace.replay(MatplotlibBackend(axes, adjust_figure=False))

        units_per_mm = 1 / (view.mm_per_unit * plan.scale)
        half_width = plan.sheet.width_mm * units_per_mm / 2
        half_height = plan.sheet.height_mm * units_per_mm / 2
        axes.set_xlim(view.center_x - half_width, view.center_x + half_width)
        axes.set_ylim(view.center_y - half_height, view.center_y + half_height)
        figure.savefig(target, format="pdf")


class DxfPipeline(Pipeline):
    _VIEW_NAME = "drawing.pdf"

    def __init__(
        self,
        sheets: SheetSelector,
        plotter: DrawingPlotter,
        rasterizer: PdfRasterizer,
        thumbnailer: Thumbnailer,
    ) -> None:
        self._sheets = sheets
        self._plotter = plotter
        self._rasterizer = rasterizer
        self._thumbnailer = thumbnailer

    def convert(self, source: Path, work_dir: Path) -> PipelineResult:
        drawing = DxfDocument.open(source)
        view = drawing.view()
        plan = self._sheets.plan(view.width_mm, view.height_mm, view.sheet)

        pdf = work_dir / self._VIEW_NAME
        self._plotter.plot(view, plan, pdf)
        page = self._rasterizer.first_page(pdf, self._thumbnailer.MAX_SIDE)
        return PipelineResult("PDF", pdf, "application/pdf", self._thumbnailer.write(page, work_dir))
