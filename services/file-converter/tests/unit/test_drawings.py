"""DXF y DWG: la hoja y la escala que salen en el PDF, y lo que se rechaza."""

import sys
from pathlib import Path

import ezdxf
import pypdfium2
import pytest
from PIL import Image

from app.core.errors import CorruptFile, ResourceLimitExceeded, ToolFailed
from app.core.job_folder import JobFolder
from app.core.pipelines import PIPELINES
from app.core.pipelines.dxf import DxfDocument
from app.infrastructure.job_process import JobLimits
from app.infrastructure.job_runner import SubprocessJobRunner
from app.infrastructure.tools.dwg2dxf import Dwg2Dxf

DWG = Path(__file__).resolve().parent.parent / "fixtures" / "drawing.dwg"
POINTS_PER_MM = 72 / 25.4


def rectangle(layout, width, height):
    layout.add_lwpolyline([(0, 0), (width, 0), (width, height), (0, height)], close=True)


def new_drawing(units=4):
    return ezdxf.new("R2010", units=units)


def convert(tmp_path, document, **save_options):
    source = tmp_path / "original.dxf"
    document.saveas(source, **save_options)
    return PIPELINES.for_extension("dxf").convert(source, tmp_path)


def page_size_mm(pdf):
    with pypdfium2.PdfDocument(pdf) as document:
        return tuple(round(side / POINTS_PER_MM) for side in document[0].get_size())


def drawn_size_mm(pdf):
    """Lo que ocupa lo dibujado sobre el papel."""
    with pypdfium2.PdfDocument(pdf) as document:
        image = document[0].render(scale=4).to_pil().convert("L")
    left, top, right, bottom = image.point(lambda value: 255 if value < 200 else 0).getbbox()
    return (right - left) / 4 / POINTS_PER_MM, (bottom - top) / 4 / POINTS_PER_MM


@pytest.mark.parametrize(
    ("units", "size", "page", "drawn"),
    [
        (4, (100, 60), (297, 210), (100, 60)),
        (0, (100, 60), (297, 210), (100, 60)),
        (1, (10, 6), (297, 210), (254, 152.4)),
        (6, (3, 1), (1189, 841), (600, 200)),
    ],
    ids=["milimetros", "sin-unidades", "pulgadas", "metros-1-en-5"],
)
def test_prints_the_model_to_scale(tmp_path, units, size, page, drawn):
    document = new_drawing(units)
    rectangle(document.modelspace(), *size)

    result = convert(tmp_path, document)

    assert (result.preview_format, result.preview_content_type) == ("PDF", "application/pdf")
    assert page_size_mm(result.preview_path) == page
    assert drawn_size_mm(result.preview_path) == pytest.approx(drawn, abs=1)
    assert max(Image.open(result.thumbnail_path).size) == 480


def test_the_sheet_depends_on_what_is_drawn_not_on_what_is_declared(tmp_path):
    document = new_drawing()
    model = document.modelspace()
    rectangle(model, 100, 60)
    # Una caja de texto enorme con dos letras, y algo lejos en una capa apagada.
    model.add_mtext("ok", dxfattribs={"width": 5000, "insert": (10, 30), "char_height": 5})
    document.layers.add("oculta").off()
    model.add_line((0, 0), (9000, 9000), dxfattribs={"layer": "oculta"})

    result = convert(tmp_path, document)

    assert page_size_mm(result.preview_path) == (297, 210)
    assert drawn_size_mm(result.preview_path) == pytest.approx((100, 60), abs=1)


def test_prints_the_sheet_the_drawing_defines(tmp_path):
    document = new_drawing()
    rectangle(document.modelspace(), 2000, 1000)
    sheet = document.layout("Layout1")
    sheet.page_setup(size=(420, 297), units="mm")
    rectangle(sheet, 200, 100)
    sheet.add_viewport(center=(100, 50), size=(180, 90), view_center_point=(1000, 500), view_height=1100)

    result = convert(tmp_path, document)

    assert page_size_mm(result.preview_path) == (420, 297)
    assert drawn_size_mm(result.preview_path) == pytest.approx((200, 100), abs=1)


def test_a_sheet_nobody_drew_on_is_not_the_drawing_sheet(tmp_path):
    document = new_drawing()
    rectangle(document.modelspace(), 100, 60)
    document.layout("Layout1").page_setup(size=(420, 297), units="mm")

    assert page_size_mm(convert(tmp_path, document).preview_path) == (297, 210)


def test_reads_a_binary_dxf(tmp_path):
    document = new_drawing()
    rectangle(document.modelspace(), 100, 60)

    assert convert(tmp_path, document, fmt="bin").preview_path.is_file()


def test_keeps_the_colors_of_the_drawing(tmp_path):
    document = new_drawing()
    rectangle(document.modelspace(), 100, 60)
    document.modelspace().add_line((0, 30), (100, 30), dxfattribs={"color": 1, "lineweight": 100})

    result = convert(tmp_path, document)

    with pypdfium2.PdfDocument(result.preview_path) as pdf:
        pixels = pdf[0].render(scale=2).to_pil().convert("RGB").getcolors(1 << 20)
    assert any(red > 200 and green < 60 and blue < 60 for _, (red, green, blue) in pixels)


@pytest.mark.parametrize("content", [b"esto no es un dxf", b"\x00\x01\x02" * 100])
def test_a_damaged_dxf_is_rejected(tmp_path, content):
    folder = JobFolder(tmp_path)
    folder.original("dxf").write_bytes(content)

    with pytest.raises(CorruptFile):
        SubprocessJobRunner(JobLimits(60, 768)).run("dxf", folder)


def test_an_empty_or_truncated_drawing_is_rejected(tmp_path):
    with pytest.raises(CorruptFile):
        convert(tmp_path, new_drawing())

    document = new_drawing()
    rectangle(document.modelspace(), 100, 60)
    source = tmp_path / "cut.dxf"
    document.saveas(source)
    source.write_bytes(source.read_bytes()[: source.stat().st_size // 2])
    with pytest.raises(CorruptFile):
        DxfDocument.open(source).view()


def test_converts_a_dwg_through_the_real_job(tmp_path):
    folder = JobFolder(tmp_path)
    folder.original("dwg").write_bytes(DWG.read_bytes())

    result = SubprocessJobRunner(JobLimits(60, 768)).run("dwg", folder)

    assert result.preview_format == "PDF"
    assert page_size_mm(result.preview_path) == (1189, 841)
    assert result.thumbnail_path.is_file()


@pytest.mark.parametrize("content", [b"no es un dwg", DWG.read_bytes()[:5000]])
def test_a_damaged_dwg_is_rejected(tmp_path, content):
    source = tmp_path / "original.dwg"
    source.write_bytes(content)

    with pytest.raises(CorruptFile):
        Dwg2Dxf().to_dxf(source, tmp_path)


@pytest.mark.parametrize(
    ("script", "error"),
    [
        ("import os, signal; os.kill(os.getpid(), signal.SIGSEGV)", CorruptFile),
        ("import os, signal; os.kill(os.getpid(), signal.SIGKILL)", ResourceLimitExceeded),
        ("pass", CorruptFile),
    ],
)
def test_tells_why_dwg2dxf_did_not_leave_a_dxf(tmp_path, script, error):
    with pytest.raises(error):
        Dwg2Dxf((sys.executable, "-c", script)).to_dxf(tmp_path / "original.dwg", tmp_path)


def test_a_missing_dwg2dxf_is_a_failure_of_the_machine(tmp_path):
    with pytest.raises(ToolFailed):
        Dwg2Dxf(("/no/existe",)).to_dxf(tmp_path / "original.dwg", tmp_path)
