"""Los pipelines de imagen y PDF, directos y a través del subproceso real."""

import pytest
from PIL import Image

from app.core.errors import CorruptFile, UnsupportedFormat
from app.core.job_folder import JobFolder
from app.core.pipelines import PIPELINES
from app.infrastructure.job_process import JobLimits
from app.infrastructure.job_runner import SubprocessJobRunner

RED, BLUE = (255, 0, 0), (0, 0, 255)


def save_sample(path, extension):
    first = Image.new("RGB", (800, 600), RED)
    if extension == "pdf":
        first.save(path, format="PDF", save_all=True, append_images=[Image.new("RGB", (800, 600), BLUE)])
    else:
        first.save(path, format="PNG" if extension == "png" else "JPEG")


def convert(tmp_path, extension, data=None):
    source = JobFolder(tmp_path).original(extension)
    if data is None:
        save_sample(source, extension)
    else:
        source.write_bytes(data)
    return PIPELINES.for_extension(extension).convert(source, tmp_path)


@pytest.mark.parametrize(
    ("extension", "preview_format", "content_type"),
    [
        ("pdf", "PDF", "application/pdf"),
        ("jpg", "IMAGE", "image/jpeg"),
        ("jpeg", "IMAGE", "image/jpeg"),
        ("png", "IMAGE", "image/png"),
    ],
)
def test_the_view_is_the_original_and_the_thumbnail_is_reduced(tmp_path, extension, preview_format, content_type):
    result = convert(tmp_path, extension)

    assert (result.preview_format, result.preview_content_type) == (preview_format, content_type)
    assert result.preview_path == JobFolder(tmp_path).original(extension)
    thumbnail = Image.open(result.thumbnail_path).convert("RGB")
    assert thumbnail.size == (480, 360)
    # En el PDF, la primera página (roja) y no la segunda.
    red, green, blue = thumbnail.getpixel((240, 180))
    assert red > 200 and green < 60 and blue < 60


@pytest.mark.parametrize("extension", ["pdf", "jpg", "png"])
def test_a_damaged_file_is_rejected(tmp_path, extension):
    with pytest.raises(CorruptFile):
        convert(tmp_path, extension, data=b"esto no es lo que dice su extension")


@pytest.mark.parametrize(("real", "claimed"), [("png", "jpg"), ("jpg", "png"), ("png", "pdf")])
def test_the_content_has_to_match_the_extension(tmp_path, real, claimed):
    other = tmp_path / "other"
    save_sample(other, real)

    with pytest.raises(CorruptFile):
        convert(tmp_path, claimed, data=other.read_bytes())


@pytest.mark.parametrize(
    ("extension", "error"),
    [("pdf", None), ("jpg", None), ("png", None), ("sldprt", UnsupportedFormat), ("xlsx", UnsupportedFormat)],
)
def test_the_real_job_converts_the_registered_formats(tmp_path, extension, error):
    folder = JobFolder(tmp_path)
    if error is None:
        save_sample(folder.original(extension), extension)
    runner = SubprocessJobRunner(JobLimits(60, 768))

    if error is None:
        assert runner.run(extension, folder).thumbnail_path.is_file()
    else:
        with pytest.raises(error):
            runner.run(extension, folder)


@pytest.mark.parametrize("extension", ["jpg", "png", "pdf"])
def test_the_real_job_reports_a_truncated_file_as_corrupt(tmp_path, extension):
    folder = JobFolder(tmp_path)
    save_sample(folder.original(extension), extension)
    content = folder.original(extension).read_bytes()
    folder.original(extension).write_bytes(content[: len(content) // 2])

    with pytest.raises(CorruptFile):
        SubprocessJobRunner(JobLimits(60, 768)).run(extension, folder)
