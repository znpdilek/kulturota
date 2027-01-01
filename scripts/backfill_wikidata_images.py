"""
Wikidata Görsel Backfill
========================
``kapak_foto_url`` alanı boş olan mekanlar için, ``kaynak_atif`` içindeki
Wikidata QID'si üzerinden P18 (görsel) claim'ini çekip Wikimedia Commons
URL'sini yazar.

* Lisans: Commons görselleri özgür lisanslıdır (CC0/CC-BY/...); atıf zaten
  ``kaynak_atif`` bloğunda mevcut (PRD §20).
* API: ``wbgetentities`` 50 QID/istek destekler; istekler arasında 1 sn
  beklenir (Wikidata etiquette).

Çalıştırma (proje kökünde, venv aktifken)::

    python -m scripts.backfill_wikidata_images            # yaz
    python -m scripts.backfill_wikidata_images --dry-run  # sadece raporla
"""

from __future__ import annotations

import argparse
import logging
import sys
import time
from urllib.parse import quote

import httpx
from geoalchemy2.shape import to_shape
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.place import Place

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger("backfill_images")

WIKIDATA_API = "https://www.wikidata.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
# Konum aramasında mekanın çevresinde bakılacak yarıçap (metre)
GEOSEARCH_RADIUS_M = 250
BATCH = 50
HEADERS = {
    # Wikimedia User-Agent politikası: araç adı + İLETİŞİM bilgisi zorunlu;
    # iletişim bilgisi olmayan istekler 403 Forbidden ile reddediliyor.
    # https://meta.wikimedia.org/wiki/User-Agent_policy
    "User-Agent": (
        "KulturRotaBot/1.0 (https://github.com/znpdilek/kulturota) "
        "python-httpx"
    ),
    "Accept": "application/json",
}
# Görseli boyutlandırılmış servis et (sayfa hızını korur, orijinal dev olabilir)
THUMB_WIDTH = 800

# Geosearch hata teşhisi yalnızca ilk seferde loglanır
_GEOSEARCH_ERR_SHOWN = False


def _commons_filepath_url(filename: str) -> str:
    title = filename.replace(" ", "_")
    return (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        f"{quote(title)}?width={THUMB_WIDTH}"
    )


def _qid_of(place: Place) -> str | None:
    for row in place.kaynak_atif or []:
        if row.get("src") == "wikidata" and str(row.get("id", "")).startswith("Q"):
            return row["id"]
    return None


def _fetch_p18(qids: list[str]) -> dict[str, str]:
    """QID → P18 dosya adı eşlemesi (P18'i olmayanlar sözlükte yer almaz)."""
    resp = httpx.get(
        WIKIDATA_API,
        params={
            "action": "wbgetentities",
            "ids": "|".join(qids),
            "props": "claims",
            "format": "json",
        },
        headers=HEADERS,
        timeout=30,
    )
    resp.raise_for_status()
    entities = resp.json().get("entities", {})
    out: dict[str, str] = {}
    for qid, ent in entities.items():
        claims = (ent or {}).get("claims", {})
        p18 = claims.get("P18") or []
        for claim in p18:
            value = (
                claim.get("mainsnak", {})
                .get("datavalue", {})
                .get("value")
            )
            if isinstance(value, str) and value:
                out[qid] = value
                break
    return out


def _geosearch_image(lat: float, lng: float) -> str | None:
    """Wikimedia Commons'ta koordinatın çevresindeki ilk uygun fotoğrafı bul.

    Wikidata P18'i olmayan mekanlar için ikinci kaynak: Commons'a konum
    etiketiyle yüklenmiş fotoğraflar (CC lisanslı). 250 m yarıçap, mekana
    ait olma olasılığı yüksek ilk jpg/png sonucu alınır.
    """
    try:
        resp = httpx.get(
            COMMONS_API,
            params={
                "action": "query",
                "list": "geosearch",
                "gscoord": f"{lat}|{lng}",
                "gsradius": GEOSEARCH_RADIUS_M,
                "gsnamespace": 6,  # File:
                "gslimit": 5,
                "format": "json",
            },
            headers=HEADERS,
            timeout=20,
        )
        resp.raise_for_status()
        results = resp.json().get("query", {}).get("geosearch", [])
    except httpx.HTTPStatusError as exc:
        # İlk hatada sunucunun açıklamasını göster (teşhis için)
        global _GEOSEARCH_ERR_SHOWN  # noqa: PLW0603
        if not _GEOSEARCH_ERR_SHOWN:
            _GEOSEARCH_ERR_SHOWN = True
            logger.warning(
                "Commons %s yanıtı: %s",
                exc.response.status_code,
                exc.response.text[:300],
            )
        return None
    except httpx.HTTPError:
        return None

    for row in results:
        title = row.get("title", "")  # "File:Foo.jpg"
        lower = title.lower()
        if not title.startswith("File:"):
            continue
        if not lower.endswith((".jpg", ".jpeg", ".png")):
            continue
        return _commons_filepath_url(title[len("File:"):])
    return None


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="DB'ye yazma")
    parser.add_argument(
        "--no-geosearch",
        action="store_true",
        help="Commons konum aramasını (2. aşama) atla; sadece Wikidata P18 kullan.",
    )
    args = parser.parse_args()

    db = SessionLocal()
    try:
        places = db.scalars(
            select(Place).where(Place.kapak_foto_url.is_(None))
        ).all()
        logger.info("Görseli olmayan mekan: %d", len(places))

        by_qid: dict[str, list[Place]] = {}
        for p in places:
            qid = _qid_of(p)
            if qid:
                by_qid.setdefault(qid, []).append(p)
        qids = list(by_qid)
        logger.info("Wikidata QID'si olan: %d", len(qids))

        updated = 0
        for i in range(0, len(qids), BATCH):
            chunk = qids[i : i + BATCH]
            try:
                images = _fetch_p18(chunk)
            except httpx.HTTPError as exc:
                logger.warning("Batch %d hata, atlanıyor: %s", i // BATCH, exc)
                continue
            for qid, filename in images.items():
                url = _commons_filepath_url(filename)
                for place in by_qid[qid]:
                    place.kapak_foto_url = url
                    updated += 1
            logger.info(
                "Batch %d/%d: %d görsel bulundu (toplam güncellenen: %d)",
                i // BATCH + 1,
                (len(qids) + BATCH - 1) // BATCH,
                len(images),
                updated,
            )
            if not args.dry_run:
                db.commit()
            time.sleep(1.0)

        logger.info("1. aşama (Wikidata P18) bitti: %d mekan güncellendi.", updated)

        # --- 2. aşama: Commons konum araması (P18'i olmayanlar için) --------
        geo_updated = 0
        if not args.no_geosearch:
            remaining = db.scalars(
                select(Place).where(Place.kapak_foto_url.is_(None))
            ).all()
            logger.info(
                "2. aşama (Commons konum araması): %d mekan taranacak "
                "(~%d dk sürer)...",
                len(remaining),
                max(1, len(remaining) // 100),
            )
            for i, place in enumerate(remaining, start=1):
                try:
                    shp = to_shape(place.koordinat)
                    lat, lng = shp.y, shp.x
                except Exception:  # noqa: BLE001
                    continue
                url = _geosearch_image(lat, lng)
                if url:
                    place.kapak_foto_url = url
                    geo_updated += 1
                if i % 50 == 0:
                    logger.info(
                        "  %d/%d tarandı (bulunan: %d)", i, len(remaining), geo_updated
                    )
                    if not args.dry_run:
                        db.commit()
                time.sleep(0.5)  # Commons API nezaket beklemesi
            if not args.dry_run:
                db.commit()
            logger.info("2. aşama bitti: %d mekana konumdan görsel bulundu.", geo_updated)

        total_updated = updated + geo_updated
        if args.dry_run:
            db.rollback()
            logger.info("DRY-RUN bitti: %d mekan güncellenirdi.", total_updated)
        else:
            logger.info("Bitti: toplam %d mekana görsel yazıldı.", total_updated)
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
