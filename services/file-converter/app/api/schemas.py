"""El pedido y la respuesta de `POST /convert`, con los nombres que usa el backend."""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.core.convert import ConvertRequest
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
