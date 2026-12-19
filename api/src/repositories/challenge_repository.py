from datetime import datetime, timezone

from sqlalchemy.orm import Session, selectinload

from src.core.challenge_rules import calculate_initial_lives
from src.models.challenge import Challenge, ChallengeStatus
from src.models.challenge_event import ChallengeEventType
from src.repositories import challenge_dino_assignment_repository as assignment_repo
from src.repositories import challenge_event_repository as event_repo
from src.schemas.challenge import ChallengeCreate, ChallengeUpdate

def get_challenge(db: Session, challenge_id: int) -> Challenge | None:
    return db.query(Challenge).filter(Challenge.id == challenge_id).one_or_none()

def lock_challenge(db: Session, challenge_id: int) -> Challenge | None:
    return db.query(Challenge).filter(Challenge.id == challenge_id).with_for_update().one_or_none()

def commit_action(db: Session) -> None:
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

def list_challenges(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: ChallengeStatus | str | None = None,
    map_id: int | None = None,
    game: str | None = None,
    spawn_zone_id: int | None = None,
) -> list[Challenge]:
    query = db.query(Challenge).options(selectinload(Challenge.assignments))

    if status is not None:
        query = query.filter(Challenge.status == status)

    if map_id is not None:
        query = query.filter(Challenge.map_id == map_id)

    if game is not None:
        query = query.filter(Challenge.game == game)

    if spawn_zone_id is not None:
        query = query.filter(Challenge.spawn_zone_id == spawn_zone_id)

    return query.order_by(Challenge.created_at.desc()).offset(skip).limit(limit).all()

def has_challenges_for_map(db: Session, map_id: int) -> bool:
    return db.query(Challenge.id).filter(Challenge.map_id == map_id).first() is not None

def has_challenges_for_spawn_zone(db: Session, spawn_zone_id: int) -> bool:
    return (
        db.query(Challenge.id)
        .filter(Challenge.spawn_zone_id == spawn_zone_id)
        .first()
        is not None
    )

def create_challenge(db: Session, challenge_data: ChallengeCreate) -> Challenge:
    data = challenge_data.model_dump()
    data["current_lives"] = 0

    challenge = Challenge(**data)
    db.add(challenge)
    db.flush()
    return challenge

def update_challenge(db: Session, challenge: Challenge, challenge_data: ChallengeUpdate) -> Challenge:
    update_data = challenge_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(challenge, field, value)

    db.flush()
    return challenge

def start_challenge(db: Session, challenge: Challenge) -> Challenge:
    total_dinos = len(assignment_repo.list_assignments(db, challenge.id))

    challenge.status = ChallengeStatus.active
    challenge.started_at = datetime.now(timezone.utc)
    challenge.current_lives = calculate_initial_lives(total_dinos)

    db.flush()
    return challenge

def sync_draft_lives_with_assignments(db: Session, challenge: Challenge) -> Challenge:
    if challenge.status != ChallengeStatus.draft:
        return challenge

    total_dinos = len(assignment_repo.list_assignments(db, challenge.id))
    challenge.current_lives = calculate_initial_lives(total_dinos)
    db.flush()
    return challenge

def complete_challenge(db: Session, challenge: Challenge) -> Challenge:
    challenge.status = ChallengeStatus.completed
    challenge.completed_at = datetime.now(timezone.utc)
    db.flush()
    event_repo.create_challenge_event(
        db=db, challenge_id=challenge.id, event_type=ChallengeEventType.challenge_completed,
        lives_after=challenge.current_lives, message="Desafio completado",
    )
    return challenge

def cancel_challenge(db: Session, challenge: Challenge) -> Challenge:
    challenge.status = ChallengeStatus.cancelled
    challenge.completed_at = datetime.now(timezone.utc)
    db.flush()
    return challenge

def set_challenge_lives(db: Session, challenge: Challenge, lives: int) -> Challenge:
    challenge.current_lives = max(lives, 0)
    db.flush()
    return challenge

def increase_challenge_lives(db: Session, challenge: Challenge, amount: int = 1) -> Challenge:
    challenge.current_lives += amount
    db.flush()
    return challenge

def decrease_challenge_lives(db: Session, challenge: Challenge, amount: int = 1) -> Challenge:
    challenge.current_lives = max(challenge.current_lives - amount, 0)
    db.flush()
    return challenge

def delete_challenge(db: Session, challenge: Challenge) -> None:
    db.delete(challenge)
    db.flush()

def complete_if_ready(db: Session, challenge: Challenge) -> bool:
    if challenge.status != ChallengeStatus.active:
        return False
    assignments = assignment_repo.list_assignments(db, challenge.id)
    if not assignments or not all(a.is_tamed for a in assignments):
        return False
    complete_challenge(db, challenge)
    return True
