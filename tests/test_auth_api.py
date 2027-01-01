"""Hesap güvenliği: doğrulama bağlantısı, giriş hataları ve çıkış."""

from __future__ import annotations

import uuid

import pytest

PASSWORD = "GuvenliSifre!2026"


@pytest.fixture
def account(client):
    """Kayıtlı ama e-postası doğrulanmamış hesap."""
    suffix = uuid.uuid4().hex[:10]
    response = client.post(
        "/auth/register",
        json={
            "email": f"test-{suffix}@kulturrota.example.com",
            "username": f"test_{suffix}",
            "password": PASSWORD,
            "birth_date": "1995-05-05",
            "kvkk_consent": True,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def _verify(client, token: str):
    return client.post("/auth/verify-email", json={"token": token})


def test_resend_does_not_leak_token_or_account_existence(client, account):
    known = client.post("/auth/resend-verification", json={"email": account["email"]})
    unknown = client.post(
        "/auth/resend-verification", json={"email": "yok@kulturrota.example.com"}
    )
    for response in (known, unknown):
        assert response.status_code == 200
        body = response.json()
        assert body["verification_token"] == ""
        assert body["verification_url"] == ""
        assert body["user_id"] == ""
    assert known.json()["message"] == unknown.json()["message"]


def test_resend_returns_link_only_with_correct_password_in_demo_mode(client, account):
    def resend(password: str) -> str:
        return client.post(
            "/auth/resend-verification",
            json={"email": account["email"], "password": password},
        ).json()["verification_token"]

    assert resend("yanlis-sifre") == ""
    assert _verify(client, resend(PASSWORD)).status_code == 200


def test_verification_link_is_single_use(client, account):
    first = _verify(client, account["verification_token"])
    assert first.status_code == 200

    second = _verify(client, account["verification_token"])
    assert second.status_code == 400
    assert second.json()["code"] == "auth.already_verified"
    assert "access_token" not in second.json()


def test_login_error_does_not_reveal_account(client, account):
    wrong_password = client.post(
        "/auth/login", json={"identifier": account["email"], "password": "yanlis-sifre"}
    )
    unknown_user = client.post(
        "/auth/login",
        json={"identifier": "yok@kulturrota.example.com", "password": "yanlis-sifre"},
    )
    assert wrong_password.status_code == unknown_user.status_code == 401
    assert wrong_password.json() == unknown_user.json()


def test_logout_revokes_refresh_token(client, account):
    refresh = _verify(client, account["verification_token"]).json()["refresh_token"]
    assert client.post("/auth/logout", json={"refresh_token": refresh}).status_code == 204
    assert client.post("/auth/refresh", json={"refresh_token": refresh}).status_code == 401
