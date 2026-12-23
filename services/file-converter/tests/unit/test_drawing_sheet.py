import pytest

from app.core.errors import CorruptFile
from app.core.pipelines.drawing_sheet import PrintPlan, Sheet, SheetSelector


def plan(width_mm, height_mm, defined=None):
    return SheetSelector().plan(width_mm, height_mm, defined)


@pytest.mark.parametrize(
    ("size", "sheet"),
    [
        ((100, 60), Sheet(297, 210)),
        ((60, 100), Sheet(210, 297)),
        ((287, 200), Sheet(297, 210)),
        ((297, 210), Sheet(420, 297)),
        ((400, 100), Sheet(420, 297)),
        ((1100, 800), Sheet(1189, 841)),
    ],
)
def test_without_a_sheet_it_takes_the_smallest_a_sheet_where_it_fits_full_size(size, sheet):
    assert plan(*size) == PrintPlan(sheet, 1.0)


@pytest.mark.parametrize(
    ("size", "scale"),
    [((1232, 458), 1 / 2), ((3000, 1000), 1 / 5), ((15000, 9000), 1 / 20), ((500_000, 100), 1 / 500)],
)
def test_over_a0_it_uses_a_standard_scale(size, scale):
    result = plan(*size)

    assert result.sheet == Sheet(1189, 841)
    assert result.scale == pytest.approx(scale)


@pytest.mark.parametrize(
    ("defined", "size", "expected"),
    [
        (Sheet(297, 210), (100, 60), PrintPlan(Sheet(297, 210), 1.0)),
        # La hoja viene guardada vertical y el contenido es apaisado: se gira.
        (Sheet(215.9, 279.4), (250, 100), PrintPlan(Sheet(279.4, 215.9), 1.0)),
        (Sheet(420, 297), (400, 290), PrintPlan(Sheet(420, 297), 1.0)),
    ],
)
def test_uses_the_sheet_the_drawing_defines(defined, size, expected):
    assert plan(*size, defined=defined) == expected


def test_shrinks_what_does_not_fit_in_the_defined_sheet():
    assert plan(594, 100, Sheet(297, 210)) == PrintPlan(Sheet(297, 210), 0.5)


@pytest.mark.parametrize("width", [float("inf"), float("nan")])
def test_rejects_coordinates_that_make_no_sense(width):
    with pytest.raises(CorruptFile):
        plan(width, 100)
