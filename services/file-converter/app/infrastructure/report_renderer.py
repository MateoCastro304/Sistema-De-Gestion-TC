"""El PDF del informe con WeasyPrint, con el diseño del prototipo (CU-20)."""

import base64
import logging
from datetime import date
from html import escape
from pathlib import Path

from weasyprint import HTML
from weasyprint.urls import URLFetcher

from app.core.errors import ToolFailed
from app.core.ports import ReportRenderer
from app.core.report import Component, Item, Report

logger = logging.getLogger("converter")

_LOGO = Path(__file__).resolve().parent.parent / "core" / "assets" / "logo-castro-navy.png"

_STYLE = """
@page { size: A4; margin: 14mm 12mm; }
body { margin: 0; color: #1d2433; font-family: Montserrat, "DejaVu Sans", sans-serif; font-size: 9.5pt;
  line-height: 1.45; }
.head { width: 100%; border-collapse: collapse; border-bottom: 3px solid #172645; }
.head td { vertical-align: top; padding: 0 12px 12px 0; }
.head img { height: 40pt; }
.company { color: #555b66; }
.company strong, .nro { color: #172645; }
.company strong { display: block; font-size: 11pt; }
.doc { text-align: right; }
.kind { font-size: 8pt; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #3b5998; }
.nro { display: block; font-size: 16pt; font-weight: 800; }
.client { display: flex; flex-wrap: wrap; margin: 14px 0; }
.client div { width: 33.33%; margin-bottom: 8px; }
.client dt { font-size: 7.5pt; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: #8a909c; }
.client dd { margin: 2px 0 0; font-weight: 600; }
.items { width: 100%; border-collapse: collapse; }
.items th { padding: 6px; background: #172645; color: #fff; font-size: 8pt; letter-spacing: .06em;
  text-transform: uppercase; text-align: left; }
.items td { padding: 6px; border-bottom: 1px solid #e1e5ec; vertical-align: top; }
.items .num { text-align: right; white-space: nowrap; }
.items strong { display: block; color: #172645; }
.items .sub td { padding-top: 2px; padding-bottom: 2px; border-bottom: 0; color: #555b66; font-size: 9pt; }
.items .sub .desc { padding-left: 18px; }
.items .total td { font-weight: 800; color: #172645; border-bottom: 1px solid #c9d1e0; }
.totals { margin: 14px 0 0 auto; width: 55%; border-collapse: collapse; break-inside: avoid; }
.totals td { padding: 3px 10px; }
.totals td + td { text-align: right; }
.totals .final td { background: #172645; color: #fff; font-size: 12pt; font-weight: 800; padding: 8px 10px; }
.obs { margin: 14px 0 0; padding: 10px 12px; background: #f5f6f9; white-space: pre-wrap; }
.foot { margin-top: 18px; padding-top: 10px; border-top: 1px solid #e1e5ec; color: #8a909c; font-size: 8pt; }
"""


class ReportDocument:
    """El HTML del informe. Todo texto que viene en el pedido se escapa."""

    def __init__(self, report: Report) -> None:
        self._report = report

    def html(self) -> str:
        return (
            '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">'
            f"<title>Cotización {escape(self._report.number)}</title><style>{_STYLE}</style></head><body>"
            f"{self._header()}{self._client()}{self._items()}{self._totals()}{self._closing()}"
            "</body></html>"
        )

    def _header(self) -> str:
        report = self._report
        logo = base64.b64encode(_LOGO.read_bytes()).decode("ascii")
        return (
            '<table class="head"><tr>'
            f'<td><img src="data:image/png;base64,{logo}" alt="Tornería Castro S.R.L."></td>'
            '<td class="company"><strong>Tornería Castro S.R.L.</strong>'
            "Mecanizado, reparación y fabricación de piezas<br>Córdoba · Argentina</td>"
            f'<td class="doc"><span class="kind">Cotización</span><span class="nro">{escape(report.number)}</span>'
            f"Fecha: {self._date(report.date)}<br>Vence: {self._date(report.expires_at)}</td>"
            "</tr></table>"
        )

    def _client(self) -> str:
        report = self._report
        request = report.request_code
        if report.customer_reference:
            request += f" · Pedido {report.customer_reference}"
        data = (
            ("Cliente", report.factory),
            ("Atención", report.attention),
            ("Solicitud", request),
            ("Condición de pago", report.payment_terms or "A convenir"),
            ("Moneda", "Dólares (USD)" if report.currency == "USD" else "Pesos (ARS)"),
            ("Validez de la oferta", f"{report.validity_days} días hábiles"),
        )
        cells = "".join(f"<div><dt>{label}</dt><dd>{escape(value)}</dd></div>" for label, value in data)
        return f'<dl class="client">{cells}</dl>'

    def _items(self) -> str:
        rows = "".join(self._item(item) for item in self._report.items)
        return (
            '<table class="items"><thead><tr><th>Ítem</th><th>Descripción</th><th class="num">Cant.</th>'
            '<th class="num">Plazo</th><th class="num">P. unitario</th><th class="num">Total</th></tr></thead>'
            f"<tbody>{rows}</tbody></table>"
        )

    def _item(self, item: Item) -> str:
        # Con el desglose, los precios van en la fila "Total del ítem".
        detailed = item.breakdown is not None
        title = self._title(item.part_reference, item.part_name)
        rows = [
            self._row(
                "",
                str(item.number),
                f"<strong>{title}</strong>{escape(item.description)}",
                self._quantity(item.quantity),
                f"{item.delivery_days} d. háb.",
                "" if detailed else self._money(item.unit_price),
                "" if detailed else self._money(item.total_price),
            )
        ]
        rows += [self._component(component, 1) for component in item.components]
        if item.own_work_amount is not None:
            rows.append(self._sub("Trabajos propios del conjunto", total=self._money(item.own_work_amount)))
        if item.breakdown is not None:
            rows += self._breakdown(item)
        return "".join(rows)

    def _component(self, component: Component, level: int) -> str:
        description = self._title(component.part_reference, component.part_name)
        if component.description != component.part_name:
            description += f": {escape(component.description)}"
        row = self._sub(
            "↳ " * level + description,
            quantity=f"{self._quantity(component.quantity)} u.",
            total="" if component.amount is None else self._money(component.amount),
        )
        return row + "".join(self._component(child, level + 1) for child in component.components)

    def _breakdown(self, item: Item) -> list[str]:
        breakdown = item.breakdown
        rows = []
        discounts = (
            ("Descuento general", breakdown.general_discount),
            ("Descuento del ítem", breakdown.item_discount),
        )
        if any(line for _, line in discounts):
            rows.append(self._sub("Importe", total=self._money(breakdown.amount)))
            rows += [
                self._sub(f"{label} {self._percentage(line.percentage)}", total=f"− {self._money(line.amount)}")
                for label, line in discounts
                if line
            ]
        label = "Total del ítem"
        if item.quantity > 1:
            label += f" · {self._money(item.unit_price)} por unidad"
        rows.append(self._row("total", "", label, "", "", "", self._money(breakdown.total)))
        return rows

    def _totals(self) -> str:
        report = self._report
        rows = []
        if report.subtotal is not None and report.discount_total is not None:
            rows.append(("", "Subtotal", self._money(report.subtotal)))
            rows.append(("", "Descuentos", f"− {self._money(report.discount_total)}"))
        rows.append(("final", "Precio final", self._money(report.final_price)))
        if report.down_payment:
            label = f"Seña {self._percentage(report.down_payment.percentage)}"
            rows.append(("", label, self._money(report.down_payment.amount)))
        body = "".join(f'<tr class="{kind}"><td>{label}</td><td>{value}</td></tr>' for kind, label, value in rows)
        return f'<table class="totals">{body}</table>'

    def _closing(self) -> str:
        notes = self._report.notes
        observations = f'<p class="obs"><strong>Observaciones:</strong> {escape(notes)}</p>' if notes else ""
        return (
            f'{observations}<p class="foot">Los plazos de entrega se cuentan en días hábiles desde la aprobación de '
            "la oferta. Precios expresados con dos decimales.</p>"
        )

    def _sub(self, description: str, quantity: str = "", total: str = "") -> str:
        return self._row("sub", "", description, quantity, "", "", total)

    @staticmethod
    def _row(kind: str, number: str, description: str, quantity: str, term: str, unit: str, total: str) -> str:
        return (
            f'<tr class="{kind}"><td>{number}</td><td class="desc">{description}</td><td class="num">{quantity}</td>'
            f'<td class="num">{term}</td><td class="num">{unit}</td><td class="num">{total}</td></tr>'
        )

    @staticmethod
    def _title(reference: str, name: str) -> str:
        return escape(f"{reference} · {name}" if reference else name)

    def _money(self, amount: float) -> str:
        symbol = "US$" if self._report.currency == "USD" else "$"
        return f"{symbol}\u00a0{self._number(amount, 2)}"

    def _percentage(self, value: float) -> str:
        return f"{self._number(value, 0 if value == int(value) else 2)}\u00a0%"

    def _quantity(self, value: float) -> str:
        return self._number(value, 0) if value == int(value) else self._number(value, 2)

    @staticmethod
    def _number(value: float, decimals: int) -> str:
        """Con el separador de miles y la coma decimal de Argentina."""
        return f"{value:,.{decimals}f}".translate(str.maketrans(",.", ".,"))

    @staticmethod
    def _date(value: str) -> str:
        return date.fromisoformat(value).strftime("%d/%m/%Y")


class WeasyPrintReportRenderer(ReportRenderer):
    def render(self, report: Report, destination: Path) -> None:
        try:
            HTML(string=ReportDocument(report).html(), url_fetcher=self.embedded_only()).write_pdf(destination)
        except Exception as error:
            # El detalle queda en el log, sin datos del cliente.
            logger.warning("no se pudo armar el informe (%s)", type(error).__name__)
            raise ToolFailed("No se pudo generar el PDF del informe.") from None

    @staticmethod
    def embedded_only() -> URLFetcher:
        """El informe no pide nada afuera: solo lo que va embebido."""
        return URLFetcher(allowed_protocols=("data",))
