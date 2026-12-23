from fastapi import APIRouter

from app.api.schemas import ConvertBody, ConvertResponse
from app.core.convert import ConvertFile


class ConvertController:
    def __init__(self, converter: ConvertFile) -> None:
        self._converter = converter
        self.router = APIRouter()
        self.router.add_api_route("/health", self.health, methods=["GET"])
        self.router.add_api_route("/convert", self.convert, methods=["POST"])

    async def health(self) -> dict[str, str]:
        return {"status": "ok"}

    # Sin `async`: corre en un hilo aparte, así `/health` y el "ocupado" responden durante una conversión.
    def convert(self, body: ConvertBody) -> ConvertResponse:
        return ConvertResponse.from_outcome(self._converter.execute(body.to_request()))
