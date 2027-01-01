"""Boş bir üretim veritabanını kullanıma hazırlar.

Tabloları kurar, mekan verisini yükler ve Supabase'in otomatik REST API'sinin
tablolara erişimini kapatır. Bağlantı ``POSTGRES_*`` değişkenlerinden okunur;
Windows'ta ``scripts/canliya-al.ps1`` bunları sorup bu betiği çalıştırır::

    python -m scripts.setup_production_db
"""

from __future__ import annotations

from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from scripts.seed_places import load_places

# Supabase, ``public`` şemasındaki tabloları bu rollerle internete açar.
_SUPABASE_API_ROLES = ("anon", "authenticated")


def close_supabase_api(db: Session) -> list[str]:
    """Supabase REST rollerinin tablo yetkilerini kaldır.

    Uygulama veritabanına yalnızca kendi API'si üzerinden erişir. Yetkiler
    açık kalırsa ``users`` tablosu Supabase'in herkese açık anahtarıyla okunabilir.
    """
    roles = list(
        db.scalars(
            text("SELECT rolname FROM pg_roles WHERE rolname = ANY(:roles)"),
            {"roles": list(_SUPABASE_API_ROLES)},
        )
    )
    for role in roles:
        db.execute(text(f"REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {role}"))
        db.execute(
            text(f"ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM {role}")
        )
    return roles


def main() -> None:
    command.upgrade(Config("alembic.ini"), "head")
    with SessionLocal() as db:
        added = load_places(db)
        closed = close_supabase_api(db)
        db.commit()
    print(f"Tablolar hazır. {added} mekan eklendi.")
    if closed:
        print(f"Supabase REST erişimi kapatıldı: {', '.join(sorted(closed))}")


if __name__ == "__main__":
    main()
