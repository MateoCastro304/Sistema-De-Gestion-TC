"""El informe de cotización al cliente (CU-20): lo que dice y cómo se publica. Las reglas las aplica el backend."""

import logging
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

from app.core.errors import ConversionError
from app.core.ports import ReportRenderer, Storage

logger = logging.getLogger("converter")


@dataclass(frozen=True)
class DiscountLine:
    percentage: float
    amount: float


@dataclass(frozen=True)
class Breakdown:
    """Importe sin descuentos, lo que resta cada uno y el total del ítem."""

    amount: float
    general_discount: DiscountLine | None
    item_discount: DiscountLine | None
    total: float


@dataclass(frozen=True)
class Component:
    part_reference: str
    part_name: str
    description: str
    quantity: float
    amount: float | None
    components: tuple["Component", ...]


@dataclass(frozen=True)
class Item:
    number: int
    part_reference: str
    part_name: str
    description: str
    quantity: float
    delivery_days: int
    unit_price: float
    total_price: float
    breakdown: Breakdown | None
    components: tuple[Component, ...]
    own_work_amount: float | None


@dataclass(frozen=True)
class Report:
    number: str
    request_code: str
    customer_reference: str | None
    #: Las dos fechas vienen como `AAAA-MM-DD`, ya en la zona del negocio.
    date: str
    expires_at: str
    validity_days: int
    currency: str
    factory: str
    attention: str
    payment_terms: str | None
    notes: str | None
    items: tuple[Item, ...]
    subtotal: float | None
    discount_total: float | None
    final_price: float
    down_payment: DiscountLine | None


class GenerateReport:
    """Arma el PDF y lo sube. No usa la guarda de un trabajo a la vez: es liviano y alguien lo está esperando."""

    _CONTENT_TYPE = "application/pdf"

    def __init__(self, storage: Storage, renderer: ReportRenderer) -> None:
        self._storage = storage
        self._renderer = renderer

    def execute(self, report: Report, upload_url: str) -> int:
        """Devuelve el tamaño del PDF subido."""
        started = time.monotonic()
        result = "error"
        try:
            self._storage.ensure_allowed(upload_url)
            with tempfile.TemporaryDirectory(prefix="report-") as path:
                pdf = Path(path) / "report.pdf"
                self._renderer.render(report, pdf)
                size = pdf.stat().st_size
                self._storage.upload(upload_url, pdf, self._CONTENT_TYPE)
            result = "ok"
            return size
        except ConversionError as error:
            result = type(error).__name__
            raise
        finally:
            # Sin la URL ni el contenido: la una va firmada y lo otro son datos del cliente.
            elapsed = time.monotonic() - started
            logger.info("informe número=%s resultado=%s tiempo=%.2fs", report.number, result, elapsed)
