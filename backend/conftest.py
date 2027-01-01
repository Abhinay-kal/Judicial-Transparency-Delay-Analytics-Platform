"""Shared test setup. Tests never use the configured application database.

Database tests need a throwaway Postgres, given through TEST_DATABASE_URL:

    docker run --rm -d --name court-test-db -p 127.0.0.1:55440:5432 \
        -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=justice_tracker_test postgres:16
    TEST_DATABASE_URL=postgresql+psycopg2://postgres@127.0.0.1:55440/justice_tracker_test pytest -q

Without TEST_DATABASE_URL those tests are skipped and the rest still run.
"""
import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError
from sqlalchemy.orm import Session

ALLOWED_TEST_HOSTS = {"localhost", "127.0.0.1", "db"}
# Nothing listens on port 1, so a test that forgets its fixture fails instead of writing data.
UNREACHABLE_URL = "postgresql+psycopg2://nobody@127.0.0.1:1/unconfigured_test"


def check_test_database_url(raw_url: str) -> str:
    """Return the URL if it is clearly a throwaway test database, else raise ValueError."""
    try:
        url = make_url(raw_url)
    except ArgumentError:
        raise ValueError("TEST_DATABASE_URL is not a valid database URL") from None
    if url.get_backend_name() != "postgresql":
        raise ValueError("TEST_DATABASE_URL must be a Postgres database")
    # Query options such as ?host= can override the host and database checked below.
    if url.query:
        raise ValueError("TEST_DATABASE_URL must not contain query options")
    if url.host not in ALLOWED_TEST_HOSTS:
        raise ValueError(f"TEST_DATABASE_URL host must be one of {sorted(ALLOWED_TEST_HOSTS)}")
    if not (url.database or "").endswith("_test"):
        raise ValueError("TEST_DATABASE_URL database name must end with '_test'")
    return raw_url


TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "")
if TEST_DATABASE_URL:
    try:
        check_test_database_url(TEST_DATABASE_URL)
    except ValueError as error:
        pytest.exit(f"Refusing to run tests: {error}", returncode=4)

# Set before any app import: the app builds its engine from this, and it overrides .env.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL or UNREACHABLE_URL


@pytest.fixture(scope="session")
def test_engine():
    """Create the app's tables in an empty test database and drop them afterwards."""
    if not TEST_DATABASE_URL:
        pytest.skip("TEST_DATABASE_URL is not set")
    from app.models import Case

    metadata = Case.metadata
    engine = create_engine(TEST_DATABASE_URL)
    with engine.begin() as connection:
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
    metadata.drop_all(engine)
    metadata.create_all(engine)
    yield engine
    metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def db_session(test_engine):
    """Give each test a session whose changes, even committed ones, are undone afterwards."""
    with test_engine.connect() as connection:
        transaction = connection.begin()
        session = Session(
            bind=connection, autoflush=False, join_transaction_mode="create_savepoint"
        )
        try:
            yield session
        finally:
            session.close()
            transaction.rollback()
