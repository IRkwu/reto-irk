import json
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_LAYOUT_BYTES = 16_384

OverlayTestKind = Literal[
    "dino_tamed",
    "dino_untamed",
    "life_increased",
    "life_decreased",
    "challenge_completed",
    "challenge_lost",
]


class OverlayLayoutInput(BaseModel):
    layout: dict[str, Any]
    source: str = Field(min_length=1, max_length=64)

    @field_validator("layout")
    @classmethod
    def limit_size(cls, layout: dict[str, Any]) -> dict[str, Any]:
        if len(json.dumps(layout, allow_nan=False).encode()) > MAX_LAYOUT_BYTES:
            raise ValueError("El diseño es demasiado grande")
        return layout


class OverlayLayoutRead(BaseModel):
    player_id: int
    revision: int
    layout: dict[str, Any] | None

    model_config = ConfigDict(from_attributes=True)


class OverlayTestInput(BaseModel):
    kind: OverlayTestKind


class OverlayTestRead(BaseModel):
    delivered: bool
