"""The guard must refuse anything that could be a real database."""
import pytest

from app.core.config import get_settings
from conftest import TEST_DATABASE_URL, UNREACHABLE_URL, check_test_database_url


def test_accepts_local_test_database():
    url = "postgresql+psycopg2://postgres@127.0.0.1:55440/justice_tracker_test"
    assert check_test_database_url(url) == url


@pytest.mark.parametrize(
    "url",
    [
        "postgresql://user@db.example.com/justice_tracker_test",
        "postgresql://user@localhost/justice_tracker",
        "postgresql://user@localhost/justice_tracker_test?host=db.example.com",
        "postgresql:///justice_tracker_test",
        "sqlite:///local_test",
        "not a url",
    ],
)
def test_refuses_anything_else(url):
    with pytest.raises(ValueError):
        check_test_database_url(url)


def test_app_uses_the_test_database():
    assert get_settings().database_url == (TEST_DATABASE_URL or UNREACHABLE_URL)
