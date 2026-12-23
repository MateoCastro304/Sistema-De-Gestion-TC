import httpx
import pytest

from app.core.errors import InvalidRequest, StorageFailed, UnsupportedFormat
from app.infrastructure.allowed_hosts import AllowedHosts
from app.infrastructure.storage import HttpStorage

HOSTS = AllowedHosts(("seaweed:8333", "bucket.s3.amazonaws.com"))
URL = "http://seaweed:8333/files/original?X-Amz-Signature=secret"


def storage(handler=lambda request: httpx.Response(200), **options):
    return HttpStorage(HOSTS, transport=httpx.MockTransport(handler), **options)


@pytest.mark.parametrize(
    "url",
    [URL, "https://bucket.s3.amazonaws.com/key", "https://bucket.s3.amazonaws.com:443/key", "http://SEAWEED:8333/key"],
)
def test_accepts_only_the_storage_host(url):
    HOSTS.ensure_allows(url)


@pytest.mark.parametrize(
    "url",
    [
        "http://postgres:5432/",
        "http://seaweed:9000/key",
        "http://seaweed/key",
        "https://bucket.s3.amazonaws.com:8443/key",
        "http://seaweed:8333@evil.example/key",
        "http://evil.example#@seaweed:8333",
        "file:///etc/passwd",
        "seaweed:8333/key",
        "http://[",
    ],
)
def test_rejects_any_other_destination(url):
    with pytest.raises(InvalidRequest):
        HOSTS.ensure_allows(url)


def test_saves_the_original(tmp_path):
    destination = tmp_path / "original.pdf"

    storage(lambda request: httpx.Response(200, content=b"%PDF")).download(URL, destination)

    assert destination.read_bytes() == b"%PDF"


def test_an_original_over_the_limit_is_rejected_for_good(tmp_path):
    big = storage(lambda request: httpx.Response(200, content=b"12345"), max_original_bytes=4)

    with pytest.raises(UnsupportedFormat):
        big.download(URL, tmp_path / "original.pdf")


def test_the_default_limit_is_the_one_of_the_uploads():
    assert storage().max_original_bytes == 52_428_800


def refuse(request):
    raise httpx.ConnectError(f"no route to {request.url}", request=request)


@pytest.mark.parametrize(
    "handler",
    [
        lambda request: httpx.Response(404),
        lambda request: httpx.Response(302, headers={"Location": "http://x"}),
        refuse,
    ],
)
def test_a_storage_failure_never_shows_the_signed_url(tmp_path, handler):
    source = tmp_path / "preview.pdf"
    source.write_bytes(b"pdf")

    for action in (
        lambda: storage(handler).download(URL, tmp_path / "original.pdf"),
        lambda: storage(handler).upload(URL, source, "application/pdf"),
    ):
        with pytest.raises(StorageFailed) as raised:
            action()
        assert "secret" not in str(raised.value)
        assert raised.value.__suppress_context__ or raised.value.__context__ is None


def test_writes_a_derivative_with_its_type_and_length(tmp_path):
    received = {}

    def handler(request):
        received.update(method=request.method, headers=request.headers, body=request.read())
        return httpx.Response(200)

    source = tmp_path / "preview.glb"
    source.write_bytes(b"glTF")

    storage(handler).upload(URL, source, "model/gltf-binary")

    assert received["method"] == "PUT"
    assert received["body"] == b"glTF"
    assert received["headers"]["Content-Type"] == "model/gltf-binary"
    assert received["headers"]["Content-Length"] == "4"
    assert "Transfer-Encoding" not in received["headers"]
