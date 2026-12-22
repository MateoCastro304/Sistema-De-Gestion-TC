import errno
import json
import os
import sys
import time
from pathlib import Path

import psutil
import pytest

from app import worker
from app.core.errors import CorruptFile, ResourceLimitExceeded, ToolFailed, UnsupportedFormat
from app.core.result import PipelineResult
from app.infrastructure.job_runner import SubprocessJobRunner

FAKE_JOB = (sys.executable, str(Path(__file__).with_name("fake_job.py")))


def runner(timeout_seconds=20, memory_mb=256):
    return SubprocessJobRunner(timeout_seconds, memory_mb, command=FAKE_JOB)


def run(job_runner, mode, work_dir):
    return job_runner.run(mode, work_dir / "original", work_dir)


def test_returns_what_the_job_left_in_its_folder(tmp_path):
    result = run(runner(), "ok", tmp_path)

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
        run(runner(), mode, tmp_path)


@pytest.mark.parametrize(("mode", "limits"), [("hang", {"timeout_seconds": 1}), ("memory", {"memory_mb": 150})])
def test_stops_a_job_that_exceeds_its_limits_and_takes_the_next_one(tmp_path, mode, limits):
    job_runner = runner(**limits)
    started = time.monotonic()

    with pytest.raises(ResourceLimitExceeded):
        run(job_runner, mode, tmp_path)

    assert time.monotonic() - started < 15
    assert run(job_runner, "ok", tmp_path).preview_format == "PDF"


def test_also_stops_the_processes_the_job_started(tmp_path, monkeypatch):
    monkeypatch.setenv("PATH", f"{tmp_path}{os.pathsep}{os.environ['PATH']}")

    with pytest.raises(ResourceLimitExceeded):
        run(runner(timeout_seconds=2), "hang-with-child", tmp_path)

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
def test_the_worker_classifies_what_a_pipeline_raises(tmp_path, monkeypatch, raised, expected):
    def pipeline(source, work_dir):
        raise raised

    monkeypatch.setitem(worker.PIPELINES, "xyz", pipeline)

    code = worker.main(["xyz", str(tmp_path / "original"), str(tmp_path)])

    assert code == expected.exit_code
    assert json.loads((tmp_path / worker.ERROR_FILE).read_text(encoding="utf-8"))["message"]


def test_the_real_worker_rejects_an_extension_without_pipeline(tmp_path):
    with pytest.raises(UnsupportedFormat):
        SubprocessJobRunner(20, 256).run("sldprt", tmp_path / "original", tmp_path)
