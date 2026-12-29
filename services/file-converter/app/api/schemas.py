"""El pedido y la respuesta de `POST /convert`, con los nombres que usa el backend."""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.core.convert import ConvertRequest
from app.core.report import Breakdown, Component, DiscountLine, Item, Report
from app.core.result import ConversionOutcome, PreviewFormat


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ConvertBody(_CamelModel):
    file_id: UUID
    extension: str = Field(min_length=1)
    original_url: str = Field(min_length=1)
    thumbnail_upload_url: str = Field(min_length=1)
    preview_upload_url: str = Field(min_length=1)
    #: El imprimible no se genera (fase 4 de ADR-017): se acepta y no se usa.
    printable_upload_url: str | None = None

    def to_request(self) -> ConvertRequest:
        return ConvertRequest(
            file_id=str(self.file_id),
            extension=self.extension,
            original_url=self.original_url,
            thumbnail_upload_url=self.thumbnail_upload_url,
            preview_upload_url=self.preview_upload_url,
        )


class ConvertResponse(_CamelModel):
    preview_format: PreviewFormat
    thumbnail: bool
    printable: bool

    @classmethod
    def from_outcome(cls, outcome: ConversionOutcome) -> "ConvertResponse":
        return cls(preview_format=outcome.preview_format, thumbnail=outcome.thumbnail, printable=outcome.printable)


class DiscountLineBody(_CamelModel):
    percentage: float
    amount: float

    def to_line(self) -> DiscountLine:
        return DiscountLine(self.percentage, self.amount)


class BreakdownBody(_CamelModel):
    amount: float
    general_discount: DiscountLineBody | None
    item_discount: DiscountLineBody | None
    total: float

    def to_breakdown(self) -> Breakdown:
        return Breakdown(
            self.amount,
            self.general_discount and self.general_discount.to_line(),
            self.item_discount and self.item_discount.to_line(),
            self.total,
        )


class ComponentBody(_CamelModel):
    part_reference: str
    part_name: str
    description: str
    quantity: float
    amount: float | None
    components: list["ComponentBody"]

    def to_component(self) -> Component:
        return Component(
            self.part_reference,
            self.part_name,
            self.description,
            self.quantity,
            self.amount,
            tuple(child.to_component() for child in self.components),
        )


class ItemBody(_CamelModel):
    number: int
    part_reference: str
    part_name: str
    description: str
    quantity: float
    delivery_days: int
    unit_price: float
    total_price: float
    breakdown: BreakdownBody | None
    components: list[ComponentBody]
    own_work_amount: float | None

    def to_item(self) -> Item:
        return Item(
            self.number,
            self.part_reference,
            self.part_name,
            self.description,
            self.quantity,
            self.delivery_days,
            self.unit_price,
            self.total_price,
            self.breakdown and self.breakdown.to_breakdown(),
            tuple(component.to_component() for component in self.components),
            self.own_work_amount,
        )


class ReportModel(_CamelModel):
    number: str
    request_code: str
    customer_reference: str | None
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    expires_at: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    validity_days: int
    currency: str
    factory: str
    attention: str
    payment_terms: str | None
    notes: str | None
    items: list[ItemBody]
    subtotal: float | None
    discount_total: float | None
    final_price: float
    down_payment: DiscountLineBody | None


class ReportBody(_CamelModel):
    report: ReportModel
    upload_url: str = Field(min_length=1)

    def to_report(self) -> Report:
        data = self.report
        return Report(
            data.number,
            data.request_code,
            data.customer_reference,
            data.date,
            data.expires_at,
            data.validity_days,
            data.currency,
            data.factory,
            data.attention,
            data.payment_terms,
            data.notes,
            tuple(item.to_item() for item in data.items),
            data.subtotal,
            data.discount_total,
            data.final_price,
            data.down_payment and data.down_payment.to_line(),
        )


class ReportResponse(_CamelModel):
    size_bytes: int
