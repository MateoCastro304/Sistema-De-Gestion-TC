from fastapi import APIRouter

from app.api.schemas import ConvertBody, ConvertResponse, ReportBody, ReportResponse
from app.core.convert import ConvertFile
from app.core.report import GenerateReport


class ConvertController:
    def __init__(self, converter: ConvertFile, reports: GenerateReport) -> None:
        self._converter = converter
        self._reports = reports
        self.router = APIRouter()
        self.router.add_api_route("/health", self.health, methods=["GET"])
        self.router.add_api_route("/convert", self.convert, methods=["POST"])
        self.router.add_api_route("/generate-quotation-report", self.generate_report, methods=["POST"])

    async def health(self) -> dict[str, str]:
        return {"status": "ok"}

    # Sin `async`: corre en un hilo aparte, así `/health` y el "ocupado" responden durante una conversión.
    def convert(self, body: ConvertBody) -> ConvertResponse:
        return ConvertResponse.from_outcome(self._converter.execute(body.to_request()))

    def generate_report(self, body: ReportBody) -> ReportResponse:
        return ReportResponse(size_bytes=self._reports.execute(body.to_report(), body.upload_url))
