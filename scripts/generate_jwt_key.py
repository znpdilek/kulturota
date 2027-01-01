"""``JWT_PRIVATE_KEY`` ortam değişkeni için tek satırlık RSA anahtarı üretir."""

from __future__ import annotations

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa


def generate() -> str:
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    ).decode()
    return pem.strip().replace("\n", "\\n")


if __name__ == "__main__":
    print(generate())
