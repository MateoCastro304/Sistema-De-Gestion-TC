"""Arma el servicio: `uvicorn app.main:create_app --factory`."""

import logging
import os
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.errors import register_error_handlers
from app.api.routes import build_router
from app.config import Settings
from app.core.convert import ConvertFile
from app.core.pipelines import PIPELINES
from app.infrastructure.job_runner import SubprocessJobRunner
from app.infrastructure.storage import HttpStorage


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env(os.environ)
    storage = HttpStorage(settings.allowed_hosts)
    runner = SubprocessJobRunner(settings.job_timeout_seconds, settings.job_memory_mb)
    return assemble(ConvertFile(storage, runner, PIPELINES.keys()), storage)


def assemble(converter: ConvertFile, storage: HttpStorage) -> FastAPI:
    _log_to_stdout()

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        yield
        storage.close()

    # Sin documentación publicada: lo consume solo el backend.
    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    register_error_handlers(app)
    app.include_router(build_router(converter, storage))
    return app


def _log_to_stdout() -> None:
    """Uvicorn solo configura sus propios logs: sin esto los del conversor no salen."""
    logger = logging.getLogger("converter")
    logger.setLevel(logging.INFO)
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
        logger.addHandler(handler)
