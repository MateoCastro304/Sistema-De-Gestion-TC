"""Arma el servicio: `uvicorn app.main:create_app --factory`."""

import logging
import os
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.controller import ConvertController
from app.api.errors import ErrorResponder
from app.config import Settings
from app.core.convert import ConvertFile
from app.core.pipelines import PIPELINES
from app.core.report import GenerateReport
from app.infrastructure.allowed_hosts import AllowedHosts
from app.infrastructure.job_process import JobLimits
from app.infrastructure.job_runner import SubprocessJobRunner
from app.infrastructure.report_renderer import WeasyPrintReportRenderer
from app.infrastructure.storage import HttpStorage


class ConverterApplication:
    """El único lugar que elige las implementaciones y las conecta."""

    def __init__(self, converter: ConvertFile, storage: HttpStorage) -> None:
        self._converter = converter
        self._storage = storage

    @classmethod
    def from_settings(cls, settings: Settings) -> "ConverterApplication":
        storage = HttpStorage(AllowedHosts(settings.allowed_hosts))
        runner = SubprocessJobRunner(JobLimits(settings.job_timeout_seconds, settings.job_memory_mb))
        return cls(ConvertFile(storage, runner, PIPELINES), storage)

    def build(self) -> FastAPI:
        self._log_to_stdout()
        # Sin documentación publicada: lo consume solo el backend.
        app = FastAPI(lifespan=self._lifespan, docs_url=None, redoc_url=None, openapi_url=None)
        ErrorResponder().register(app)
        reports = GenerateReport(self._storage, WeasyPrintReportRenderer())
        app.include_router(ConvertController(self._converter, reports).router)
        return app

    @asynccontextmanager
    async def _lifespan(self, _app: FastAPI) -> AsyncIterator[None]:
        yield
        self._storage.close()

    @staticmethod
    def _log_to_stdout() -> None:
        """Uvicorn solo configura sus propios logs: sin esto los del conversor no salen."""
        logger = logging.getLogger("converter")
        logger.setLevel(logging.INFO)
        if not logger.handlers:
            handler = logging.StreamHandler(sys.stdout)
            handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
            logger.addHandler(handler)


def create_app(settings: Settings | None = None) -> FastAPI:
    """La fábrica que pide Uvicorn."""
    return ConverterApplication.from_settings(settings or Settings.from_env(os.environ)).build()
