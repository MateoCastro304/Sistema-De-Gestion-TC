"""La hoja y la escala con las que se imprime un plano.

Si el dibujo define su hoja, se usa esa. Si no, la menor hoja A donde entra 1:1; si no entra ni en A0, una escala
normalizada sobre A0.
"""

import itertools
import math
from collections.abc import Iterator
from dataclasses import dataclass

from app.core.errors import CorruptFile


@dataclass(frozen=True)
class Sheet:
    width_mm: float
    height_mm: float

    def oriented_like(self, width: float, height: float) -> "Sheet":
        """Apaisada si el contenido es más ancho que alto, vertical si no."""
        short, long = sorted((self.width_mm, self.height_mm))
        return Sheet(long, short) if width > height else Sheet(short, long)

    def fits(self, width_mm: float, height_mm: float, margin_mm: float = 0) -> bool:
        return width_mm + 2 * margin_mm <= self.width_mm and height_mm + 2 * margin_mm <= self.height_mm


@dataclass(frozen=True)
class PrintPlan:
    sheet: Sheet
    #: Milímetros en el papel por cada milímetro del dibujo: `1` es 1:1 y `0.5` es 1:2.
    scale: float


class SheetSelector:
    MARGIN_MM = 5
    #: De A4 a A0.
    A_SERIES = (Sheet(210, 297), Sheet(297, 420), Sheet(420, 594), Sheet(594, 841), Sheet(841, 1189))

    def plan(self, width_mm: float, height_mm: float, defined: Sheet | None = None) -> PrintPlan:
        """`width_mm` y `height_mm` son el tamaño real de lo que hay que imprimir."""
        if not (math.isfinite(width_mm) and math.isfinite(height_mm)):
            raise CorruptFile("El dibujo tiene coordenadas que no son válidas.")
        if defined is not None:
            return self._on_defined_sheet(defined, width_mm, height_mm)
        return self._on_a_series(width_mm, height_mm)

    def _on_defined_sheet(self, defined: Sheet, width_mm: float, height_mm: float) -> PrintPlan:
        sheet = defined.oriented_like(width_mm, height_mm)
        if sheet.fits(width_mm, height_mm):
            return PrintPlan(sheet, 1.0)
        # Lo que se sale de la hoja no se recorta: se achica para que se vea entero.
        return PrintPlan(sheet, min(sheet.width_mm / width_mm, sheet.height_mm / height_mm))

    def _on_a_series(self, width_mm: float, height_mm: float) -> PrintPlan:
        for size in self.A_SERIES:
            sheet = size.oriented_like(width_mm, height_mm)
            if sheet.fits(width_mm, height_mm, self.MARGIN_MM):
                return PrintPlan(sheet, 1.0)

        largest = self.A_SERIES[-1].oriented_like(width_mm, height_mm)
        divisor = next(
            divisor
            for divisor in self._reductions()
            if largest.fits(width_mm / divisor, height_mm / divisor, self.MARGIN_MM)
        )
        return PrintPlan(largest, 1 / divisor)

    @staticmethod
    def _reductions() -> Iterator[int]:
        """Las escalas normalizadas de reducción: 1:2, 1:5, 1:10, 1:20, 1:50, 1:100…"""
        for exponent in itertools.count():
            for step in (2, 5, 10):
                yield step * 10**exponent
