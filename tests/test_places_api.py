"""Mekan listesi: Türkçe arama ve sayfalama."""

from __future__ import annotations

import uuid

import pytest


@pytest.fixture
def place_tag(client):
    """Aynı isim ve konumda iki kopya + benzersiz isimli bir mekan ekler."""
    from sqlalchemy import delete

    from app.db.session import SessionLocal
    from app.models.place import Place

    tag = uuid.uuid4().hex[:8]
    names = [f"İğdeli Çeşme {tag}", f"İğdeli Çeşme {tag}", f"Yüzde %{tag}"]
    with SessionLocal() as db:
        rows = [
            Place(
                slug=f"test-{tag}-{i}",
                isim={"tr": name},
                kategori=["fountain"],
                koordinat="SRID=4326;POINT(27.14 38.42)",
                is_published=True,
            )
            for i, name in enumerate(names)
        ]
        db.add_all(rows)
        db.commit()
        ids = [row.id for row in rows]
    yield tag
    with SessionLocal() as db:
        db.execute(delete(Place).where(Place.id.in_(ids)))
        db.commit()


@pytest.mark.parametrize("query", ["İğdeli Çeşme", "iğdeli çeşme", "IGDELI CESME"])
def test_search_ignores_turkish_case(client, place_tag, query):
    response = client.get("/places", params={"q": f"{query} {place_tag}"})
    assert response.status_code == 200
    assert response.json()["meta"]["total"] == 2


def test_search_finds_place_by_displayed_turkish_name(client, place_tag):
    from app.db.session import SessionLocal
    from app.models.place import Place

    with SessionLocal() as db:
        place = db.query(Place).filter_by(slug=f"test-{place_tag}-0").one()
        place.isim = {"tr": "Pergamon", "en": "Pergamon"}
        db.commit()
        place_id = str(place.id)

    found = client.get("/places", params={"q": "bergama", "limit": 2000}).json()["items"]
    match = next(item for item in found if item["id"] == place_id)
    assert match["isim"]["tr"] == "Bergama"


def test_search_treats_percent_literally(client, place_tag):
    found = client.get("/places", params={"q": f"%{place_tag}"}).json()
    assert found["meta"]["total"] == 1


def test_last_page_reports_no_more_even_with_duplicates(client, place_tag):
    body = client.get("/places", params={"q": f"çeşme {place_tag}"}).json()
    assert len(body["items"]) == 1  # kopya tekilleştirildi
    assert body["meta"]["has_more"] is False


def test_pages_cover_all_places_without_overlap(client, place_tag):
    pages = [
        client.get(
            "/places", params={"q": place_tag, "limit": 1, "offset": offset}
        ).json()
        for offset in range(3)
    ]
    assert len({page["items"][0]["id"] for page in pages}) == 3
    assert [page["meta"]["has_more"] for page in pages] == [True, True, False]
