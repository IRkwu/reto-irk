import csv
import re
import unicodedata
from dataclasses import dataclass
from difflib import get_close_matches
from pathlib import Path

from src.core.challenge_rules import ASCENDED_GAME, EVOLVED_GAME
from src.core.zone_difficulty import ZONE_DIFFICULTIES

Row = dict[str, str]
GAMES = (EVOLVED_GAME, ASCENDED_GAME)


@dataclass
class Catalog:
    maps: list[Row]
    dinos: list[Row]
    map_dinos: list[Row]
    spawn_zones: list[Row]


def name_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", name.strip().lower())


def asset_file_name(name: str) -> str:
    normalized = unicodedata.normalize("NFD", name.strip().lower())
    normalized = "".join(char for char in normalized if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", "_", normalized).strip("_") + ".webp"


def _read_rows(path: Path, columns: tuple[str, ...]) -> list[Row]:
    if not path.exists():
        raise FileNotFoundError(f"Archivo CSV no encontrado: {path}")

    try:
        with path.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)
            missing = [column for column in columns if column not in (reader.fieldnames or [])]
            if missing:
                raise ValueError(f"Al CSV {path.name} le faltan columnas: {', '.join(missing)}")
            rows = [{column: (row[column] or "").strip() for column in columns} for row in reader]
    except UnicodeDecodeError as error:
        raise ValueError(f"El CSV {path.name} no está en UTF-8: guárdalo como «CSV UTF-8»") from error

    return [row for row in rows if any(row.values())]


def read_catalog(data_dir: str | Path) -> Catalog:
    folder = Path(data_dir)
    return Catalog(
        maps=_read_rows(folder / "maps.csv", ("map_name", "game")),
        dinos=_read_rows(folder / "dinos.csv", ("dino_name", "game")),
        map_dinos=_read_rows(folder / "map_dinos.csv", ("map_name", "dino_name")),
        spawn_zones=_read_rows(folder / "spawn_zones.csv", ("map_name", "zone_name", "difficulty")),
    )


def _row_errors(file: str, rows: list[Row], columns: tuple[str, ...]) -> list[str]:
    errors = []
    seen = set()

    for row in rows:
        key = tuple(name_key(row[column]) for column in columns)
        if not all(key):
            errors.append(f"{file}: hay una fila sin nombre")
        elif key in seen:
            errors.append(f"{file}: «{' / '.join(row[column] for column in columns)}» está repetido")
        seen.add(key)

    return errors


def _unknown_names(file: str, rows: list[Row], column: str, source: str, known: list[str]) -> list[str]:
    keys = {name_key(name) for name in known}
    unknown = dict.fromkeys(row[column] for row in rows if name_key(row[column]) not in keys)
    errors = []

    for name in filter(None, unknown):
        close = get_close_matches(name, known, n=1)
        hint = f"; ¿quizás «{close[0]}»?" if close else ""
        errors.append(f"{file}: «{name}» no está en {source}{hint}")

    return errors


def catalog_errors(catalog: Catalog) -> list[str]:
    maps = [row["map_name"] for row in catalog.maps]
    dinos = [row["dino_name"] for row in catalog.dinos]
    games = [
        f"{file}: juego no válido «{row['game']}» en «{row[column]}»"
        for file, column, rows in (("maps.csv", "map_name", catalog.maps), ("dinos.csv", "dino_name", catalog.dinos))
        for row in rows
        if row["game"] not in GAMES
    ]
    difficulties = [
        f"spawn_zones.csv: dificultad no válida «{row['difficulty']}» en «{row['zone_name']}»"
        for row in catalog.spawn_zones
        if row["difficulty"] and row["difficulty"] not in ZONE_DIFFICULTIES
    ]
    return [
        *_row_errors("maps.csv", catalog.maps, ("map_name",)),
        *_row_errors("dinos.csv", catalog.dinos, ("dino_name",)),
        *_row_errors("map_dinos.csv", catalog.map_dinos, ("map_name", "dino_name")),
        *_row_errors("spawn_zones.csv", catalog.spawn_zones, ("map_name", "zone_name")),
        *games,
        *difficulties,
        *_unknown_names("map_dinos.csv", catalog.map_dinos, "map_name", "maps.csv", maps),
        *_unknown_names("map_dinos.csv", catalog.map_dinos, "dino_name", "dinos.csv", dinos),
        *_unknown_names("spawn_zones.csv", catalog.spawn_zones, "map_name", "maps.csv", maps),
    ]


def _names_without(names: list[str], rows: list[Row], column: str) -> list[str]:
    used = {name_key(row[column]) for row in rows}
    return [name for name in names if name_key(name) not in used]


def catalog_warnings(catalog: Catalog, assets_dir: Path) -> list[str]:
    maps = [row["map_name"] for row in catalog.maps]
    dinos = [row["dino_name"] for row in catalog.dinos]
    found = {
        "Dinos sin mapa": _names_without(dinos, catalog.map_dinos, "dino_name"),
        "Mapas sin zonas": _names_without(maps, catalog.spawn_zones, "map_name"),
    }

    if assets_dir.is_dir():
        for folder, names in (("maps", maps), ("dinos", dinos), ("dinos_icons", dinos)):
            files = [asset_file_name(name) for name in names]
            found[f"Faltan imágenes en {folder}"] = [
                file for file in files if not (assets_dir / folder / file).exists()
            ]

    warnings = [f"{title}: {', '.join(names)}" for title, names in found.items() if names]
    if not assets_dir.is_dir():
        warnings.append(f"No hay carpeta de imágenes en {assets_dir}: no se revisan")
    return warnings
