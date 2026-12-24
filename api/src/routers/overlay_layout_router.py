from anyio import from_thread
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.core.security import get_current_admin
from src.database.session import get_db
from src.repositories import overlay_layout_repository as layout_repo
from src.repositories import player_repository as player_repo
from src.schemas.overlay_layout import (
    OverlayLayoutInput,
    OverlayLayoutRead,
    OverlayTestInput,
    OverlayTestRead,
)
from src.utils.overlay_sockets import overlay_sockets

router = APIRouter(tags=["overlay layouts"])


def _player_not_found() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Jugador no encontrado")


@router.get("/overlay-layouts", response_model=list[OverlayLayoutRead])
def list_overlay_layouts(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> list[OverlayLayoutRead]:
    return layout_repo.list_overlay_layouts(db)


@router.put("/overlay-layouts/{player_id}", response_model=OverlayLayoutRead)
def save_overlay_layout(
    player_id: int,
    layout_data: OverlayLayoutInput,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> OverlayLayoutRead:
    with db.begin():
        saved = layout_repo.save_overlay_layout(db, player_id, layout_data.layout)

        if saved is None:
            raise _player_not_found()

        result = OverlayLayoutRead.model_validate(saved)

    from_thread.run(overlay_sockets.send_layout, result.model_dump(), layout_data.source)
    return result


@router.post("/overlay-layouts/{player_id}/test", response_model=OverlayTestRead)
def test_overlay_alert(
    player_id: int,
    test_data: OverlayTestInput,
    current_user: dict = Depends(get_current_admin),
) -> OverlayTestRead:
    return OverlayTestRead(delivered=from_thread.run(overlay_sockets.send_test, player_id, test_data.kind))


@router.get("/public/overlay-layouts/{player_id}", response_model=OverlayLayoutRead)
def get_public_overlay_layout(player_id: int, db: Session = Depends(get_db)) -> OverlayLayoutRead:
    saved = layout_repo.get_overlay_layout(db, player_id)

    if saved is not None:
        return saved

    if player_repo.get_player(db, player_id) is None:
        raise _player_not_found()

    return OverlayLayoutRead(player_id=player_id, revision=0, layout=None)
