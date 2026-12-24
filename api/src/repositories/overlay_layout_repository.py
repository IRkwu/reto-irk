from sqlalchemy import update
from sqlalchemy.orm import Session

from src.models.player import Player
from src.models.player_overlay_layout import PlayerOverlayLayout


def list_overlay_layouts(db: Session) -> list[PlayerOverlayLayout]:
    return db.query(PlayerOverlayLayout).order_by(PlayerOverlayLayout.player_id.asc()).all()


def get_overlay_layout(db: Session, player_id: int) -> PlayerOverlayLayout | None:
    return db.get(PlayerOverlayLayout, player_id)


def save_overlay_layout(db: Session, player_id: int, layout: dict) -> PlayerOverlayLayout | None:
    player = db.query(Player.id).filter(Player.id == player_id).with_for_update().one_or_none()

    if player is None:
        return None

    updated = db.execute(
        update(PlayerOverlayLayout)
        .where(PlayerOverlayLayout.player_id == player_id)
        .values(revision=PlayerOverlayLayout.revision + 1, layout=layout)
        .execution_options(synchronize_session=False)
    )

    if not updated.rowcount:
        db.add(PlayerOverlayLayout(player_id=player_id, revision=1, layout=layout))
        db.flush()

    return db.get(PlayerOverlayLayout, player_id, populate_existing=True)
