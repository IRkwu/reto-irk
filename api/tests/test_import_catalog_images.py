import csv
from pathlib import Path
import tempfile
import unittest

from sqlalchemy import create_engine, func
from sqlalchemy.orm import sessionmaker

import src.models
from src.database.base import Base
from src.models.dino import Dino
from src.models.dino_map import DinoMap
from src.models.map import Map
from src.models.spawn_zone import SpawnZone
from src.utils.import_dinos import import_ark_catalog


class ImportCatalogImagesTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.data_dir = Path(self.temporary_directory.name)
        self._write_catalog()

        self.engine = create_engine("sqlite+pysqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.session = sessionmaker(bind=self.engine, expire_on_commit=False)()

    def tearDown(self):
        self.session.close()
        self.engine.dispose()
        self.temporary_directory.cleanup()

    def _write_csv(self, filename: str, fieldnames: list[str], rows: list[dict[str, str]]) -> None:
        with (self.data_dir / filename).open("w", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)

    def _write_catalog(self, map_name: str = "The Island", dino_name: str = "Achatina") -> None:
        self._write_csv(
            "maps.csv",
            ["map_name", "game"],
            [{"map_name": map_name, "game": "ark_survival_ascended"}],
        )
        self._write_csv(
            "dinos.csv",
            ["dino_name", "game"],
            [{"dino_name": dino_name, "game": "ark_survival_ascended"}],
        )
        self._write_csv(
            "map_dinos.csv",
            ["map_name", "dino_name"],
            [{"map_name": map_name, "dino_name": dino_name}],
        )
        self._write_csv(
            "spawn_zones.csv",
            ["map_name", "zone_name", "difficulty"],
            [{"map_name": map_name, "zone_name": "North Beach", "difficulty": ""}],
        )

    def test_new_catalog_maps_and_dinos_receive_public_image_urls(self):
        stats = import_ark_catalog(self.session, self.data_dir)

        map_item = self.session.query(Map).one()
        dino = self.session.query(Dino).one()
        self.assertEqual(map_item.image_url, "/assets/maps/the_island.webp")
        self.assertEqual(dino.image_url, "/assets/dinos/achatina.webp")
        self.assertEqual(stats["created_maps"], 1)
        self.assertEqual(stats["created_dinos"], 1)
        self.assertEqual(self.session.query(DinoMap).count(), 1)
        self.assertEqual(self.session.query(SpawnZone).count(), 1)

    def test_existing_missing_image_urls_are_filled_and_counted_as_updates(self):
        self.session.add_all(
            [
                Map(name="The Island", game="ark_survival_ascended", image_url=None),
                Dino(name="Achatina", game="ark_survival_ascended", image_url="   "),
            ]
        )
        self.session.commit()

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self.session.query(Map).one().image_url, "/assets/maps/the_island.webp")
        self.assertEqual(self.session.query(Dino).one().image_url, "/assets/dinos/achatina.webp")
        self.assertEqual(stats["updated_maps"], 1)
        self.assertEqual(stats["updated_dinos"], 1)
        self.assertEqual(stats["created_maps"], 0)
        self.assertEqual(stats["created_dinos"], 0)

    def test_existing_empty_image_urls_are_filled_and_counted_as_updates(self):
        self.session.add_all(
            [
                Map(name="The Island", game="ark_survival_ascended", image_url=""),
                Dino(name="Achatina", game="ark_survival_ascended", image_url=""),
            ]
        )
        self.session.commit()

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self.session.query(Map).one().image_url, "/assets/maps/the_island.webp")
        self.assertEqual(self.session.query(Dino).one().image_url, "/assets/dinos/achatina.webp")
        self.assertEqual(stats["updated_maps"], 1)
        self.assertEqual(stats["updated_dinos"], 1)

    def test_existing_custom_image_urls_are_preserved(self):
        self.session.add_all(
            [
                Map(
                    name="The Island",
                    game="ark_survival_ascended",
                    image_url="https://images.example.test/custom-map.webp",
                ),
                Dino(
                    name="Achatina",
                    game="ark_survival_ascended",
                    image_url="https://images.example.test/custom-dino.webp",
                ),
            ]
        )
        self.session.commit()

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(
            self.session.query(Map).one().image_url,
            "https://images.example.test/custom-map.webp",
        )
        self.assertEqual(
            self.session.query(Dino).one().image_url,
            "https://images.example.test/custom-dino.webp",
        )
        self.assertEqual(stats["updated_maps"], 0)
        self.assertEqual(stats["updated_dinos"], 0)

    def test_reimport_does_not_duplicate_catalog_rows_or_recount_image_updates(self):
        import_ark_catalog(self.session, self.data_dir)

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(stats["created_maps"], 0)
        self.assertEqual(stats["updated_maps"], 0)
        self.assertEqual(stats["created_dinos"], 0)
        self.assertEqual(stats["updated_dinos"], 0)
        self.assertEqual(stats["linked_dinos"], 0)
        self.assertEqual(stats["created_spawn_zones"], 0)
        self.assertEqual(stats["updated_spawn_zones"], 0)
        self.assertEqual(self.session.query(func.count(Map.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(Dino.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(DinoMap.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(SpawnZone.id)).scalar(), 1)

    def _write_zone(self, difficulty: str) -> None:
        self._write_csv(
            "spawn_zones.csv",
            ["map_name", "zone_name", "difficulty"],
            [{"map_name": "The Island", "zone_name": "North Beach", "difficulty": difficulty}],
        )

    def _add_island(self, *zones: SpawnZone) -> Map:
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = list(zones)
        self.session.add(map_item)
        self.session.commit()
        return map_item

    def _zones(self) -> list[tuple]:
        self.session.expire_all()
        return [(zone.name, zone.difficulty) for zone in self.session.query(SpawnZone).order_by(SpawnZone.id)]

    def test_zone_difficulty_is_corrected_without_losing_id_or_point(self):
        zone_id = self._add_island(
            SpawnZone(name="North Beach", difficulty="Hard", point_x=10, point_y=20),
            SpawnZone(name="Cueva (norte)"),
        ).spawn_zones[0].id
        self._write_zone("Easy")

        stats = import_ark_catalog(self.session, self.data_dir)

        zone = self.session.get(SpawnZone, zone_id)
        self.assertEqual((zone.difficulty, zone.point_x, zone.point_y), ("Easy", 10, 20))
        self.assertEqual(self._zones(), [("North Beach", "Easy"), ("Cueva (norte)", None)])
        self.assertEqual((stats["created_spawn_zones"], stats["updated_spawn_zones"]), (0, 1))

    def test_same_difficulty_wins_when_the_name_is_repeated(self):
        self._add_island(
            SpawnZone(name="North Beach", difficulty="Hard"),
            SpawnZone(name="North Beach", difficulty="Easy"),
        )
        self._write_zone("Easy")

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self._zones(), [("North Beach", "Hard"), ("North Beach", "Easy")])
        self.assertEqual((stats["created_spawn_zones"], stats["updated_spawn_zones"]), (0, 0))

    def test_empty_difficulty_keeps_the_stored_one(self):
        self._add_island(SpawnZone(name="North Beach", difficulty="Hard"))
        self._write_zone("")

        import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self._zones(), [("North Beach", "Hard")])

    def test_nothing_is_reactivated_or_deleted(self):
        import_ark_catalog(self.session, self.data_dir)
        for model in (Map, Dino, DinoMap, SpawnZone):
            self.session.query(model).one().is_active = False
        self.session.add(Dino(name="Dino propio", game="ark_survival_evolved"))
        self.session.commit()

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(set(stats.values()), {0})
        for model in (Map, DinoMap, SpawnZone):
            self.assertFalse(self.session.query(model).one().is_active)
        dinos = {dino.name: dino.is_active for dino in self.session.query(Dino)}
        self.assertEqual(dinos, {"Achatina": False, "Dino propio": True})

    def test_invalid_catalog_does_not_touch_the_database(self):
        self._write_zone("Extreme")

        with self.assertRaisesRegex(ValueError, "dificultad no válida"):
            import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self.session.query(Map).count(), 0)

    def test_real_catalog_is_imported_once(self):
        real_data = Path(__file__).resolve().parent.parent / "import_data"

        first = import_ark_catalog(self.session, real_data)
        second = import_ark_catalog(self.session, real_data)

        created = ("created_maps", "created_dinos", "linked_dinos", "created_spawn_zones")
        self.assertEqual([first[key] for key in created], [15, 203, 1744, 188])
        self.assertEqual(set(second.values()), {0})
        east = self.session.query(SpawnZone).filter_by(name="Volcanic Wastes East").one()
        self.assertEqual((east.map.name, east.difficulty), ("Dragontopia", None))

    def test_accented_and_spaced_names_match_public_asset_slug_format(self):
        self._write_catalog(map_name="Fjördur: Île", dino_name="Équus, Night")

        import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self.session.query(Map).one().image_url, "/assets/maps/fjordur_ile.webp")
        self.assertEqual(self.session.query(Dino).one().image_url, "/assets/dinos/equus_night.webp")


if __name__ == "__main__":
    unittest.main()
