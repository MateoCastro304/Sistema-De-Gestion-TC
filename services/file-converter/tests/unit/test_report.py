import json

import httpx
import pypdfium2
import pytest
from fastapi.testclient import TestClient

from app.core.convert import ConvertFile
from app.core.pipelines import PipelineRegistry
from app.core.ports import JobRunner
from app.infrastructure.allowed_hosts import AllowedHosts
from app.infrastructure.report_renderer import ReportDocument, WeasyPrintReportRenderer
from app.infrastructure.storage import HttpStorage
from app.main import ConverterApplication

UPLOAD_URL = "http://seaweed:8333/report?X-Amz-Signature=secret"

ITEM = {
    "number": 1,
    "partReference": "P-450 rev. B",
    "partName": "Brida",
    "description": "Brida de acople",
    "quantity": 4,
    "deliveryDays": 15,
    "unitPrice": 12125,
    "totalPrice": 48500,
    "breakdown": {
        "amount": 50000,
        "generalDiscount": {"percentage": 3, "amount": 1500},
        "itemDiscount": None,
        "total": 48500,
    },
    "components": [
        {
            "partReference": "OXY-0001",
            "partName": "Eje",
            "description": "Eje",
            "quantity": 6,
            "amount": 18000,
            "components": [],
        }
    ],
    "ownWorkAmount": 6000,
}

REPORT = {
    "number": "COT-123-1",
    "requestCode": "COT-123",
    "customerReference": "OC 88",
    "date": "2026-11-20",
    "expiresAt": "2026-12-01",
    "validityDays": 7,
    "currency": "ARS",
    "factory": "OxyCAM <S.A.>",
    "attention": "Martín Pérez",
    "paymentTerms": "30 días",
    "notes": "Entregar en planta",
    "items": [ITEM],
    "subtotal": 50000,
    "discountTotal": 1500,
    "finalPrice": 48500,
    "downPayment": {"percentage": 30, "amount": 14550},
}


class NoRunner(JobRunner):
    def run(self, extension, folder):
        raise AssertionError("el informe no corre trabajos")


class Harness:
    def __init__(self, upload_status=200):
        self.uploads = []
        self.upload_status = upload_status
        storage = HttpStorage(AllowedHosts(("seaweed:8333",)), transport=httpx.MockTransport(self._handle))
        converter = ConvertFile(storage, NoRunner(), PipelineRegistry({}))
        self.client = TestClient(ConverterApplication(converter, storage).build())

    def _handle(self, request):
        self.uploads.append((request.headers["content-type"], request.read()))
        return httpx.Response(self.upload_status)

    def post(self, report=REPORT, url=UPLOAD_URL):
        return self.client.post("/generate-quotation-report", json={"report": report, "uploadUrl": url})


def text_of(pdf):
    document = pypdfium2.PdfDocument(pdf)
    text = " ".join(page.get_textpage().get_text_range() for page in document)
    return " ".join(text.replace("\xa0", " ").split())


def test_sube_el_pdf_y_responde_su_tamano():
    harness = Harness()

    response = harness.post()

    [(content_type, pdf)] = harness.uploads
    assert response.status_code == 200
    assert response.json() == {"sizeBytes": len(pdf)}
    assert content_type == "application/pdf"
    text = text_of(pdf)
    for expected in (
        "COT-123-1",
        "Fecha: 20/11/2026",
        "Vence: 01/12/2026",
        "OxyCAM <S.A.>",
        "Martín Pérez",
        "COT-123 · Pedido OC 88",
        "P-450 rev. B · Brida",
        "15 d. háb.",
        "OXY-0001 · Eje",
        "6 u.",
        "$ 18.000,00",
        "Trabajos propios del conjunto",
        "Descuento general 3 %",
        "− $ 1.500,00",
        "$ 12.125,00 por unidad",
        "Precio final $ 48.500,00",
        "Seña 30 % $ 14.550,00",
        "Observaciones: Entregar en planta",
    ):
        assert expected in text


def test_sin_sena_ni_observaciones_ni_descuentos_no_los_nombra():
    harness = Harness()
    item = {**ITEM, "breakdown": None, "components": [], "ownWorkAmount": None}
    report = {**REPORT, "items": [item], "notes": None, "subtotal": None, "discountTotal": None, "downPayment": None}

    harness.post({**report, "currency": "USD"})

    text = text_of(harness.uploads[0][1])
    assert "US$ 12.125,00" in text
    for missing in ("Seña", "Observaciones", "Descuento", "Subtotal"):
        assert missing not in text


def test_el_texto_del_pedido_se_escapa():
    body = json.loads(json.dumps(REPORT))
    body["notes"] = '<img src="http://otro/x.png">'
    harness = Harness()

    assert harness.post(body).status_code == 200
    assert '<img src="http://otro/x.png">' in text_of(harness.uploads[0][1])


def test_una_url_ajena_o_un_pedido_mal_formado_no_suben_nada():
    harness = Harness()

    assert harness.post(url="http://otro-host/report").status_code == 400
    assert harness.post({**REPORT, "date": "20/11/2026"}).status_code == 400
    assert harness.uploads == []


def test_si_no_se_puede_armar_el_pdf_responde_500(monkeypatch):
    def fail(self):
        raise RuntimeError("boom")

    monkeypatch.setattr(ReportDocument, "html", fail)
    harness = Harness()

    assert harness.post().status_code == 500
    assert harness.uploads == []


def test_si_no_se_puede_subir_responde_502():
    assert Harness(upload_status=403).post().status_code == 502


def test_el_renderer_no_descarga_recursos_externos():
    with pytest.raises(ValueError):
        WeasyPrintReportRenderer.embedded_only().fetch("http://otro/x.png")
