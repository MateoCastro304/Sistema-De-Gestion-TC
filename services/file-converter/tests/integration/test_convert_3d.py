"""Conversión de modelos 3D: CAD y mallas."""

import pytest

DRACO = "KHR_draco_mesh_compression"
TRIANGLES = 4


def _primitives(gltf: dict) -> list[dict]:
    return [primitive for mesh in gltf.get("meshes", []) for primitive in mesh["primitives"]]


def _assert_glb_derivatives(response, storage, job, open_thumbnail) -> bytes:
    assert response.status_code == 200
    assert response.json() == {"previewFormat": "GLB", "thumbnail": True, "printable": False}
    assert storage.put_targets() == sorted([job.thumbnail_target, job.preview_target])

    thumbnail = open_thumbnail(storage.upload(job.thumbnail_target))
    # El render tiene que mostrar el modelo, no solo el fondo.
    assert any(low < high for low, high in thumbnail.convert("RGBA").getextrema())

    preview = storage.upload(job.preview_target)
    assert preview.content_type == "model/gltf-binary"
    return preview.body


@pytest.mark.parametrize("extension", ["step", "stp", "iges", "igs"])
def test_cad_model_becomes_a_draco_glb_with_thumbnail(
    client, storage, make_job, open_thumbnail, read_glb, extension
):
    job = make_job(extension)

    response = client.post("/convert", json=job.payload)

    gltf = read_glb(_assert_glb_derivatives(response, storage, job, open_thumbnail))
    triangles = [p for p in _primitives(gltf) if p.get("mode", TRIANGLES) == TRIANGLES]
    assert DRACO in gltf.get("extensionsUsed", [])
    assert triangles
    assert all(DRACO in primitive.get("extensions", {}) for primitive in triangles)


@pytest.mark.parametrize("extension", ["stl", "obj"])
def test_mesh_becomes_a_glb_with_thumbnail(
    client, storage, make_job, open_thumbnail, read_glb, extension
):
    job = make_job(extension)

    response = client.post("/convert", json=job.payload)

    gltf = read_glb(_assert_glb_derivatives(response, storage, job, open_thumbnail))
    assert _primitives(gltf)
