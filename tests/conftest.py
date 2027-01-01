"""Test ortamı.

API testleri gerçek bir PostgreSQL + PostGIS ister ve kayıt ekler. Yanlışlıkla
``.env`` içindeki veritabanına yazmamak için yalnızca ``TEST_POSTGRES_DB``
verildiğinde çalışır ve her zaman lokal sunucuya bağlanırlar::

    TEST_POSTGRES_DB=kulturrota_test python -m pytest
"""

from __future__ import annotations

import os

import pytest

TEST_DB = os.environ.get("TEST_POSTGRES_DB")

# ``app`` import edilmeden önce: ortam değişkenleri ``.env`` dosyasını ezer.
os.environ.update(
    POSTGRES_HOST=os.environ.get("TEST_POSTGRES_HOST", "localhost"),
    POSTGRES_PORT=os.environ.get("TEST_POSTGRES_PORT", "5432"),
    POSTGRES_USER=os.environ.get("TEST_POSTGRES_USER", "kulturrota"),
    POSTGRES_PASSWORD=os.environ.get("TEST_POSTGRES_PASSWORD", "kulturrota_dev"),
    POSTGRES_DB=TEST_DB or "test-veritabani-verilmedi",
    REDIS_HOST="localhost",
    REDIS_DB="15",
    REDIS_PASSWORD="",
    # Testler asla gerçek e-posta göndermesin.
    SMTP_HOST="",
    SMTP_USER="",
    SMTP_PASSWORD="",
)


@pytest.fixture(scope="session")
def client():
    if not TEST_DB:
        pytest.skip("TEST_POSTGRES_DB verilmedi; API testleri atlandı.")

    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app, base_url="http://testserver/api/v1") as test_client:
        yield test_client
