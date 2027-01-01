"""Mekan verisini dosyaya aktarır veya boş bir veritabanına yükler.

Dosyada yalnızca herkese açık mekan verisi bulunur (kullanıcı verisi yoktur)::

    python -m scripts.seed_places load      # data/izmir-mekanlar.json.gz → DB
    python -m scripts.seed_places export    # DB → dosya

``load`` tekrar çalıştırılabilir: var olan mekanlara dokunmaz.
"""

from __future__ import annotations

import argparse
import gzip
import json
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.place import Place
from app.services.place_service import _city_boundary_geom
from geoalchemy2 import Geometry

DATA_FILE = Path(__file__).resolve().parents[1] / "data" / "izmir-mekanlar.json.gz"

# Koordinat ayrıca (metin olarak) yazılır; kalanlar olduğu gibi taşınır.
COLUMNS = (
    "id",
    "slug",
    "isim",
    "kategori",
    "ziyaret_bilgisi",
    "etiketler",
    "tarihi_yapim_yili",
    "unesco",
    "kapak_foto_url",
    "aciklama",
    "aciklama_source",
    "kaynak_atif",
    "kalite_skoru",
)
BATCH = 200


def export_places(db: Session, path: Path = DATA_FILE) -> int:
    """İl sınırı içindeki yayımlanmış mekanları dosyaya yaz."""
    geom = Place.koordinat.cast(Geometry("POINT", 4326))
    rows = db.execute(
        select(
            *(getattr(Place, name) for name in COLUMNS),
            func.ST_AsEWKT(geom).label("koordinat"),
        )
        .where(
            Place.is_published.is_(True),
            func.ST_Within(geom, _city_boundary_geom(settings.DEFAULT_CITY)),
        )
        .order_by(Place.slug)
    ).mappings()
    items = [dict(row) for row in rows]
    path.parent.mkdir(exist_ok=True)
    payload = json.dumps(items, ensure_ascii=False, default=_to_json)
    # mtime=0: veri değişmediyse dosya da değişmesin.
    path.write_bytes(gzip.compress(payload.encode("utf-8"), mtime=0))
    return len(items)


def _to_json(value: object) -> object:
    return float(value) if hasattr(value, "as_tuple") else str(value)


def load_places(db: Session, path: Path = DATA_FILE) -> int:
    """Dosyadaki mekanları ekle; eklenen kayıt sayısını döndür."""
    items = json.loads(gzip.decompress(path.read_bytes()))
    added = 0
    for start in range(0, len(items), BATCH):
        result = db.execute(
            insert(Place).on_conflict_do_nothing().returning(Place.id),
            items[start : start + BATCH],
        )
        added += len(result.all())
    return added


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("command", choices=("load", "export"))
    args = parser.parse_args()
    with SessionLocal() as db:
        if args.command == "export":
            print(f"{export_places(db)} mekan yazıldı: {DATA_FILE.name}")
            return
        added = load_places(db)
        db.commit()
        total = db.scalar(select(func.count()).select_from(Place))
        print(f"{added} mekan eklendi. Veritabanındaki toplam: {total}")


if __name__ == "__main__":
    main()
