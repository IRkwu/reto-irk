from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, field_validator

from src.schemas.challenge_player import ChallengePlayerRead
from src.schemas.dino import DinoRead

class ChallengeDinoAssignmentCreate(BaseModel):
    challenge_id: int
    player_id: int
    dino_id: int
    is_tamed: bool = False

class ChallengeDinoAssignmentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    player_id: int | None = None
    dino_id: int | None = None

    @field_validator("player_id", "dino_id")
    @classmethod
    def required_if_present(cls, value):
        if value is None:
            raise ValueError("El campo no admite nulos")
        return value

class ChallengeDinoAssignmentRead(BaseModel):
    id: int
    challenge_id: int
    player_id: int | None
    player: ChallengePlayerRead | None
    dino_id: int
    dino: DinoRead
    is_tamed: bool
    tamed_by_player_id: int | None
    tamed_by_player: ChallengePlayerRead | None
    tamed_at: datetime | None
    created_at: date

    model_config = ConfigDict(from_attributes=True)
