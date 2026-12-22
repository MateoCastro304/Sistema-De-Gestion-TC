"""Un subproceso que se porta como se le pida: `fake_job.py <modo> <original> <carpeta>`."""

import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path


def main(mode: str, work_dir: Path) -> None:
    if mode == "ok":
        (work_dir / "preview.pdf").write_bytes(b"pdf")
        write_result(work_dir, work_dir / "preview.pdf")
    elif mode == "outside":
        write_result(work_dir, Path("/etc/hostname"))
    elif mode == "no-result":
        pass
    elif mode == "segfault":
        os.kill(os.getpid(), signal.SIGSEGV)
    elif mode == "killed":
        os.kill(os.getpid(), signal.SIGKILL)
    elif mode == "hang":
        time.sleep(60)
    elif mode == "hang-with-child":
        child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])
        # La carpeta del trabajo se borra: el número del hijo se deja donde lo pueda leer el test.
        Path(os.environ["PATH"].split(os.pathsep)[0], "child.pid").write_text(str(child.pid))
        time.sleep(60)
    elif mode == "memory":
        hog = bytearray(400 * 1024 * 1024)
        hog[::4096] = b"x" * len(hog[::4096])
        time.sleep(60)
    elif mode == "exit":
        sys.exit(1)


def write_result(work_dir: Path, preview: Path) -> None:
    result = {
        "previewFormat": "PDF",
        "previewPath": str(preview),
        "previewContentType": "application/pdf",
        "thumbnailPath": None,
    }
    (work_dir / "result.json").write_text(json.dumps(result))


if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[3]))
