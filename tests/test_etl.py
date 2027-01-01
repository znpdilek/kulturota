"""ETL: UNESCO etiketi, tekrar çalıştırma ve kopya birleştirme."""

from __future__ import annotations

import uuid
from datetime import date

import pytest

from etl.config import CITY_BBOXES
from etl.dedup.deduper import dedup_records
from etl.dedup.merger import merge_cluster
from etl.normalize.overpass_normalizer import _is_unesco
from etl.normalize.schema import RawPlace


@pytest.fixture
def db(client):
    """Test veritabanında oturum; test sonunda her şey geri alınır."""
    from app.db.session import SessionLocal

    with SessionLocal() as session:
        yield session
        session.rollback()


def _record(source: str, source_id: str, **extra) -> RawPlace:
    values = {
        "name_tr": "Deneme Kalesi",
        "lat": 38.42,
        "lng": 27.14,
        "canonical_categories": ["castle"],
        **extra,
    }
    return RawPlace(source=source, source_id=source_id, **values)


@pytest.mark.parametrize(
    ("tags", "expected"),
    [
        ({"ref:whc": "1018"}, True),
        ({"heritage:operator": "whc"}, True),
        ({"heritage:operator": "kvtb; WHC"}, True),
        ({"heritage": "2", "heritage:operator": "kvtb"}, False),
        ({}, False),
    ],
)
def test_osm_unesco_tags(tags, expected):
    assert _is_unesco(tags) is expected


def test_merge_keeps_unesco_from_any_source():
    merged, lineage = merge_cluster(
        [_record("wikidata", "Q1"), _record("osm", "way/1", unesco=True)]
    )
    assert merged.unesco is True
    assert lineage["unesco"] == "osm"


@pytest.mark.parametrize(
    ("name", "lat", "lng"), [("Efes", 37.941, 27.341), ("Bergama", 39.132, 27.184)]
)
def test_unesco_sites_are_inside_etl_area(name, lat, lng):
    assert any(box.contains(lat, lng) for box in CITY_BBOXES.values()), name


def test_second_run_updates_instead_of_duplicating(db):
    from etl.load.gold_writer import write_clusters_to_gold

    source_id = f"way/{uuid.uuid4().hex}"
    first, _ = write_clusters_to_gold(
        db, dedup_records([_record("osm", source_id)]).clusters
    )
    first[0].isim = {"tr": "Elle düzeltilmiş ad"}
    db.flush()

    second, _ = write_clusters_to_gold(
        db,
        dedup_records([_record("osm", source_id, name_en="Test Castle", unesco=True)]).clusters,
    )
    assert second[0].id == first[0].id
    assert second[0].isim == {"tr": "Elle düzeltilmiş ad", "en": "Test Castle"}
    assert second[0].unesco is True


def test_merge_moves_user_content_to_remaining_place(db):
    from app.models.place import Place
    from app.models.review import Review
    from app.models.user import User
    from scripts.merge_duplicate_places import find_duplicate_groups, merge_group

    tag = uuid.uuid4().hex[:8]
    places = [
        Place(
            slug=f"kopya-{tag}{suffix}",
            isim={"tr": "Kopya"},
            kategori=["museum"],
            koordinat="SRID=4326;POINT(27.14 38.42)",
            kaynak_atif=[{"src": "wikidata", "id": f"Q-{tag}"}, *more],
        )
        for suffix, more in (("", []), ("-2", [{"src": "osm", "id": f"way/{tag}"}]))
    ]
    user = User(
        username=f"u_{tag}",
        email=f"{tag}@kulturrota.example.com",
        password_hash="x",
        birth_date=date(1995, 5, 5),
    )
    db.add_all([*places, user])
    db.flush()
    review = Review(place_id=places[0].id, user_id=user.id, rating=5)
    db.add(review)
    db.flush()
    plain_id, richer_id = places[0].id, places[1].id

    (group,) = find_duplicate_groups(places)
    keeper = merge_group(db, group)

    db.refresh(review)
    assert keeper.id == richer_id
    assert keeper.slug == f"kopya-{tag}"
    assert keeper.merged_from == [plain_id]
    assert review.place_id == richer_id
