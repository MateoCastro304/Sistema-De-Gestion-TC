"""Modelos 3D: el GLB, la miniatura isométrica y de quién es cada falla."""

import json
import struct
import sys

import pytest
import trimesh
from PIL import Image

from app.config import DEFAULT_JOB_MEMORY_MB
from app.core.errors import CorruptFile, ResourceLimitExceeded, ToolFailed
from app.core.job_folder import JobFolder
from app.core.pipelines.cad3d import CadReader, ModelPipeline
from app.core.pipelines.render import GenericThumbnail, ModelRenderer
from app.infrastructure.job_process import JobLimits
from app.infrastructure.job_runner import SubprocessJobRunner
from app.infrastructure.tools.gltf_transform import GltfTransform
from app.infrastructure.tools.isolated_reader import IsolatedReader

EMPTY_STEP = b"""ISO-10303-21;
HEADER;
FILE_DESCRIPTION((''),'2;1');
FILE_NAME('empty.step','',(''),(''),'','','');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));
ENDSEC;
DATA;
ENDSEC;
END-ISO-10303-21;
"""


def cube() -> trimesh.Trimesh:
    return trimesh.creation.box(extents=(10, 10, 10))


def convert(tmp_path, extension, content):
    folder = JobFolder(tmp_path)
    folder.original(extension).write_bytes(content)
    return SubprocessJobRunner(JobLimits(60, DEFAULT_JOB_MEMORY_MB)).run(extension, folder)


def gltf_of(glb: bytes) -> dict:
    (length,) = struct.unpack_from("<I", glb, 12)
    return json.loads(glb[20 : 20 + length])


@pytest.mark.parametrize("extension", ["stl", "obj"])
def test_a_mesh_becomes_a_draco_glb_with_an_isometric_thumbnail(tmp_path, extension):
    content = cube().export(file_type=extension)

    result = convert(tmp_path, extension, content if isinstance(content, bytes) else content.encode())

    assert (result.preview_format, result.preview_content_type) == ("GLB", "model/gltf-binary")
    assert "KHR_draco_mesh_compression" in gltf_of(result.preview_path.read_bytes())["extensionsUsed"]
    with Image.open(result.thumbnail_path) as image:
        assert image.size == (480, 480)
        pixels = image.convert("RGB")
    # Un cubo en isométrica es un hexágono regular: más alto que ancho en proporción 0,866, con tres caras
    # de distinto gris.
    left, top, right, bottom = pixels.convert("L").point(lambda value: 255 if value < 250 else 0).getbbox()
    assert (right - left) / (bottom - top) == pytest.approx(0.866, abs=0.02)
    faces = [color for count, color in pixels.getcolors(1 << 20) if count > 5000 and color != (255, 255, 255)]
    assert len(faces) == 3


@pytest.mark.parametrize(
    ("extension", "content"),
    [
        ("step", EMPTY_STEP),
        ("step", b"esto no es un modelo"),
        ("iges", b"esto no es un modelo"),
        ("stl", b"esto no es un modelo"),
        ("obj", b"v 0 0 0\nv 1 0 0\n"),
    ],
)
def test_a_model_without_surfaces_is_rejected(tmp_path, extension, content):
    with pytest.raises(CorruptFile):
        convert(tmp_path, extension, content)


@pytest.mark.parametrize(
    ("megabytes", "tolerance"),
    [(1, CadReader.FINE), (20, CadReader.FINE), (21, CadReader.COARSE)],
)
def test_a_big_cad_file_is_meshed_coarser(megabytes, tolerance):
    assert CadReader("step").tolerance_for(megabytes * 1024 * 1024) == tolerance


def script(code):
    return (sys.executable, "-c", code)


CRASH = "import os, signal; os.kill(os.getpid(), signal.SIGSEGV)"
KILL = "import os, signal; os.kill(os.getpid(), signal.SIGKILL)"


class FakeReader:
    def to_glb(self, source, target):
        target.write_bytes(b"glb")


class FakeCompressor:
    def compress(self, source, target):
        target.write_bytes(source.read_bytes())


def model_of(tmp_path, size_bytes):
    source = tmp_path / "original.stl"
    with source.open("wb") as stream:
        stream.truncate(size_bytes)
    return source


@pytest.mark.parametrize("code", [CRASH, "raise SystemExit(1)", "pass"])
def test_a_model_that_cannot_be_drawn_keeps_its_view_without_thumbnail(tmp_path, code):
    pipeline = ModelPipeline(FakeReader(), FakeCompressor(), ModelRenderer(script(code)), GenericThumbnail())

    result = pipeline.convert(model_of(tmp_path, 100), tmp_path)

    assert result.thumbnail_path is None
    assert result.files() == (result.preview_path,)


@pytest.mark.parametrize(
    ("size_bytes", "drawn"),
    [(ModelPipeline.DRAW_UP_TO_BYTES, True), (ModelPipeline.DRAW_UP_TO_BYTES + 1, False)],
)
def test_only_models_up_to_ten_megabytes_are_drawn(tmp_path, size_bytes, drawn):
    calls = []

    class Spy:
        def __init__(self, name):
            self.name = name

        def render(self, model, work_dir):
            calls.append(self.name)

    pipeline = ModelPipeline(FakeReader(), FakeCompressor(), Spy("modelo"), Spy("generica"))

    pipeline.convert(model_of(tmp_path, size_bytes), tmp_path)

    assert calls == ["modelo" if drawn else "generica"]


def test_a_model_too_big_to_draw_still_gets_its_view_and_a_generic_thumbnail(tmp_path):
    padding = "#" + "x" * 1022 + "\n"
    content = padding * 10_241 + cube().export(file_type="obj")

    result = convert(tmp_path, "obj", content.encode())

    assert "KHR_draco_mesh_compression" in gltf_of(result.preview_path.read_bytes())["extensionsUsed"]
    with Image.open(result.thumbnail_path) as image:
        assert image.size == (480, 480)
        converted = image.tobytes()
    with Image.open(GenericThumbnail().render(result.preview_path, tmp_path)) as generic:
        assert converted == generic.tobytes()


@pytest.mark.parametrize(
    ("command", "error"),
    [
        (script(CRASH), CorruptFile),
        (script(KILL), ResourceLimitExceeded),
        (script("raise SystemExit(1)"), ToolFailed),
        (script("pass"), ToolFailed),
        (("/no/existe",), ToolFailed),
    ],
)
def test_tells_why_the_reading_process_left_no_model(tmp_path, command, error):
    with pytest.raises(error):
        IsolatedReader("stl", command).to_glb(tmp_path / "original.stl", tmp_path / "model.raw.glb")


def test_running_out_of_memory_while_drawing_is_not_a_missing_thumbnail(tmp_path):
    with pytest.raises(ResourceLimitExceeded):
        ModelRenderer(script(KILL)).render(tmp_path / "model.glb", tmp_path)


@pytest.mark.parametrize(
    ("command", "error"),
    [
        (script("raise SystemExit(1)"), ToolFailed),
        (script(CRASH), ToolFailed),
        (script("pass"), ToolFailed),
        (("/no/existe",), ToolFailed),
        (script(KILL), ResourceLimitExceeded),
    ],
)
def test_a_failed_compression_is_never_the_file_fault(tmp_path, command, error):
    with pytest.raises(error):
        GltfTransform(command).compress(tmp_path / "in.glb", tmp_path / "out.glb")
