import argparse
from pathlib import Path
from typing import NoReturn

from src.database.init_db import init_db
from src.database.session import SessionLocal
from src.utils.catalog_files import catalog_errors, catalog_warnings, read_catalog
from src.utils.import_dinos import import_ark_catalog

API_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = API_DIR.parent / "web" / "public" / "assets"
LABELS = {
    "created_maps": "Mapas nuevos",
    "updated_maps": "Mapas actualizados",
    "created_dinos": "Dinos nuevos",
    "updated_dinos": "Dinos actualizados",
    "linked_dinos": "Dinos añadidos a mapas",
    "created_spawn_zones": "Zonas nuevas",
    "updated_spawn_zones": "Zonas actualizadas",
}


def stop_with_errors(errors: list[str]) -> NoReturn:
    raise SystemExit("\n".join(["No se importó nada. Corrige los CSV:", *(f"- {error}" for error in errors)]))


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Importa o actualiza el catálogo ARK desde los CSV de api/import_data/. Nunca borra."
    )
    parser.add_argument(
        "--data-dir",
        default=API_DIR / "import_data",
        type=Path,
        help="Ruta a la carpeta import_data dentro de api.",
    )
    parser.add_argument("--check", action="store_true", help="Solo revisa los CSV, sin tocar la base.")
    args = parser.parse_args()

    try:
        catalog = read_catalog(args.data_dir)
    except (OSError, ValueError) as error:
        stop_with_errors([str(error)])

    for warning in catalog_warnings(catalog, ASSETS_DIR):
        print(f"Aviso: {warning}")

    errors = catalog_errors(catalog)
    if errors:
        stop_with_errors(errors)

    if args.check:
        print("Los CSV están bien. No se tocó la base.")
        return

    init_db()
    with SessionLocal() as db:
        stats = import_ark_catalog(db, args.data_dir)

    print("Catálogo al día:")
    for key, label in LABELS.items():
        print(f"- {label}: {stats[key]}")


if __name__ == "__main__":
    main()
