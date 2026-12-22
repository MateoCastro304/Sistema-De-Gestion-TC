"""Conversión de planos DXF y DWG."""

import pytest


@pytest.mark.parametrize("extension", ["dxf", "dwg"])
def test_writes_a_pdf_of_the_drawing_and_its_thumbnail(
    client, storage, make_job, open_thumbnail, extension
):
    job = make_job(extension)

    response = client.post("/convert", json=job.payload)

    assert response.status_code == 200
    assert response.json() == {"previewFormat": "PDF", "thumbnail": True, "printable": False}
    assert storage.put_targets() == sorted([job.thumbnail_target, job.preview_target])

    preview = storage.upload(job.preview_target)
    assert preview.content_type == "application/pdf"
    assert preview.body.startswith(b"%PDF-")
    assert b"%%EOF" in preview.body[-1024:]

    thumbnail = open_thumbnail(storage.upload(job.thumbnail_target))
    # Una miniatura de un solo color sería una hoja en blanco.
    assert any(low < high for low, high in thumbnail.convert("RGBA").getextrema())
