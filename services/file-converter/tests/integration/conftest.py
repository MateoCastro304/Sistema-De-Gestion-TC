"""Fixtures de integración: la app HTTP real contra un almacenamiento falso local."""

import io
import json
import struct
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.config import Settings
from app.main import create_app

FIXTURES_DIR = Path(__file__).resolve().parent.parent / "fixtures"
THUMBNAIL_MAX_SIDE = 480
# Tope para una descarga retenida: si el servicio no atiende en paralelo, el test falla en vez de colgarse.
HOLD_LIMIT_SECONDS = 20


@dataclass
class Upload:
    target: str
    content_type: str | None
    body: bytes


@dataclass
class Job:
    payload: dict
    original: bytes
    original_target: str
    thumbnail_target: str
    preview_target: str
    printable_target: str


class FakeStorage:
    """Servidor HTTP que hace de S3: sirve originales con GET y guarda cada PUT.

    Un "target" es la ruta con su query: como en una URL firmada, tiene que llegar intacta.
    """

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}
        self.downloads: list[str] = []
        self.uploads: list[Upload] = []
        self.failures: dict[tuple[str, str], int] = {}
        self.held = threading.Event()
        self.release = threading.Event()
        self._held_target: str | None = None
        self._closed = False
        self._server = ThreadingHTTPServer(("127.0.0.1", 0), self._build_handler())
        threading.Thread(target=self._server.serve_forever, daemon=True).start()

    @property
    def host(self) -> str:
        return f"127.0.0.1:{self._server.server_port}"

    def url(self, target: str) -> str:
        return f"http://{self.host}{target}"

    def hold(self, target: str) -> None:
        """Deja sin responder el GET de `target` hasta que se active `release`."""
        self._held_target = target

    def put_targets(self) -> list[str]:
        return sorted(upload.target for upload in self.uploads)

    def uploads_to(self, target: str) -> list[Upload]:
        return [upload for upload in self.uploads if upload.target == target]

    def upload(self, target: str) -> Upload:
        found = self.uploads_to(target)
        assert len(found) == 1, f"se esperaba un PUT en {target} y hubo {len(found)}"
        return found[0]

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        self.release.set()
        self._server.shutdown()
        self._server.server_close()

    def _build_handler(self) -> type[BaseHTTPRequestHandler]:
        storage = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def do_GET(self) -> None:
                storage.downloads.append(self.path)
                if self.path == storage._held_target:
                    storage.held.set()
                    storage.release.wait(HOLD_LIMIT_SECONDS)
                failure = storage.failures.get(("GET", self.path))
                if failure:
                    self._reply(failure)
                elif self.path in storage.objects:
                    self._reply(200, storage.objects[self.path])
                else:
                    self._reply(404)

            def do_PUT(self) -> None:
                length = self.headers.get("Content-Length")
                if length is None:
                    # S3 no acepta un PUT firmado sin Content-Length.
                    self.close_connection = True
                    self._reply(411)
                    return
                body = self.rfile.read(int(length))
                failure = storage.failures.get(("PUT", self.path))
                if failure:
                    self._reply(failure)
                    return
                storage.uploads.append(Upload(self.path, self.headers.get("Content-Type"), body))
                self._reply(200)

            def _reply(self, status: int, body: bytes = b"") -> None:
                self.send_response(status)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *args: object) -> None:
                pass

        return Handler


# --- Archivos de prueba, generados al correr ---


def _save_image(image: Image.Image, image_format: str, **options: object) -> bytes:
    buffer = io.BytesIO()
    image.save(buffer, format=image_format, **options)
    return buffer.getvalue()


def _picture() -> Image.Image:
    image = Image.new("RGB", (800, 600), (240, 240, 240))
    ImageDraw.Draw(image).rectangle((200, 150, 600, 450), fill=(20, 90, 160))
    return image


def _pdf() -> bytes:
    # Dos páginas de colores distintos para reconocer cuál se usó en la miniatura.
    first = Image.new("RGB", (600, 800), (200, 30, 30))
    second = Image.new("RGB", (600, 800), (30, 30, 200))
    return _save_image(first, "PDF", save_all=True, append_images=[second])


def _dxf() -> bytes:
    import ezdxf

    document = ezdxf.new("R2010", setup=True)
    document.header["$INSUNITS"] = 4  # milímetros
    modelspace = document.modelspace()
    modelspace.add_lwpolyline([(0, 0), (100, 0), (100, 60), (0, 60)], close=True)
    modelspace.add_circle((50, 30), radius=15)
    stream = io.StringIO()
    document.write(stream)
    return stream.getvalue().encode("utf-8")


def _cylinder():
    from OCP.BRepPrimAPI import BRepPrimAPI_MakeCylinder

    return BRepPrimAPI_MakeCylinder(10.0, 30.0).Shape()


def _box():
    from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox

    return BRepPrimAPI_MakeBox(40.0, 15.0, 5.0).Shape()


def _step(shape, path: Path) -> bytes:
    from OCP.IFSelect import IFSelect_ReturnStatus
    from OCP.STEPControl import STEPControl_AsIs, STEPControl_Writer

    writer = STEPControl_Writer()
    writer.Transfer(shape, STEPControl_AsIs)
    assert writer.Write(str(path)) == IFSelect_ReturnStatus.IFSelect_RetDone
    return path.read_bytes()


def _iges(shape, path: Path) -> bytes:
    from OCP.IGESControl import IGESControl_Writer

    writer = IGESControl_Writer()
    writer.AddShape(shape)
    writer.ComputeModel()
    assert writer.Write(str(path))
    return path.read_bytes()


# Mallas con las caras orientadas hacia afuera: un tetraedro y una barra chata.
_TETRAHEDRON = (
    ((0, 0, 0), (20, 0, 0), (0, 20, 0), (0, 0, 20)),
    ((0, 2, 1), (0, 1, 3), (0, 3, 2), (1, 2, 3)),
)
_BAR = (
    tuple((x, y, z) for z in (0, 5) for y in (0, 15) for x in (0, 40)),
    (
        (0, 2, 3),
        (0, 3, 1),
        (4, 5, 7),
        (4, 7, 6),
        (0, 1, 5),
        (0, 5, 4),
        (2, 6, 7),
        (2, 7, 3),
        (0, 4, 6),
        (0, 6, 2),
        (1, 3, 7),
        (1, 7, 5),
    ),
)


def _stl(vertices: tuple, faces: tuple) -> bytes:
    lines = ["solid model"]
    for face in faces:
        lines += ["facet normal 0 0 0", "outer loop"]
        lines += ["vertex {} {} {}".format(*vertices[index]) for index in face]
        lines += ["endloop", "endfacet"]
    lines.append("endsolid model")
    return ("\n".join(lines) + "\n").encode("ascii")


def _obj(vertices: tuple, faces: tuple) -> bytes:
    lines = ["v {} {} {}".format(*vertex) for vertex in vertices]
    lines += ["f {} {} {}".format(*(index + 1 for index in face)) for face in faces]
    return ("\n".join(lines) + "\n").encode("ascii")


def _dwg() -> bytes:
    path = FIXTURES_DIR / "drawing.dwg"
    if not path.is_file():
        pytest.skip(
            "falta tests/fixtures/drawing.dwg: un DWG no se puede generar por código; "
            "hay que versionar uno chico y sin datos de clientes"
        )
    return path.read_bytes()


@pytest.fixture(scope="session")
def sample(tmp_path_factory: pytest.TempPathFactory):
    """Devuelve el contenido de un archivo válido de la extensión pedida."""
    directory = tmp_path_factory.mktemp("samples")
    builders = {
        "pdf": _pdf,
        "dxf": _dxf,
        "dwg": _dwg,
        "step": lambda: _step(_cylinder(), directory / "cylinder.step"),
        "stp": lambda: _step(_cylinder(), directory / "cylinder.stp"),
        "iges": lambda: _iges(_cylinder(), directory / "cylinder.iges"),
        "igs": lambda: _iges(_cylinder(), directory / "cylinder.igs"),
        "stl": lambda: _stl(*_TETRAHEDRON),
        "obj": lambda: _obj(*_TETRAHEDRON),
        "jpg": lambda: _save_image(_picture(), "JPEG"),
        "jpeg": lambda: _save_image(_picture(), "JPEG"),
        "png": lambda: _save_image(_picture(), "PNG"),
    }
    cache: dict[str, bytes] = {}

    def build(extension: str) -> bytes:
        if extension not in cache:
            cache[extension] = builders[extension]()
        return cache[extension]

    return build


@pytest.fixture(scope="session")
def second_model(tmp_path_factory: pytest.TempPathFactory):
    """Devuelve un modelo 3D con otra forma que el de `sample`, en la extensión pedida."""
    directory = tmp_path_factory.mktemp("second_models")

    def build(extension: str) -> bytes:
        path = directory / f"box.{extension}"
        if extension in ("step", "stp"):
            return _step(_box(), path)
        if extension in ("iges", "igs"):
            return _iges(_box(), path)
        return {"stl": _stl, "obj": _obj}[extension](*_BAR)

    return build


# --- App, almacenamiento y pedidos ---


@pytest.fixture
def storage():
    fake = FakeStorage()
    yield fake
    fake.close()


@pytest.fixture
def other_storage():
    """Un segundo almacenamiento, en un host que la configuración no permite."""
    fake = FakeStorage()
    yield fake
    fake.close()


@pytest.fixture
def client(storage: FakeStorage):
    app = create_app(Settings(allowed_hosts=(storage.host,)))
    # Un error no controlado llega como 500, igual que en el servicio levantado.
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client


@pytest.fixture
def make_job(storage: FakeStorage, sample):
    """Publica un original y arma el pedido de `POST /convert` con sus URL firmadas."""

    def build(extension: str, data: bytes | None = None) -> Job:
        original = sample(extension) if data is None else data
        file_id = str(uuid.uuid4())

        def target(name: str) -> str:
            return f"/files/{file_id}/{name}?X-Amz-Credential=test%2Fs3&X-Amz-Signature=abc123"

        original_target = target(f"original.{extension}")
        thumbnail_target = target("thumbnail.png")
        preview_target = target("preview")
        printable_target = target("printable.pdf")
        storage.objects[original_target] = original
        payload = {
            "fileId": file_id,
            "extension": extension,
            "originalUrl": storage.url(original_target),
            "thumbnailUploadUrl": storage.url(thumbnail_target),
            "previewUploadUrl": storage.url(preview_target),
            "printableUploadUrl": storage.url(printable_target),
        }
        return Job(
            payload,
            original,
            original_target,
            thumbnail_target,
            preview_target,
            printable_target,
        )

    return build


@pytest.fixture
def held_job(client: TestClient, storage: FakeStorage, make_job):
    """Deja un trabajo en curso: el servicio queda esperando el original."""
    job = make_job("png")
    storage.hold(job.original_target)
    with ThreadPoolExecutor(max_workers=1) as pool:
        response = pool.submit(client.post, "/convert", json=job.payload)
        try:
            assert storage.held.wait(timeout=30), "el servicio no llegó a pedir el original"
            yield job, response
        finally:
            storage.release.set()


# --- Lectura de los derivados ---


@pytest.fixture
def open_thumbnail():
    """Abre una miniatura subida y controla lo que vale para todos los formatos."""

    def read(upload: Upload) -> Image.Image:
        assert upload.content_type == "image/png"
        image = Image.open(io.BytesIO(upload.body))
        assert image.format == "PNG"
        image.load()
        assert max(image.size) <= THUMBNAIL_MAX_SIDE
        return image

    return read


@pytest.fixture
def read_glb():
    """Valida la cabecera de un GLB y devuelve su bloque JSON."""

    def read(data: bytes) -> dict:
        magic, version, length = struct.unpack_from("<4sII", data, 0)
        assert (magic, version, length) == (b"glTF", 2, len(data))
        chunk_length, chunk_type = struct.unpack_from("<I4s", data, 12)
        assert chunk_type == b"JSON"
        return json.loads(data[20 : 20 + chunk_length])

    return read
