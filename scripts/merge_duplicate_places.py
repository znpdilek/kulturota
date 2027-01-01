"""Aynı kaynak kaydından iki kez yazılmış mekanları tek kayıtta birleştirir.

``kaynak_atif`` içinde aynı kaynak kimliğini (ör. Wikidata ``Q232615``) taşıyan
mekanlar kopyadır. En çok kaynağı olan kayıt kalır; rota durakları, yorumlar,
fotoğraflar ve favoriler ona taşınır, diğerleri silinir.

Varsayılan olarak yalnızca rapor verir; yazmak için ``--apply`` gerekir::

    python -m scripts.merge_duplicate_places
    python -m scripts.merge_duplicate_places --apply
"""

from __future__ import annotations

import argparse
import uuid
from collections import defaultdict

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.favorite import Favorite
from app.models.merge_decision_log import MergeDecisionLog
from app.models.opening_hours import OpeningHours
from app.models.photo import Photo
from app.models.place import Place
from app.models.place_tag import PlaceTag
from app.models.review import Review
from app.models.route_stop import RouteStop


def find_duplicate_groups(places: list[Place]) -> list[list[Place]]:
    """Ortak kaynak kimliği taşıyan mekanları grupla (zincirleme eşleşme dahil)."""
    parent = {p.id: p.id for p in places}

    def root(place_id: uuid.UUID) -> uuid.UUID:
        while parent[place_id] != place_id:
            place_id = parent[place_id]
        return place_id

    first_seen: dict[tuple[str, str], uuid.UUID] = {}
    for place in places:
        for entry in place.kaynak_atif or []:
            other = first_seen.setdefault((entry["src"], entry["id"]), place.id)
            parent[root(place.id)] = root(other)

    groups: dict[uuid.UUID, list[Place]] = defaultdict(list)
    for place in places:
        groups[root(place.id)].append(place)
    return [group for group in groups.values() if len(group) > 1]


def _move_unique_per_user(db: Session, model, keeper: Place, loser: Place) -> None:
    """Kullanıcı başına tek satırlı tabloları taşı.

    Kullanıcı iki kopyada da kayıt bıraktıysa kalan mekandaki satırı geçerlidir;
    diğeri silinen kopyayla birlikte gider.
    """
    already = select(model.user_id).where(model.place_id == keeper.id)
    db.execute(
        update(model)
        .where(model.place_id == loser.id, model.user_id.not_in(already))
        .values(place_id=keeper.id)
        .execution_options(synchronize_session=False)
    )


def merge_group(db: Session, group: list[Place]) -> Place:
    """Grubu tek mekana indir ve kalan kaydı döndür."""
    keeper, *losers = sorted(
        group, key=lambda p: (-len(p.kaynak_atif or []), p.created_at, str(p.id))
    )
    # "-2" ekli adres yerine gruptaki en kısa slug kullanılır.
    slug = min((p.slug for p in group), key=lambda s: (len(s), s))

    for loser in losers:
        for model in (RouteStop, Photo, MergeDecisionLog):
            db.execute(
                update(model)
                .where(model.place_id == loser.id)
                .values(place_id=keeper.id)
                .execution_options(synchronize_session=False)
            )
        for model in (Review, Favorite):
            _move_unique_per_user(db, model, keeper, loser)
        # Çalışma saati ve etiketler kaynaktan gelir: kalan kayıtta yoksa taşınır.
        for model in (OpeningHours, PlaceTag):
            has_rows = db.scalar(
                select(func.count()).select_from(model).where(model.place_id == keeper.id)
            )
            if not has_rows:
                db.execute(
                    update(model)
                    .where(model.place_id == loser.id)
                    .values(place_id=keeper.id)
                    .execution_options(synchronize_session=False)
                )

        keeper.isim = {**(loser.isim or {}), **(keeper.isim or {})}
        keeper.kategori = list(dict.fromkeys([*keeper.kategori, *loser.kategori]))
        keeper.unesco = keeper.unesco or loser.unesco
        keeper.aciklama = keeper.aciklama or loser.aciklama
        keeper.aciklama_source = keeper.aciklama_source or loser.aciklama_source
        keeper.kapak_foto_url = keeper.kapak_foto_url or loser.kapak_foto_url
        if keeper.tarihi_yapim_yili is None:
            keeper.tarihi_yapim_yili = loser.tarihi_yapim_yili
        known = {(a["src"], a["id"]) for a in keeper.kaynak_atif or []}
        keeper.kaynak_atif = [
            *(keeper.kaynak_atif or []),
            *(a for a in loser.kaynak_atif or [] if (a["src"], a["id"]) not in known),
        ]

    keeper.merged_from = [*(keeper.merged_from or []), *(p.id for p in losers)]
    db.execute(
        delete(Place)
        .where(Place.id.in_([p.id for p in losers]))
        .execution_options(synchronize_session=False)
    )
    for loser in losers:
        db.expunge(loser)
    keeper.slug = slug
    db.flush()
    return keeper


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--apply", action="store_true", help="Değişiklikleri kaydet.")
    args = parser.parse_args()

    with SessionLocal() as db:
        places = list(db.scalars(select(Place).order_by(Place.created_at, Place.id)))
        groups = find_duplicate_groups(places)
        extra = sum(len(group) - 1 for group in groups)
        print(f"Mekan: {len(places)}  Kopya grubu: {len(groups)}  Silinecek kopya: {extra}")
        if not args.apply:
            print("Hiçbir şey değiştirilmedi. Uygulamak için: --apply")
            return
        for group in groups:
            merge_group(db, group)
        db.commit()
        print(f"Tamamlandı. Kalan mekan: {db.scalar(select(func.count()).select_from(Place))}")


if __name__ == "__main__":
    main()
