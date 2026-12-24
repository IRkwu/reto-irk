from sqlalchemy import Boolean, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.database.base import Base


class SpawnZone(Base):
    __tablename__ = "spawn_zones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    map_id: Mapped[int] = mapped_column(ForeignKey("maps.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    difficulty: Mapped[str | None] = mapped_column(String(20))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    point_x: Mapped[float | None] = mapped_column(Float)
    point_y: Mapped[float | None] = mapped_column(Float)

    map = relationship("Map", back_populates="spawn_zones")
    challenges = relationship("Challenge", back_populates="spawn_zone")
