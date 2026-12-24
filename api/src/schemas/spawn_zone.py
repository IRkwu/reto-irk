from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from src.core.zone_difficulty import ZoneDifficulty

MapPercent = Annotated[float, Field(ge=0, le=100)]

class SpawnZonePoint(BaseModel):
    point_x: MapPercent | None = None
    point_y: MapPercent | None = None

    @model_validator(mode="after")
    def require_both_coordinates(self) -> Self:
        sent = self.model_fields_set & {"point_x", "point_y"}
        if len(sent) == 1 or (self.point_x is None) != (self.point_y is None):
            raise ValueError("El punto necesita las dos coordenadas")
        return self

class SpawnZoneCreate(SpawnZonePoint):
    map_id: int
    name: str
    difficulty: ZoneDifficulty | None = None
    is_active: bool = True

class SpawnZoneUpdate(SpawnZonePoint):
    map_id: int | None = None
    name: str | None = None
    difficulty: ZoneDifficulty | None = None
    is_active: bool | None = None

class SpawnZoneRead(BaseModel):
    id: int
    map_id: int
    name: str
    difficulty: str | None
    is_active: bool
    point_x: float | None
    point_y: float | None

    model_config = ConfigDict(from_attributes=True)
