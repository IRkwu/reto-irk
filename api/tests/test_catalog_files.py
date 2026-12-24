import shutil
import tempfile
import unittest
from pathlib import Path

from src.utils.catalog_files import Catalog, catalog_errors, catalog_warnings, read_catalog

ASCENDED = "ark_survival_ascended"
REAL_DATA = Path(__file__).resolve().parent.parent / "import_data"


def catalog(**changes) -> Catalog:
    rows = {
        "maps": [{"map_name": "The Island", "game": ASCENDED}],
        "dinos": [{"dino_name": "Rex", "game": ASCENDED}],
        "map_dinos": [{"map_name": "The Island", "dino_name": "Rex"}],
        "spawn_zones": [{"map_name": "The Island", "zone_name": "Norte", "difficulty": "Easy"}],
    }
    return Catalog(**{**rows, **changes})


class CatalogFilesTests(unittest.TestCase):
    def assert_error(self, expected: str, **changes) -> None:
        errors = catalog_errors(catalog(**changes))
        self.assertEqual(len(errors), 1, errors)
        self.assertIn(expected, errors[0])

    def test_valid_catalog_has_no_errors(self):
        self.assertEqual(catalog_errors(catalog()), [])

    def test_misspelled_names_are_reported_with_a_suggestion(self):
        self.assert_error("«Rexx» no está en dinos.csv; ¿quizás «Rex»?",
                          map_dinos=[{"map_name": "The Island", "dino_name": "Rexx"}])
        self.assert_error("«The Islnd» no está en maps.csv; ¿quizás «The Island»?",
                          spawn_zones=[{"map_name": "The Islnd", "zone_name": "Norte", "difficulty": ""}])

    def test_repeated_rows_are_reported(self):
        self.assert_error("dinos.csv: «rex» está repetido",
                          dinos=[{"dino_name": name, "game": ASCENDED} for name in ("Rex", "rex")])
        self.assert_error("spawn_zones.csv: «The Island / norte» está repetido",
                          spawn_zones=[{"map_name": "The Island", "zone_name": "Norte", "difficulty": "Easy"},
                                       {"map_name": "The Island", "zone_name": "norte", "difficulty": "Hard"}])

    def test_invalid_game_difficulty_and_empty_name_are_reported(self):
        self.assert_error("juego no válido «ark»", maps=[{"map_name": "The Island", "game": "ark"}])
        self.assert_error("dificultad no válida «easy»",
                          spawn_zones=[{"map_name": "The Island", "zone_name": "Norte", "difficulty": "easy"}])
        self.assert_error("spawn_zones.csv: hay una fila sin nombre",
                          spawn_zones=[{"map_name": "The Island", "zone_name": "", "difficulty": ""}])

    def test_missing_relations_and_images_are_only_warnings(self):
        incomplete = catalog(map_dinos=[], spawn_zones=[])
        self.assertEqual(catalog_errors(incomplete), [])
        with tempfile.TemporaryDirectory() as folder:
            assets = Path(folder)
            for name in ("maps", "dinos", "dinos_icons"):
                (assets / name).mkdir()
            (assets / "maps" / "the_island.webp").touch()
            (assets / "dinos" / "rex.webp").touch()
            warnings = catalog_warnings(incomplete, assets)
        self.assertEqual(warnings, [
            "Dinos sin mapa: Rex",
            "Mapas sin zonas: The Island",
            "Faltan imágenes en dinos_icons: rex.webp",
        ])

    def test_missing_assets_folder_is_one_warning(self):
        self.assertEqual(catalog_warnings(catalog(), Path("no-existe")),
                         ["No hay carpeta de imágenes en no-existe: no se revisan"])

    def assert_unreadable(self, error: type[Exception], expected: str, content: bytes | None) -> None:
        with tempfile.TemporaryDirectory() as folder:
            data = Path(folder)
            for file in REAL_DATA.glob("*.csv"):
                shutil.copy(file, data)
            (data / "dinos.csv").unlink()
            if content is not None:
                (data / "dinos.csv").write_bytes(content)
            with self.assertRaises(error) as raised:
                read_catalog(data)
        self.assertIn("dinos.csv", str(raised.exception))
        self.assertIn(expected, str(raised.exception))

    def test_missing_file_is_named(self):
        self.assert_unreadable(FileNotFoundError, "no encontrado", None)

    def test_missing_column_is_named(self):
        self.assert_unreadable(ValueError, "le faltan columnas: game", b"dino_name\nRex\n")

    def test_file_that_is_not_utf8_is_named(self):
        self.assert_unreadable(ValueError, "UTF-8", f"dino_name,game\nDragón,{ASCENDED}\n".encode("cp1252"))

    def test_real_catalog_is_valid(self):
        real = read_catalog(REAL_DATA)
        self.assertEqual(catalog_errors(real), [])
        self.assertEqual((len(real.maps), len(real.dinos), len(real.map_dinos), len(real.spawn_zones)),
                         (15, 203, 1744, 188))
        warnings = catalog_warnings(real, Path("no-existe"))
        self.assertEqual(len(warnings), 1, warnings)


if __name__ == "__main__":
    unittest.main()
