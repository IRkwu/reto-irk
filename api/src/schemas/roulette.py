from pydantic import BaseModel, ConfigDict

from src.schemas.challenge_dino_assignment import ChallengeDinoAssignmentRead
from src.schemas.dino import DinoRead

class RouletteRollRead(BaseModel):
    dino: DinoRead

class RouletteAssignBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dino_id: int
    player_id: int

class RouletteAssignRead(BaseModel):
    assignment: ChallengeDinoAssignmentRead
