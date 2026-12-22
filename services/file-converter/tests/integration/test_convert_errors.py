"""Errores de `POST /convert`: falla definitiva, pedido rechazado y falla de infraestructura."""

import pytest

GARBAGE = b"esto no es un archivo valido\n" * 20
URL_FIELDS = ["originalUrl", "thumbnailUploadUrl", "previewUploadUrl"]


def _assert_definitive_failure(response, storage) -> None:
    assert response.status_code == 422
    body = response.json()
    assert set(body) == {"message"}
    assert isinstance(body["message"], str) and body["message"].strip()
    assert storage.uploads == []


def _assert_rejected(response, *storages) -> None:
    assert response.status_code == 400
    for storage in storages:
        assert storage.downloads == []
        assert storage.uploads == []


def _assert_infrastructure_failure(response) -> None:
    assert 500 <= response.status_code < 600


class TestUnconvertibleFile:
    @pytest.mark.parametrize(
        "extension", ["pdf", "dwg", "dxf", "step", "iges", "stl", "obj", "jpg", "png"]
    )
    def test_damaged_file(self, client, storage, make_job, extension):
        job = make_job(extension, data=GARBAGE)

        response = client.post("/convert", json=job.payload)

        _assert_definitive_failure(response, storage)

    @pytest.mark.parametrize("extension", ["jpg", "png"])
    def test_truncated_image(self, client, storage, make_job, sample, extension):
        content = sample(extension)
        job = make_job(extension, data=content[: len(content) // 2])

        response = client.post("/convert", json=job.payload)

        _assert_definitive_failure(response, storage)

    @pytest.mark.parametrize(
        ("extension", "actual"),
        [
            ("pdf", "png"),
            ("png", "jpg"),
            ("jpg", "pdf"),
            ("step", "stl"),
            ("dxf", "pdf"),
            ("obj", "png"),
        ],
    )
    def test_content_of_another_format(
        self, client, storage, make_job, sample, extension, actual
    ):
        job = make_job(extension, data=sample(actual))

        response = client.post("/convert", json=job.payload)

        _assert_definitive_failure(response, storage)

    @pytest.mark.parametrize("extension", ["sldprt", "xlsx", "zip"])
    def test_extension_without_converter(self, client, storage, make_job, extension):
        job = make_job(extension, data=GARBAGE)

        response = client.post("/convert", json=job.payload)

        _assert_definitive_failure(response, storage)


class TestMalformedRequest:
    @pytest.mark.parametrize("field", ["fileId", "extension", *URL_FIELDS])
    def test_missing_field(self, client, storage, make_job, field):
        payload = make_job("png").payload
        del payload[field]

        response = client.post("/convert", json=payload)

        _assert_rejected(response, storage)

    @pytest.mark.parametrize(
        ("field", "value"),
        [
            ("fileId", "no-es-un-uuid"),
            ("extension", 5),
            ("originalUrl", 123),
            ("thumbnailUploadUrl", None),
            ("previewUploadUrl", ["http://example.test/preview"]),
        ],
    )
    def test_invalid_value(self, client, storage, make_job, field, value):
        payload = make_job("png").payload
        payload[field] = value

        response = client.post("/convert", json=payload)

        _assert_rejected(response, storage)

    @pytest.mark.parametrize("body", [b"{no es json", b"[]", b'"pdf"'])
    def test_body_that_is_not_a_json_object(self, client, storage, body):
        response = client.post(
            "/convert", content=body, headers={"Content-Type": "application/json"}
        )

        _assert_rejected(response, storage)


class TestForeignHost:
    @pytest.mark.parametrize("field", URL_FIELDS)
    def test_url_of_another_host(self, client, storage, other_storage, make_job, field):
        job = make_job("png")
        # El otro host también tiene el original: si se aceptara la URL, la conversión andaría.
        other_storage.objects[job.original_target] = job.original
        job.payload[field] = job.payload[field].replace(storage.host, other_storage.host)

        response = client.post("/convert", json=job.payload)

        _assert_rejected(response, storage, other_storage)

    def test_allowed_host_used_as_credentials(
        self, client, storage, other_storage, make_job
    ):
        job = make_job("png")
        other_storage.objects[job.original_target] = job.original
        # Lo que va antes de la arroba no es el host.
        job.payload["originalUrl"] = (
            f"http://{storage.host}@{other_storage.host}{job.original_target}"
        )

        response = client.post("/convert", json=job.payload)

        _assert_rejected(response, storage, other_storage)


class TestInfrastructureFailure:
    @pytest.mark.parametrize("status", [403, 404, 500])
    def test_original_cannot_be_downloaded(self, client, storage, make_job, status):
        job = make_job("png")
        storage.failures[("GET", job.original_target)] = status

        response = client.post("/convert", json=job.payload)

        _assert_infrastructure_failure(response)
        assert storage.uploads == []

    @pytest.mark.parametrize("derivative", ["thumbnail_target", "preview_target"])
    def test_upload_fails_and_the_retry_succeeds(
        self, client, storage, make_job, derivative
    ):
        job = make_job("png")
        storage.failures[("PUT", getattr(job, derivative))] = 500

        response = client.post("/convert", json=job.payload)

        _assert_infrastructure_failure(response)

        storage.failures.clear()
        assert client.post("/convert", json=job.payload).status_code == 200

    def test_storage_is_unreachable(self, client, storage, make_job):
        job = make_job("png")
        storage.close()

        response = client.post("/convert", json=job.payload)

        _assert_infrastructure_failure(response)
