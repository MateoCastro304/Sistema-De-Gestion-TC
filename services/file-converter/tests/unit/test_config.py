import pytest

from app.config import ConfigurationError, Settings


def test_the_default_job_timeout_is_shorter_than_the_backend_wait():
    assert Settings(allowed_hosts=("seaweed:8333",)).job_timeout_seconds < 120


def test_reads_the_hosts_and_limits_from_the_environment():
    settings = Settings.from_env(
        {
            "CONVERTER_ALLOWED_HOSTS": " seaweed:8333 , bucket.s3.amazonaws.com ",
            "CONVERTER_JOB_TIMEOUT_SECONDS": "45",
            "CONVERTER_JOB_MEMORY_MB": "512",
        }
    )

    assert settings == Settings(("seaweed:8333", "bucket.s3.amazonaws.com"), 45.0, 512)


@pytest.mark.parametrize(
    "env",
    [
        {},
        {"CONVERTER_ALLOWED_HOSTS": " , "},
        {"CONVERTER_ALLOWED_HOSTS": "seaweed:8333", "CONVERTER_JOB_TIMEOUT_SECONDS": "600"},
        {"CONVERTER_ALLOWED_HOSTS": "seaweed:8333", "CONVERTER_JOB_TIMEOUT_SECONDS": "mucho"},
        {"CONVERTER_ALLOWED_HOSTS": "seaweed:8333", "CONVERTER_JOB_MEMORY_MB": "-1"},
    ],
)
def test_does_not_start_with_an_unsafe_configuration(env):
    with pytest.raises(ConfigurationError):
        Settings.from_env(env)
