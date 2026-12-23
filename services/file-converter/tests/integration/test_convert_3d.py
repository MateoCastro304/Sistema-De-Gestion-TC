"""Conversión de modelos 3D: CAD y mallas."""

import hashlib

import pytest

DRACO = "KHR_draco_mesh_compression"
TRIANGLES = 4
# Hasta este tamaño inclusive, la miniatura se dibuja del modelo; por encima es una genérica.
RENDERED_THUMBNAIL_MAX_BYTES = 10_485_760


def _primitives(gltf: dict) -> list[dict]:
    return [primitive for mesh in gltf.get("meshes", []) for primitive in mesh["primitives"]]


def _triangle_count(gltf: dict) -> int:
    accessors = [
        primitive.get("indices", primitive["attributes"]["POSITION"])
        for primitive in _primitives(gltf)
        if primitive.get("mode", TRIANGLES) == TRIANGLES
    ]
    return sum(gltf["accessors"][accessor]["count"] for accessor in accessors) // 3


# --- Relleno de archivos, sin cambiar el modelo que describen ---


def _comment_lines(size: int, opening: bytes, closing: bytes) -> bytes:
    """Arma exactamente `size` bytes de comentarios, en líneas de 80."""
    line = opening + b"x" * (79 - len(opening) - len(closing)) + closing + b"\n"
    count, rest = divmod(size, len(line))
    return line * count + b"\n" * rest


def _pad_step(content: bytes, extra: int) -> bytes:
    head, separator, tail = content.partition(b"DATA;")
    assert separator
    return head + _comment_lines(extra, b"/* ", b" */") + separator + tail


def _pad_iges(content: bytes, extra: int) -> bytes:
    """Agrega líneas a la sección de inicio (texto libre) y corrige su total en el cierre."""
    lines = content.splitlines()
    assert lines[-1][72:73] == b"T"
    start_count = sum(line[72:73] == b"S" for line in lines)
    size = len(content) + extra
    # Los registros miden 80 columnas: lo que sobra se completa con fines de línea CRLF.
    added, rest = divmod(size - sum(len(line) + 1 for line in lines), 81)
    total = start_count + added
    lines[-1] = lines[-1][:1] + b"%7d" % total + lines[-1][8:]
    padding = [
        b"%-72sS%7d" % (b"padding", number) + (b"\r" if number - start_count <= rest else b"")
        for number in range(start_count + 1, total + 1)
    ]
    lines[start_count:start_count] = padding
    return b"".join(line + b"\n" for line in lines)


def _pad_stl(content: bytes, extra: int) -> bytes:
    name, separator, facets = content.partition(b"\n")
    return name + b" " * extra + separator + facets


def _pad_obj(content: bytes, extra: int) -> bytes:
    return content + _comment_lines(extra, b"# ", b"")


PADDERS = {
    "step": _pad_step,
    "stp": _pad_step,
    "iges": _pad_iges,
    "igs": _pad_iges,
    "stl": _pad_stl,
    "obj": _pad_obj,
}


def _pad(extension: str, content: bytes, size: int) -> bytes:
    padded = PADDERS[extension](content, size - len(content))
    assert len(padded) == size
    return padded


# --- Conversión ---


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


@pytest.fixture
def convert_model(client, storage, open_thumbnail, read_glb):
    """Convierte un 3D y devuelve la huella de los píxeles de su miniatura y el JSON del GLB."""

    def run(job) -> tuple[tuple, dict]:
        response = client.post("/convert", json=job.payload)

        assert response.status_code == 200
        assert response.json() == {"previewFormat": "GLB", "thumbnail": True, "printable": False}
        image = open_thumbnail(storage.upload(job.thumbnail_target)).convert("RGBA")
        preview = storage.upload(job.preview_target)
        assert preview.content_type == "model/gltf-binary"
        fingerprint = (image.size, hashlib.sha256(image.tobytes()).hexdigest())
        return fingerprint, read_glb(preview.body)

    return run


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


@pytest.mark.parametrize("extension", ["step", "stp", "iges", "igs", "stl", "obj"])
def test_large_models_share_a_generic_thumbnail_and_keep_their_own_glb(
    make_job, sample, second_model, convert_model, extension
):
    size = RENDERED_THUMBNAIL_MAX_BYTES + 1
    first = make_job(extension, data=_pad(extension, sample(extension), size))
    second = make_job(extension, data=_pad(extension, second_model(extension), size))

    first_thumbnail, first_glb = convert_model(first)
    second_thumbnail, second_glb = convert_model(second)

    assert first_thumbnail == second_thumbnail
    # Cada GLB es el de su modelo: las dos formas tienen distinta cantidad de triángulos.
    assert _triangle_count(first_glb) > 0
    assert _triangle_count(second_glb) > 0
    assert _triangle_count(first_glb) != _triangle_count(second_glb)


@pytest.mark.parametrize("extension", ["step", "iges", "stl", "obj"])
def test_thumbnail_is_drawn_from_the_model_up_to_the_size_limit(
    make_job, sample, convert_model, extension
):
    model = sample(extension)
    at_limit = _pad(extension, model, RENDERED_THUMBNAIL_MAX_BYTES)
    over_limit = _pad(extension, model, RENDERED_THUMBNAIL_MAX_BYTES + 1)

    small_thumbnail, small_glb = convert_model(make_job(extension))
    at_limit_thumbnail, at_limit_glb = convert_model(make_job(extension, data=at_limit))
    over_limit_thumbnail, over_limit_glb = convert_model(make_job(extension, data=over_limit))

    assert at_limit_thumbnail == small_thumbnail
    assert over_limit_thumbnail != small_thumbnail
    # El relleno no cambia el modelo, y el GLB se genera igual a los dos lados del límite.
    assert _triangle_count(at_limit_glb) == _triangle_count(small_glb)
    assert _triangle_count(over_limit_glb) == _triangle_count(small_glb)
    assert over_limit_glb.get("extensionsUsed") == small_glb.get("extensionsUsed")
