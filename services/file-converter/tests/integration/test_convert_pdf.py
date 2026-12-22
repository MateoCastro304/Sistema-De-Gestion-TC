"""Conversión de un PDF."""


def test_writes_first_page_thumbnail_and_a_copy_of_the_pdf(
    client, storage, make_job, open_thumbnail
):
    job = make_job("pdf")

    response = client.post("/convert", json=job.payload)

    assert response.status_code == 200
    assert response.json() == {"previewFormat": "PDF", "thumbnail": True, "printable": False}
    # Solo miniatura y vista: el imprimible no se escribe.
    assert storage.put_targets() == sorted([job.thumbnail_target, job.preview_target])

    preview = storage.upload(job.preview_target)
    assert preview.content_type == "application/pdf"
    assert preview.body == job.original

    thumbnail = open_thumbnail(storage.upload(job.thumbnail_target)).convert("RGB")
    red, green, blue = thumbnail.getpixel((thumbnail.width // 2, thumbnail.height // 2))
    # La primera página es roja y la segunda azul.
    assert red > 150 and green < 100 and blue < 100
