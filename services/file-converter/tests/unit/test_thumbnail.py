import pytest
from PIL import Image

from app.core.pipelines.thumbnail import Thumbnailer


def write(image, work_dir):
    return Image.open(Thumbnailer().write(image, work_dir))


@pytest.mark.parametrize(
    ("size", "expected"),
    [((1920, 1080), (480, 270)), ((600, 1200), (240, 480)), ((480, 100), (480, 100)), ((64, 48), (64, 48))],
)
def test_fits_in_480_px_without_ever_enlarging(tmp_path, size, expected):
    thumbnail = write(Image.new("RGB", size), tmp_path)

    assert thumbnail.format == "PNG"
    assert thumbnail.size == expected


@pytest.mark.parametrize(("mode", "expected"), [("CMYK", "RGB"), ("P", "RGB"), ("RGBA", "RGBA"), ("L", "L")])
def test_is_saved_in_a_mode_a_browser_shows(tmp_path, mode, expected):
    assert write(Image.new(mode, (10, 10)), tmp_path).mode == expected


def test_keeps_the_transparency_of_a_palette_image(tmp_path):
    image = Image.new("P", (10, 10))
    image.info["transparency"] = 0

    assert write(image, tmp_path).mode == "RGBA"


def test_turns_a_phone_photo_upright(tmp_path):
    exif = Image.Exif()
    exif[0x0112] = 6  # Orientation: girar 90°.
    source = tmp_path / "photo.jpg"
    Image.new("RGB", (800, 600)).save(source, exif=exif)

    with Image.open(source) as photo:
        thumbnail = write(photo, tmp_path)

    assert thumbnail.size == (360, 480)
