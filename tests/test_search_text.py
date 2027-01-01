"""Türkçe karaktere duyarsız arama metni."""

from __future__ import annotations

import pytest

from app.services.place_service import fold_search_text


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("İzmir", "izmir"),
        ("IZMIR", "izmir"),
        ("ızmır", "izmir"),
        ("I\u0307zmir", "izmir"),  # birleşik noktalı İ
        ("Çeşme", "cesme"),
        ("  Kızlarağası Hanı ", "kizlaragasi hani"),
        ("", ""),
    ],
)
def test_fold_search_text(raw: str, expected: str) -> None:
    assert fold_search_text(raw) == expected
