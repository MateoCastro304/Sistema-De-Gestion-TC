from fastapi import APIRouter

from app.api.schemas import ConvertBody, ConvertResponse
from app.core.convert import ConvertFile
from app.infrastructure.storage import HttpStorage


def build_router(converter: ConvertFile, storage: HttpStorage) -> APIRouter:
    router = APIRouter()

    @router.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    # Sin `async`: corre en un hilo aparte, así `/health` y el "ocupado" responden durante una conversión.
    @router.post("/convert")
    def convert(body: ConvertBody) -> ConvertResponse:
        for url in (body.original_url, body.thumbnail_upload_url, body.preview_upload_url):
            storage.check_url(url)
        return ConvertResponse.from_outcome(converter.execute(body.to_request()))

    return router
