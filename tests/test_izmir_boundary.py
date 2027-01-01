"""İzmir il sınırı poligonu doğrulama testleri.

PRD §8.4 + D1 — pilot il İzmir. ``IZMIR_BOUNDARY_WKT`` poligonunun İzmir
ilçelerini içerip komşu il (Manisa, Aydın, Balıkesir) yerleşimlerini dışarıda
bıraktığını doğrular. Harici bağımlılık gerektirmemesi için point-in-polygon
testi saf Python (ray casting) ile yapılır.

Çalıştırma::

    pytest tests/test_izmir_boundary.py -v
"""

from __future__ import annotations

import re

from app.core.config import settings

# (isim, lon, lat) — İzmir içinde olması gerekenler
IZMIR_PLACES = [
    ("Konak / İzmir merkez", 27.128, 38.419),
    ("Efes Antik Kenti (Selçuk)", 27.341, 37.941),
    ("Meryem Ana Evi", 27.333, 37.912),
    ("Bergama / Pergamon", 27.184, 39.132),
    ("Asklepion", 27.166, 39.119),
    ("Çeşme Kalesi", 26.302, 38.323),
    ("Alaçatı", 26.373, 38.280),
    ("Karaburun", 26.511, 38.637),
    ("Foça", 26.755, 38.670),
    ("Dikili", 26.888, 39.071),
    ("Çandarlı / Pitane", 26.933, 38.936),
    ("Kınık", 27.383, 39.088),
    ("Menemen", 27.069, 38.607),
    ("Kemalpaşa", 27.417, 38.428),
    ("Ödemiş", 27.972, 38.231),
    ("Birgi", 28.060, 38.250),
    ("Kiraz", 28.205, 38.230),
    ("Beydağ", 28.211, 38.085),
    ("Tire", 27.735, 38.089),
    ("Bayındır", 27.648, 38.219),
    ("Sığacık / Teos", 26.785, 38.180),
    ("Gümüldür", 27.071, 38.073),
    ("Urla / Klazomenai", 26.770, 38.357),
    ("Erythrai (Ildırı)", 26.480, 38.384),
    ("Şirince", 27.434, 37.944),
    ("Claros", 27.192, 38.005),
    ("Metropolis (Torbalı)", 27.341, 38.130),
    ("Aliağa / Kyme", 26.937, 38.876),
    ("Larisa (Buruncuk)", 27.038, 38.733),
]

# Komşu illerde olup KESİNLİKLE dışarıda kalması gerekenler
NEIGHBOR_PLACES = [
    ("Sardes (Manisa)", 28.040, 38.488),
    ("Salihli (Manisa)", 28.139, 38.481),
    ("Turgutlu (Manisa)", 27.700, 38.495),
    ("Manisa merkez", 27.426, 38.612),
    ("Akhisar / Thyatira (Manisa)", 27.837, 38.918),
    ("Soma (Manisa)", 27.609, 39.188),
    ("Alaşehir / Philadelphia (Manisa)", 28.517, 38.351),
    ("Kuşadası (Aydın)", 27.261, 37.858),
    ("Söke (Aydın)", 27.402, 37.752),
    ("Priene (Aydın)", 27.297, 37.660),
    ("Milet (Aydın)", 27.281, 37.530),
    ("Didim / Apollon Tapınağı (Aydın)", 27.256, 37.385),
    ("Aydın merkez / Tralleis", 27.845, 37.852),
    ("Magnesia (Aydın)", 27.527, 37.853),
    ("Nysa (Aydın)", 28.148, 37.902),
    ("Nazilli (Aydın)", 28.323, 37.917),
    ("Ayvalık (Balıkesir)", 26.686, 39.319),
]


def _parse_wkt_polygon(wkt: str) -> list[tuple[float, float]]:
    inner = re.search(r"POLYGON\s*\(\(\s*(.*?)\s*\)\)", wkt, re.S).group(1)
    pts = []
    for pair in inner.split(","):
        lon, lat = pair.split()
        pts.append((float(lon), float(lat)))
    return pts


def _point_in_polygon(lon: float, lat: float, poly: list[tuple[float, float]]) -> bool:
    """Ray casting algoritması (kenar üzerindeki noktalar 'içeride' sayılmaz)."""
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > lat) != (yj > lat):
            x_cross = (xj - xi) * (lat - yi) / (yj - yi) + xi
            if lon < x_cross:
                inside = not inside
        j = i
    return inside


POLY = _parse_wkt_polygon(settings.IZMIR_BOUNDARY_WKT)


def test_izmir_places_inside():
    errors = [
        name
        for name, lon, lat in IZMIR_PLACES
        if not _point_in_polygon(lon, lat, POLY)
    ]
    assert not errors, f"İzmir içinde olması gereken noktalar dışarıda: {errors}"


def test_neighbor_places_outside():
    errors = [
        name
        for name, lon, lat in NEIGHBOR_PLACES
        if _point_in_polygon(lon, lat, POLY)
    ]
    assert not errors, f"Dışarıda olması gereken komşu il noktaları içeride: {errors}"


def test_polygon_is_closed():
    assert POLY[0] == POLY[-1], "WKT poligonu kapalı olmalı (ilk nokta == son nokta)."
