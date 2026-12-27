import errno
import os
import sys
import time
from pathlib import Path

import psutil
import pytest

from app.core.errors import ConversionError, CorruptFile, ResourceLimitExceeded, ToolFailed, UnsupportedFormat
from app.core.job_folder import JobFolder
from app.core.pipelines import Pipeline, PipelineRegistry
from app.core.result import PipelineResult
from app.infrastructure.job_process import JobLimits
from app.infrastructure.job_runner import SubprocessJobRunner
from app.worker import JobWorker

FAKE_JOB = (sys.executable, str(Path(__file__).with_name("fake_job.py")))


class RaisingPipeline(Pipeline):
    def __init__(self, error):
        self.error = error

    def convert(self, source, work_dir):
        raise self.error


def runner(timeout_seconds=20, memory_mb=256):
    return SubprocessJobRunner(JobLimits(timeout_seconds, memory_mb), command=FAKE_JOB)


def test_returns_what_the_job_left_in_its_folder(tmp_path):
    result = runner().run("ok", JobFolder(tmp_path))

    assert result == PipelineResult("PDF", tmp_path / "preview.pdf", "application/pdf", None)


@pytest.mark.parametrize(
    ("mode", "error"),
    [
        ("segfault", CorruptFile),
        ("killed", ResourceLimitExceeded),
        ("exit", ToolFailed),
        ("no-result", ToolFailed),
        ("outside", ToolFailed),
    ],
)
def test_tells_whose_fault_a_failed_job_is(tmp_path, mode, error):
    with pytest.raises(error):
        runner().run(mode, JobFolder(tmp_path))


@pytest.mark.parametrize(("mode", "limits"), [("hang", {"timeout_seconds": 1}), ("memory", {"memory_mb": 150})])
def test_stops_a_job_that_exceeds_its_limits_and_takes_the_next_one(tmp_path, mode, limits):
    job_runner = runner(**limits)
    started = time.monotonic()

    with pytest.raises(ResourceLimitExceeded):
        job_runner.run(mode, JobFolder(tmp_path))

    assert time.monotonic() - started < 15
    assert job_runner.run("ok", JobFolder(tmp_path)).preview_format == "PDF"


def test_also_stops_the_processes_the_job_started(tmp_path, monkeypatch):
    monkeypatch.setenv("PATH", f"{tmp_path}{os.pathsep}{os.environ['PATH']}")

    with pytest.raises(ResourceLimitExceeded):
        runner(timeout_seconds=2).run("hang-with-child", JobFolder(tmp_path))

    child = int((tmp_path / "child.pid").read_text())
    # Sin un `init` que lo recoja puede quedar como zombi: ya no ejecuta nada.
    assert not psutil.pid_exists(child) or psutil.Process(child).status() == psutil.STATUS_ZOMBIE


@pytest.mark.parametrize(
    ("raised", "expected"),
    [
        (ValueError("cabecera inválida"), CorruptFile),
        (OSError("image file is truncated"), CorruptFile),
        (OSError(errno.ENOSPC, "No space left on device"), ToolFailed),
        (ImportError("libGL.so.1"), ToolFailed),
        (MemoryError(), ResourceLimitExceeded),
    ],
)
def test_the_worker_classifies_what_a_pipeline_raises(tmp_path, raised, expected):
    folder = JobFolder(tmp_path)

    code = JobWorker(PipelineRegistry({"xyz": RaisingPipeline(raised)})).run("xyz", folder)

    assert type(ConversionError.from_exit_code(code, "x")) is expected
    assert folder.read_failure_message()


def test_the_real_worker_rejects_an_extension_without_pipeline(tmp_path):
    real = SubprocessJobRunner(JobLimits(20, 256))

    with pytest.raises(UnsupportedFormat):
        real.run("sldprt", JobFolder(tmp_path))
