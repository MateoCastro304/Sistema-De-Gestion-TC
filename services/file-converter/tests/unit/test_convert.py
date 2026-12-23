import contextlib
import logging
import threading
from pathlib import Path

import pytest

from app.core.convert import ConvertFile, ConvertRequest
from app.core.errors import ConverterBusy, CorruptFile, InvalidRequest, UnsupportedFormat
from app.core.pipelines import Pipeline, PipelineRegistry
from app.core.ports import JobRunner, Storage
from app.core.result import ConversionOutcome, PipelineResult

REQUEST = ConvertRequest(
    file_id="0b8f7f0e-0000-4000-8000-000000000001",
    extension="step",
    original_url="http://storage/original?X-Amz-Signature=secret",
    thumbnail_upload_url="http://storage/thumbnail?X-Amz-Signature=secret",
    preview_upload_url="http://storage/preview?X-Amz-Signature=secret",
)


class FakeStorage(Storage):
    def __init__(self, forbidden=()):
        self.forbidden = forbidden
        self.downloads = []
        self.uploads = []

    def ensure_allowed(self, url):
        if url in self.forbidden:
            raise InvalidRequest("otro host")

    def download(self, url, destination):
        self.downloads.append(url)
        destination.write_bytes(b"original")

    def upload(self, url, source, content_type):
        self.uploads.append((url, source.read_bytes(), content_type))


class FakeRunner(JobRunner):
    def __init__(self, with_thumbnail=True, error=None, on_run=None):
        self.with_thumbnail = with_thumbnail
        self.error = error
        self.on_run = on_run
        self.work_dirs: list[Path] = []

    def run(self, extension, folder):
        self.work_dirs.append(folder.path)
        if self.on_run:
            self.on_run()
        if self.error:
            raise self.error
        preview = folder.path / "preview.glb"
        preview.write_bytes(b"glb")
        thumbnail = None
        if self.with_thumbnail:
            thumbnail = folder.path / "thumbnail.png"
            thumbnail.write_bytes(b"png")
        return PipelineResult("GLB", preview, "model/gltf-binary", thumbnail)


class NeverRunPipeline(Pipeline):
    """`ConvertFile` solo pregunta si hay estrategia: la conversión es del ejecutor."""

    def convert(self, source, work_dir):
        raise AssertionError("no se llama desde el servicio")


def build(storage, runner, extension="step"):
    return ConvertFile(storage, runner, PipelineRegistry({extension: NeverRunPipeline()}))


def test_uploads_both_derivatives_and_removes_the_job_folder():
    storage, runner = FakeStorage(), FakeRunner()

    outcome = build(storage, runner).execute(REQUEST)

    assert outcome == ConversionOutcome("GLB", thumbnail=True, printable=False)
    assert storage.uploads == [
        (REQUEST.preview_upload_url, b"glb", "model/gltf-binary"),
        (REQUEST.thumbnail_upload_url, b"png", "image/png"),
    ]
    assert not runner.work_dirs[0].exists()


def test_without_a_thumbnail_it_uploads_only_the_preview():
    storage = FakeStorage()

    outcome = build(storage, FakeRunner(with_thumbnail=False)).execute(REQUEST)

    assert outcome.thumbnail is False
    assert [url for url, _, _ in storage.uploads] == [REQUEST.preview_upload_url]


def test_a_failed_job_uploads_nothing_and_leaves_no_folder():
    storage, runner = FakeStorage(), FakeRunner(error=CorruptFile("dañado"))

    with pytest.raises(CorruptFile):
        build(storage, runner).execute(REQUEST)

    assert storage.uploads == []
    assert not runner.work_dirs[0].exists()


@pytest.mark.parametrize(
    ("storage", "extension", "error"),
    [
        (FakeStorage(), "pdf", UnsupportedFormat),
        (FakeStorage(forbidden=[REQUEST.preview_upload_url]), "step", InvalidRequest),
    ],
)
def test_a_request_it_cannot_serve_is_rejected_before_downloading(storage, extension, error):
    with pytest.raises(error):
        build(storage, FakeRunner(), extension).execute(REQUEST)

    assert storage.downloads == []


def test_a_second_request_is_busy_while_the_first_one_runs_and_accepted_afterwards():
    running, release = threading.Event(), threading.Event()

    def block():
        running.set()
        release.wait(timeout=5)

    runner = FakeRunner(on_run=block)
    converter = build(FakeStorage(), runner)
    first = threading.Thread(target=converter.execute, args=(REQUEST,))
    first.start()
    assert running.wait(timeout=5)

    with pytest.raises(ConverterBusy):
        converter.execute(REQUEST)

    release.set()
    first.join(timeout=5)
    runner.on_run = None
    assert converter.execute(REQUEST).preview_format == "GLB"


@pytest.mark.parametrize(("error", "result"), [(None, "ok"), (CorruptFile("dañado"), "CorruptFile")])
def test_logs_the_job_without_any_signed_url(caplog, error, result):
    caplog.set_level(logging.INFO, logger="converter")

    with contextlib.suppress(CorruptFile):
        build(FakeStorage(), FakeRunner(error=error)).execute(REQUEST)

    message = caplog.messages[-1]
    assert f"fileId={REQUEST.file_id} extension=step resultado={result} tiempo=" in message
    assert "secret" not in caplog.text
