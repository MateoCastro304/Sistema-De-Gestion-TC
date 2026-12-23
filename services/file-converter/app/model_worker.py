"""La lectura de un modelo 3D: `python -m app.model_worker <formato> <original> <glb>`.

Corre en su propio proceso para que, al terminar, su memoria vuelva al sistema antes de comprimir y dibujar: con
todo en un mismo proceso las etapas se suman.
"""

import sys
from collections.abc import Mapping
from pathlib import Path

from app.core.errors import ToolFailed
from app.core.job_folder import JobFolder
from app.core.pipelines.cad3d import CadReader, ModelReader
from app.core.pipelines.mesh import MeshReader
from app.worker import FailureClassifier


class ModelWorker:
    def __init__(self, readers: Mapping[str, ModelReader], classifier: FailureClassifier | None = None) -> None:
        self._readers = dict(readers)
        self._classifier = classifier or FailureClassifier()

    def run(self, file_type: str, source: Path, target: Path) -> int:
        """Devuelve el código de salida del proceso; la falla queda en la carpeta del trabajo."""
        try:
            self._readers[file_type].to_glb(source, target)
        except Exception as error:  # los lectores son código de terceros: cualquier cosa puede salir de ahí
            failure = self._classifier.classify(error)
            JobFolder(target.parent).write_failure(failure)
            return failure.exit_code or ToolFailed.exit_code
        return 0


READERS = {
    "step": CadReader("step"),
    "iges": CadReader("iges"),
    "stl": MeshReader("stl"),
    "obj": MeshReader("obj"),
}

if __name__ == "__main__":
    file_type, source, target = sys.argv[1:]
    sys.exit(ModelWorker(READERS).run(file_type, Path(source), Path(target)))
