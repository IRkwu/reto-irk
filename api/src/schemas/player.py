from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict

BannerTone = Literal["blood", "abyss", "forest", "canyon", "dunes", "nebula"]


class PlayerBannerInput(BaseModel):
    tone: BannerTone
    dino_id: int | None = None


class BannerDinoRead(BaseModel):
    id: int
    name: str
    image_url: str | None

    model_config = ConfigDict(from_attributes=True)


class PlayerBannerRead(BaseModel):
    tone: BannerTone
    dino: BannerDinoRead | None

    model_config = ConfigDict(from_attributes=True)


class PlayerCreate(BaseModel):
    name: str
    icon_url: str | None = None
    is_active: bool = True
    banner: PlayerBannerInput | None = None

class PlayerUpdate(BaseModel):
    name: str | None = None
    icon_url: str | None = None
    is_active: bool | None = None
    banner: PlayerBannerInput | None = None

class PlayerRead(BaseModel):
    id: int
    name: str
    icon_url: str | None = None
    is_active: bool
    banner: PlayerBannerRead | None = None
    created_at: date
    updated_at: date

    model_config = ConfigDict(from_attributes=True)

class PlayerStatsRead(BaseModel):
    id: int
    name: str
    icon_url: str | None = None
    is_active: bool
    challenges_participated: int
    challenges_completed: int
    dinos_tamed: int
    dinos_not_tamed: int
    dinos_tamed_percentage: float
    dinos_not_tamed_percentage: float

    model_config = ConfigDict(from_attributes=True)
