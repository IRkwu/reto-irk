from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.database.base import Base


class PlayerBanner(Base):
    __tablename__ = "player_banners"

    player_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("players.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    tone: Mapped[str] = mapped_column(String(20), nullable=False)
    dino_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("dinos.id", ondelete="SET NULL"), nullable=True, index=True
    )

    player = relationship("Player", back_populates="banner")
    dino = relationship("Dino", lazy="joined")
