from sqlalchemy import Engine, inspect, text

from src.database.session import engine

POINT_COLUMNS = ("point_x", "point_y")


def add_point_columns(target: Engine) -> list[str]:
    inspector = inspect(target)
    if not inspector.has_table("spawn_zones"):
        return []

    existing = {column["name"] for column in inspector.get_columns("spawn_zones")}
    missing = [column for column in POINT_COLUMNS if column not in existing]

    with target.begin() as connection:
        for column in missing:
            connection.execute(text(f"ALTER TABLE spawn_zones ADD COLUMN {column} DOUBLE PRECISION"))

    return missing


def main() -> None:
    added = add_point_columns(engine)
    print(f"Columnas añadidas: {', '.join(added)}" if added else "No hacía falta ningún cambio.")


if __name__ == "__main__":
    main()
