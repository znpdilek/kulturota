"""JWT anahtarının ortam değişkeninden okunması."""

from __future__ import annotations

import uuid

from app.core import keys, security
from app.core.config import settings
from app.core.enums import TokenType, UserRole
from scripts.generate_jwt_key import generate


def test_single_line_env_key_signs_and_verifies(monkeypatch):
    monkeypatch.setattr(settings, "JWT_PRIVATE_KEY", generate())
    monkeypatch.setattr(keys, "_cache", {})
    user_id = uuid.uuid4()
    token, _, _ = security.create_access_token(subject=user_id, role=UserRole.USER)
    payload = security.decode_token(token, expected_type=TokenType.ACCESS)
    assert payload["sub"] == str(user_id)
