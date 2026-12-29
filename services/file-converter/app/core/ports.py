"""Lo que la conversión necesita del exterior."""

from abc import ABC, abstractmethod
from pathlib import Path
from typing import TYPE_CHECKING

from app.core.job_folder import JobFolder
from app.core.result import PipelineResult

if TYPE_CHECKING:
    from app.core.report import Report


class Storage(ABC):
    @abstractmethod
    def ensure_allowed(self, url: str) -> None:
        """Lanza `InvalidRequest` si la URL no apunta al almacenamiento."""

    @abstractmethod
    def download(self, url: str, destination: Path) -> None: ...

    @abstractmethod
    def upload(self, url: str, source: Path, content_type: str) -> None: ...


class JobRunner(ABC):
    @abstractmethod
    def run(self, extension: str, folder: JobFolder) -> PipelineResult:
        """Convierte el original que está en la carpeta, aislado del servicio."""


class ReportRenderer(ABC):
    @abstractmethod
    def render(self, report: "Report", destination: Path) -> None:
        """Escribe el PDF del informe. Lanza `ToolFailed` si no puede."""
