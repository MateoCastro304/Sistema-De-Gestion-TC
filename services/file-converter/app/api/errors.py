"""Cada falla a su código HTTP, que es como el backend decide si reintenta (ADR-017)."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.errors import (
    ConversionError,
    ConverterBusy,
    CorruptFile,
    InvalidRequest,
    ResourceLimitExceeded,
    StorageFailed,
    ToolFailed,
    UnsupportedFormat,
)

logger = logging.getLogger("converter")

# `422` es definitivo; todo lo demás, el backend lo vuelve a intentar.
STATUS_BY_ERROR: dict[type[ConversionError], int] = {
    InvalidRequest: 400,
    UnsupportedFormat: 422,
    CorruptFile: 422,
    ResourceLimitExceeded: 500,
    ToolFailed: 500,
    StorageFailed: 502,
    ConverterBusy: 503,
}


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ConversionError, _conversion_error)
    app.add_exception_handler(RequestValidationError, _invalid_body)


def _conversion_error(request: Request, error: ConversionError) -> JSONResponse:
    status = STATUS_BY_ERROR.get(type(error), 500)
    if status >= 500 and status != 503:
        logger.warning("falla de infraestructura: %s", error)
    return JSONResponse({"message": str(error)}, status_code=status)


def _invalid_body(request: Request, error: RequestValidationError) -> JSONResponse:
    # En vez del `422` de FastAPI, que el backend tomaría como definitivo. No se repite lo recibido: trae URL firmadas.
    fields = sorted({".".join(str(part) for part in issue["loc"][1:]) or "cuerpo" for issue in error.errors()})
    return JSONResponse({"message": f"Pedido mal formado: {', '.join(fields)}."}, status_code=400)
