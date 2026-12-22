"""Comportamiento del servicio: salud, un trabajo a la vez y reintento."""

import pytest


def test_health(client):
    assert client.get("/health").status_code == 200


def test_health_answers_while_a_job_is_running(client, held_job):
    _, running_response = held_job

    response = client.get("/health")

    assert response.status_code == 200
    assert not running_response.done()


def test_rejects_a_request_while_a_job_is_running(client, storage, make_job, held_job):
    running_job, running_response = held_job
    other_job = make_job("png")

    busy = client.post("/convert", json=other_job.payload)
    storage.release.set()
    finished = running_response.result(timeout=60)

    assert busy.status_code == 503
    assert other_job.original_target not in storage.downloads
    # El trabajo en curso termina como si nada.
    assert finished.status_code == 200
    assert storage.put_targets() == sorted(
        [running_job.thumbnail_target, running_job.preview_target]
    )
    # Liberado el servicio, el reintento entra.
    assert client.post("/convert", json=other_job.payload).status_code == 200


@pytest.mark.parametrize("extension", ["pdf", "stl"])
def test_converting_again_writes_to_the_same_urls(client, storage, make_job, extension):
    job = make_job(extension)

    first = client.post("/convert", json=job.payload)
    second = client.post("/convert", json=job.payload)

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json() == first.json()
    assert storage.put_targets() == sorted(
        2 * [job.thumbnail_target, job.preview_target]
    )
    for target in (job.thumbnail_target, job.preview_target):
        before, after = storage.uploads_to(target)
        assert after.content_type == before.content_type
