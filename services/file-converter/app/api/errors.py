"""Cada familia de falla a su código HTTP, que es como el backend decide si reintenta (ADR-017)."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.errors import (
    ConversionError,
    ConverterBusy,
    DefinitiveFailure,
    InfrastructureFailure,
    InvalidRequest,
    StorageFailed,
)

logger = logging.getLogger("converter")


class ErrorResponder:
    # `422` es definitivo; todo lo demás, el backend lo vuelve a intentar. Manda la clase más específica.
    _STATUS: dict[type[ConversionError], int] = {
        InvalidRequest: 400,
        DefinitiveFailure: 422,
        InfrastructureFailure: 500,
        StorageFailed: 502,
        ConverterBusy: 503,
    }

    def register(self, app: FastAPI) -> None:
        app.add_exception_handler(ConversionError, self.conversion_error)
        app.add_exception_handler(RequestValidationError, self.invalid_body)

    def status_of(self, error: ConversionError) -> int:
        return next((self._STATUS[family] for family in type(error).__mro__ if family in self._STATUS), 500)

    def conversion_error(self, request: Request, error: ConversionError) -> JSONResponse:
        if isinstance(error, InfrastructureFailure):
            logger.warning("falla de infraestructura: %s", error)
        return self._response(self.status_of(error), str(error))

    def invalid_body(self, request: Request, error: RequestValidationError) -> JSONResponse:
        # En vez del `422` de FastAPI, que el backend tomaría como definitivo. No se repite lo recibido: trae URL.
        fields = sorted({".".join(str(part) for part in issue["loc"][1:]) or "cuerpo" for issue in error.errors()})
        return self._response(400, f"Pedido mal formado: {', '.join(fields)}.")

    @staticmethod
    def _response(status: int, message: str) -> JSONResponse:
        return JSONResponse({"message": message}, status_code=status)
