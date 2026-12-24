from sqlalchemy import JSON, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from src.database.base import Base


class PlayerOverlayLayout(Base):
    __tablename__ = "player_overlay_layouts"

    player_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("players.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    revision: Mapped[int] = mapped_column(Integer, nullable=False)
    layout: Mapped[dict] = mapped_column(JSON, nullable=False)
