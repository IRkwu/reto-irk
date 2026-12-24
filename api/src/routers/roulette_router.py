import random

from anyio import from_thread
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.core.challenge_rules import MAX_DINOS_PER_PLAYER, dino_is_available_for_game
from src.core.security import get_current_admin
from src.database.session import get_db
from src.models.challenge import ChallengeStatus
from src.repositories import challenge_dino_assignment_repository as assignment_repo
from src.repositories import challenge_player_repository as player_repo
from src.repositories import challenge_repository as challenge_repo
from src.repositories import dino_map_repository as dino_map_repo
from src.repositories import dino_repository as dino_repo
from src.schemas.challenge_dino_assignment import ChallengeDinoAssignmentCreate
from src.schemas.dino import DinoRead
from src.schemas.roulette import RouletteAssignBody, RouletteAssignRead, RouletteRollRead
from src.utils.websocket_manager import websocket_manager

router = APIRouter(prefix="/challenges/{challenge_id}", tags=["roulette"])

def _get_challenge_or_404(db: Session, challenge_id: int, *, lock: bool = False):
    challenge = challenge_repo.lock_challenge(db, challenge_id) if lock else challenge_repo.get_challenge(db, challenge_id)

    if challenge is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Desafio no encontrado",
        )

    return challenge

def _ensure_editable_challenge(challenge) -> None:
    if challenge.status not in (ChallengeStatus.draft, ChallengeStatus.active):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La ruleta solo se puede usar mientras el desafio esta en borrador o activo",
        )

@router.get("/roulette/dinos", response_model=list[DinoRead])
def list_roulette_dinos(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> list[DinoRead]:
    challenge = _get_challenge_or_404(db, challenge_id)
    return dino_repo.list_roulette_candidates(db, challenge.id, challenge.map_id, challenge.game)

@router.post("/roulette/roll", response_model=RouletteRollRead)
def roll_roulette_dino(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> RouletteRollRead:
    challenge = _get_challenge_or_404(db, challenge_id)
    _ensure_editable_challenge(challenge)
    dinos = dino_repo.list_roulette_candidates(db, challenge.id, challenge.map_id, challenge.game)

    if not dinos:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No hay dinos disponibles para la ruleta",
        )

    return RouletteRollRead(dino=random.choice(dinos))

@router.post("/assignments/from-roulette", response_model=RouletteAssignRead, status_code=status.HTTP_201_CREATED)
def create_assignment_from_roulette(
    challenge_id: int,
    roulette_data: RouletteAssignBody,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> RouletteAssignRead:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)
        _ensure_editable_challenge(challenge)
        if challenge.status == ChallengeStatus.active and not assignment_repo.has_pending_assignments(db, challenge_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Todos los dinos estan tameados. Desmarca uno antes de agregar otro",
            )

        player_assignments = assignment_repo.list_assignments(
            db=db,
            challenge_id=challenge_id,
            player_id=roulette_data.player_id,
        )

        if len(player_assignments) >= MAX_DINOS_PER_PLAYER:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Un jugador no puede tener mas de 20 dinos asignados",
            )

        player = player_repo.get_challenge_player(db, roulette_data.player_id)

        if player is None or player.challenge_id != challenge_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Jugador no encontrado en este desafio",
            )

        if not player.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se pueden asignar dinos a un jugador inactivo",
            )

        dino = dino_repo.get_dino(db, roulette_data.dino_id)
        dino_map = dino_map_repo.get_dino_map_by_pair(
            db=db,
            dino_id=roulette_data.dino_id,
            map_id=challenge.map_id,
        )

        if dino is None or not dino.is_active or dino_map is None or not dino_map.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El dino no esta disponible para el mapa del desafio",
            )

        if not dino_is_available_for_game(challenge.game, dino.game):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El dino no esta disponible para el juego del desafio",
            )

        if assignment_repo.get_assignment_by_dino(
            db=db,
            challenge_id=challenge_id,
            dino_id=roulette_data.dino_id,
        ) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El dino ya esta asignado en este desafio",
            )

        assignment = assignment_repo.create_assignment(
            db=db,
            assignment_data=ChallengeDinoAssignmentCreate(
                challenge_id=challenge_id,
                player_id=roulette_data.player_id,
                dino_id=roulette_data.dino_id,
            ),
        )
        challenge_repo.sync_draft_lives_with_assignments(db, challenge)
        result = RouletteAssignRead(assignment=assignment)
    from_thread.run(websocket_manager.broadcast, challenge_id, {"type": "assignment_created", "challenge_id": challenge_id})
    return result
