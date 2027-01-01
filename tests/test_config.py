"""Veritabanı şifresindeki özel karakterler bağlantı adresini bozmamalı."""

from __future__ import annotations

from sqlalchemy.engine import make_url

from app.core.config import Settings


def test_database_url_escapes_password():
    password = "p@s/s%25:#x?"
    url = make_url(Settings(POSTGRES_PASSWORD=password, POSTGRES_HOST="db").DATABASE_URL)
    assert url.password == password
    assert url.host == "db"
