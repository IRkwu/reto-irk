from anyio import from_thread
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session, joinedload

from src.core.challenge_rules import MAX_DINOS_PER_PLAYER, MIN_DINOS_PER_PLAYER, dino_is_available_for_game
from src.core.security import get_current_admin
from src.database.session import get_db
from src.models.challenge import ChallengeStatus
from src.models.challenge_event import ChallengeEventType
from src.models.dino_map import DinoMap
from src.repositories import challenge_dino_assignment_repository as assignment_repo
from src.repositories import challenge_event_repository as event_repo
from src.repositories import challenge_player_repository as player_repo
from src.repositories import challenge_repository as challenge_repo
from src.repositories import map_repository as map_repo
from src.repositories import spawn_zone_repository as spawn_zone_repo
from src.schemas.challenge import ChallengeCreate, ChallengeGame, ChallengeRead, ChallengeUpdate
from src.schemas.gameplay import CancelChallengeBody
from src.utils.websocket_manager import websocket_manager

router = APIRouter(prefix="/challenges", tags=["challenges"])

def _get_challenge_or_404(db: Session, challenge_id: int, *, lock: bool = False):
    challenge = challenge_repo.lock_challenge(db, challenge_id) if lock else challenge_repo.get_challenge(db, challenge_id)

    if challenge is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Desafio no encontrado",
        )

    return challenge

def _validate_map_and_spawn_zone(
    db: Session,
    map_id: int | None,
    spawn_zone_id: int | None,
    game: str | None = None,
) -> None:
    selected_map = map_repo.get_map(db, map_id) if map_id is not None else None

    if map_id is not None and selected_map is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mapa no encontrado",
        )

    if (
        selected_map is not None
        and game == "ark_survival_evolved"
        and selected_map.game != "ark_survival_evolved"
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un desafio Evolved solo puede usar mapas Evolved",
        )

    if spawn_zone_id is not None:
        spawn_zone = spawn_zone_repo.get_spawn_zone(db, spawn_zone_id)

        if spawn_zone is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Zona de spawn no encontrada",
            )

        if map_id is not None and spawn_zone.map_id != map_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La zona de spawn no pertenece al mapa indicado",
            )

def _validate_roster(db: Session, challenge, map_id: int, count: int, starting: bool):
    players = player_repo.list_challenge_players(db, challenge.id)
    active = {p.id for p in players if p.is_active and (not starting or p.player.is_active)}
    if any(p.position > count or (p.spawn_zone and p.spawn_zone.map_id != map_id) for p in players):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Posición o zona incompatible con el reto")
    assignments = assignment_repo.list_assignments(db, challenge.id)
    links = db.query(DinoMap).options(joinedload(DinoMap.dino)).filter(
        DinoMap.map_id == map_id, DinoMap.is_active.is_(True),
        DinoMap.dino_id.in_([a.dino_id for a in assignments]),
    ).all()
    allowed = {link.dino_id for link in links if link.dino.is_active and dino_is_available_for_game(challenge.game, link.dino.game)}
    if any(a.dino_id not in allowed for a in assignments):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Hay dinos incompatibles con el mapa o el juego")
    if starting:
        if len(active) != count or any(a.player_id not in active for a in assignments):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Revisa los jugadores activos y sus asignaciones")
        for player in players:
            if player.id in active:
                total = sum(a.player_id == player.id for a in assignments)
                if not MIN_DINOS_PER_PLAYER <= total <= MAX_DINOS_PER_PLAYER:
                    raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Revisa la cantidad de dinos del jugador {player.position}")

@router.get("", response_model=list[ChallengeRead])
def list_challenges(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    status_filter: ChallengeStatus | None = Query(default=None, alias="status"),
    map_id: int | None = None,
    game: ChallengeGame | None = None,
    spawn_zone_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> list[ChallengeRead]:
    return challenge_repo.list_challenges(
        db=db,
        skip=skip,
        limit=limit,
        status=status_filter,
        map_id=map_id,
        game=game,
        spawn_zone_id=spawn_zone_id,
    )

@router.get("/{challenge_id}", response_model=ChallengeRead)
def get_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    return _get_challenge_or_404(db, challenge_id)

@router.post("", response_model=ChallengeRead, status_code=status.HTTP_201_CREATED)
def create_challenge(
    challenge_data: ChallengeCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    with db.begin():
        _validate_map_and_spawn_zone(
            db=db,
            map_id=challenge_data.map_id,
            spawn_zone_id=challenge_data.spawn_zone_id,
            game=challenge_data.game,
        )

        challenge = challenge_repo.create_challenge(db, challenge_data)
        result = ChallengeRead.model_validate(challenge)
    return result

@router.patch("/{challenge_id}", response_model=ChallengeRead)
def update_challenge(
    challenge_id: int,
    challenge_data: ChallengeUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)

        if challenge.status in (ChallengeStatus.completed, ChallengeStatus.cancelled):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se puede editar un desafio completado o cancelado",
            )

        fields = challenge_data.model_dump(exclude_unset=True)
        structural = bool(fields.keys() & {"map_id", "player_count"})
        if structural and challenge.status != ChallengeStatus.draft:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Solo se cambia la estructura en borrador")
        map_id = fields.get("map_id", challenge.map_id)
        zone = fields.get("spawn_zone_id", challenge.spawn_zone_id)
        _validate_map_and_spawn_zone(db, map_id, zone, challenge.game)
        if structural:
            _validate_roster(db, challenge, map_id, fields.get("player_count", challenge.player_count), False)

        challenge = challenge_repo.update_challenge(db, challenge, challenge_data)
        result = ChallengeRead.model_validate(challenge)
    return result

@router.post("/{challenge_id}/start", response_model=ChallengeRead)
def start_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)

        if challenge.status == ChallengeStatus.active:
            return ChallengeRead.model_validate(challenge)

        if challenge.status in (ChallengeStatus.completed, ChallengeStatus.cancelled):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se puede iniciar un desafio finalizado o cancelado",
            )

        _validate_map_and_spawn_zone(db, challenge.map_id, challenge.spawn_zone_id, challenge.game)
        _validate_roster(db, challenge, challenge.map_id, challenge.player_count, True)

        challenge = challenge_repo.start_challenge(db, challenge)
        event_repo.create_challenge_event(
            db=db,
            challenge_id=challenge.id,
            event_type=ChallengeEventType.challenge_started,
            lives_after=challenge.current_lives,
            message="Desafio iniciado",
        )
        result = ChallengeRead.model_validate(challenge)
    from_thread.run(websocket_manager.broadcast, challenge_id, {"type": "challenge_started", "challenge_id": challenge_id})
    return result

@router.post("/{challenge_id}/complete", response_model=ChallengeRead)
def complete_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)

        if challenge.status == ChallengeStatus.cancelled:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se puede completar un desafio cancelado",
            )

        if challenge.status == ChallengeStatus.completed:
            return ChallengeRead.model_validate(challenge)
        if not challenge_repo.complete_if_ready(db, challenge):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "El reto debe estar activo y todos sus dinos tameados")
        result = ChallengeRead.model_validate(challenge)
    from_thread.run(websocket_manager.broadcast, challenge_id, {"type": "challenge_completed", "challenge_id": challenge_id})
    return result

@router.post("/{challenge_id}/cancel", response_model=ChallengeRead)
def cancel_challenge(
    challenge_id: int,
    cancel_data: CancelChallengeBody | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> ChallengeRead:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)

        if challenge.status == ChallengeStatus.completed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se puede cancelar un desafio completado",
            )

        if challenge.status == ChallengeStatus.cancelled:
            return ChallengeRead.model_validate(challenge)

        challenge = challenge_repo.cancel_challenge(db, challenge)
        event_repo.create_challenge_event(
            db=db,
            challenge_id=challenge.id,
            event_type=ChallengeEventType.challenge_cancelled,
            lives_after=challenge.current_lives,
            message=(cancel_data and cancel_data.reason) or "Desafio cancelado",
        )
        result = ChallengeRead.model_validate(challenge)
    from_thread.run(websocket_manager.broadcast, challenge_id, {"type": "challenge_cancelled", "challenge_id": challenge_id})
    return result

@router.delete("/{challenge_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_challenge(
    challenge_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
) -> Response:
    with db.begin():
        challenge = _get_challenge_or_404(db, challenge_id, lock=True)
        challenge_repo.delete_challenge(db, challenge)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
