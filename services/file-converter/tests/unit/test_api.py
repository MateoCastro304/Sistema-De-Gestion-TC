import logging

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import ConfigurationError
from app.core.convert import ConvertFile
from app.core.errors import (
    ConverterBusy,
    CorruptFile,
    ResourceLimitExceeded,
    StorageFailed,
    ToolFailed,
    UnsupportedFormat,
)
from app.core.pipelines import Pipeline, PipelineRegistry
from app.core.ports import JobRunner
from app.core.result import PipelineResult
from app.infrastructure.allowed_hosts import AllowedHosts
from app.infrastructure.storage import HttpStorage
from app.main import ConverterApplication, create_app

BODY = {
    "fileId": "0b8f7f0e-0000-4000-8000-000000000001",
    "extension": "pdf",
    "originalUrl": "http://seaweed:8333/original?X-Amz-Signature=secret",
    "thumbnailUploadUrl": "http://seaweed:8333/thumbnail?X-Amz-Signature=secret",
    "previewUploadUrl": "http://seaweed:8333/preview?X-Amz-Signature=secret",
    "printableUploadUrl": "http://seaweed:8333/printable?X-Amz-Signature=secret",
}


class NeverRunPipeline(Pipeline):
    def convert(self, source, work_dir):
        raise AssertionError("no se llama desde el servicio")


class FakeRunner(JobRunner):
    def __init__(self, error=None):
        self.error = error

    def run(self, extension, folder):
        if self.error:
            raise self.error
        preview = folder.path / "preview.pdf"
        preview.write_bytes(b"pdf")
        return PipelineResult("PDF", preview, "application/pdf", None)


class Harness:
    def __init__(self, error=None):
        self.requests = []
        storage = HttpStorage(AllowedHosts(("seaweed:8333",)), transport=httpx.MockTransport(self._handle))
        converter = ConvertFile(storage, FakeRunner(error), PipelineRegistry({"pdf": NeverRunPipeline()}))
        self.client = TestClient(ConverterApplication(converter, storage).build())

    def _handle(self, request):
        self.requests.append(request.method)
        return httpx.Response(200, content=b"%PDF")


def test_health():
    assert Harness().client.get("/health").status_code == 200


def test_converts_and_answers_what_the_backend_expects():
    harness = Harness()

    response = harness.client.post("/convert", json=BODY)

    assert response.status_code == 200
    assert response.json() == {"previewFormat": "PDF", "thumbnail": False, "printable": False}
    assert harness.requests == ["GET", "PUT"]


@pytest.mark.parametrize(
    "request_options",
    [
        {"json": {key: value for key, value in BODY.items() if key != "originalUrl"}},
        {"json": {**BODY, "fileId": "no-es-un-uuid"}},
        {"json": {**BODY, "extension": 5}},
        {"content": "no es json", "headers": {"Content-Type": "application/json"}},
        {"json": {**BODY, "previewUploadUrl": "http://postgres:5432/secret"}},
    ],
)
def test_a_bad_request_is_400_touches_nothing_and_does_not_echo_the_urls(request_options):
    harness = Harness()

    response = harness.client.post("/convert", **request_options)

    assert response.status_code == 400
    assert list(response.json()) == ["message"]
    assert "secret" not in response.text
    assert harness.requests == []


@pytest.mark.parametrize(
    ("error", "status"),
    [
        (UnsupportedFormat("x"), 422),
        (CorruptFile("x"), 422),
        (ResourceLimitExceeded("x"), 500),
        (ToolFailed("x"), 500),
        (StorageFailed("x"), 502),
        (ConverterBusy("x"), 503),
    ],
)
def test_each_failure_has_the_status_the_backend_reads(error, status):
    response = Harness(error).client.post("/convert", json=BODY)

    assert response.status_code == status
    assert response.json() == {"message": "x"}


def test_no_log_line_carries_a_signed_url(caplog):
    caplog.set_level(logging.DEBUG)

    Harness().client.post("/convert", json=BODY)

    assert "resultado=ok" in caplog.text
    assert "secret" not in caplog.text


def test_does_not_start_without_the_storage_host(monkeypatch):
    monkeypatch.delenv("CONVERTER_ALLOWED_HOSTS", raising=False)

    with pytest.raises(ConfigurationError):
        create_app()
