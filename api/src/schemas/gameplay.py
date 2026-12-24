from pydantic import BaseModel, ConfigDict, Field

from src.models.challenge_event import ChallengeEventType

class CancelChallengeBody(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    reason: str | None = Field(default=None, max_length=120)

class LivesChangeBody(BaseModel):
    player_id: int | None = None
    dino_id: int | None = None
    message: str | None = None

class ChallengeEventBody(BaseModel):
    event_type: ChallengeEventType
    player_id: int | None = None
    dino_id: int | None = None
    lives_after: int | None = None
    message: str | None = None
