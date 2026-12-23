"""Conversión de fotos e imágenes."""

import pytest


@pytest.mark.parametrize(
    ("extension", "content_type"),
    [("jpg", "image/jpeg"), ("jpeg", "image/jpeg"), ("png", "image/png")],
)
def test_writes_a_reduced_thumbnail_and_the_same_image(
    client, storage, make_job, open_thumbnail, extension, content_type
):
    job = make_job(extension)

    response = client.post("/convert", json=job.payload)

    assert response.status_code == 200
    assert response.json() == {"previewFormat": "IMAGE", "thumbnail": True, "printable": False}
    assert storage.put_targets() == sorted([job.thumbnail_target, job.preview_target])

    preview = storage.upload(job.preview_target)
    assert preview.content_type == content_type
    assert preview.body == job.original

    thumbnail = open_thumbnail(storage.upload(job.thumbnail_target))
    # El original mide 800 x 600.
    assert thumbnail.width < 800 and thumbnail.height < 600
