"""
Favoriler Endpoint'leri
=======================
Kullanıcının mekan favorileri (``favorites`` tablosu — PRD §10.2).

* ``GET    /v1/favorites``             — favori mekan listesi (PlaceSummary).
* ``PUT    /v1/favorites/{place_id}``  — favoriye ekle (idempotent).
* ``DELETE /v1/favorites/{place_id}``  — favoriden çıkar (idempotent).
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.api.rate_limit import rate_limit
from app.core.config import settings
from app.core.exceptions import ProblemDetailsError
from app.models.favorite import Favorite
from app.models.place import Place
from app.schemas.place import PlaceSummary
from app.services.place_service import _summary_of

AUTH_LIMIT = settings.RATE_LIMIT_AUTH_PER_MIN

router = APIRouter(prefix="/favorites", tags=["favorites"])


class FavoriteListResponse(BaseModel):
    items: list[PlaceSummary]
    total: int


def _get_published_place(db, place_id: uuid.UUID) -> Place:
    place = db.get(Place, place_id)
    if place is None or not place.is_published:
        raise ProblemDetailsError(
            status=404,
            title="Not Found",
            detail="Mekan bulunamadı.",
            code="places.not_found",
        )
    return place


@router.get(
    "",
    response_model=FavoriteListResponse,
    summary="Favori mekanlarım",
    dependencies=[Depends(rate_limit("favorites.list", limit=AUTH_LIMIT))],
)
def list_favorites(user: CurrentUser, db: DbSession) -> FavoriteListResponse:
    rows = db.scalars(
        select(Place)
        .join(Favorite, Favorite.place_id == Place.id)
        .where(Favorite.user_id == user.id, Place.is_published.is_(True))
        .order_by(Favorite.created_at.desc())
    ).all()
    items = [_summary_of(p) for p in rows]
    return FavoriteListResponse(items=items, total=len(items))


@router.put(
    "/{place_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Mekanı favorilere ekle (idempotent)",
    dependencies=[Depends(rate_limit("favorites.add", limit=AUTH_LIMIT))],
    response_class=Response,
)
def add_favorite(place_id: uuid.UUID, user: CurrentUser, db: DbSession) -> Response:
    _get_published_place(db, place_id)
    existing = db.get(Favorite, {"user_id": user.id, "place_id": place_id})
    if existing is None:
        db.add(Favorite(user_id=user.id, place_id=place_id))
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete(
    "/{place_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Mekanı favorilerden çıkar (idempotent)",
    dependencies=[Depends(rate_limit("favorites.remove", limit=AUTH_LIMIT))],
    response_class=Response,
)
def remove_favorite(place_id: uuid.UUID, user: CurrentUser, db: DbSession) -> Response:
    existing = db.get(Favorite, {"user_id": user.id, "place_id": place_id})
    if existing is not None:
        db.delete(existing)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
