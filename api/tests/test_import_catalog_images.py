import csv
from pathlib import Path
import tempfile
import unittest

from sqlalchemy import create_engine, func
from sqlalchemy.orm import sessionmaker

import src.models
from src.database.base import Base
from src.models.challenge import Challenge
from src.models.challenge_player import ChallengePlayer
from src.models.dino import Dino
from src.models.dino_map import DinoMap
from src.models.map import Map
from src.models.player import Player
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
            ["map_name", "zone_name"],
            [{"map_name": map_name, "zone_name": "North Beach"}],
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
        self.assertEqual(stats["reactivated_links"], 0)
        self.assertEqual(stats["created_spawn_zones"], 0)
        self.assertEqual(stats["updated_spawn_zones"], 0)
        self.assertEqual(self.session.query(func.count(Map.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(Dino.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(DinoMap.id)).scalar(), 1)
        self.assertEqual(self.session.query(func.count(SpawnZone.id)).scalar(), 1)

    def test_zone_difficulty_is_corrected_without_losing_id_or_point(self):
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = [
            SpawnZone(name="North Beach (Hard)", point_x=10, point_y=20),
            SpawnZone(name="Cueva (norte)"),
        ]
        self.session.add(map_item)
        self.session.commit()
        zone_id = map_item.spawn_zones[0].id
        self._write_csv(
            "spawn_zones.csv",
            ["map_name", "zone_name"],
            [{"map_name": "The Island", "zone_name": "North Beach (Easy)"}],
        )

        stats = import_ark_catalog(self.session, self.data_dir)

        zone = self.session.get(SpawnZone, zone_id)
        self.assertEqual((zone.name, zone.point_x, zone.point_y), ("North Beach (Easy)", 10, 20))
        self.assertEqual(self.session.query(SpawnZone).count(), 2)
        self.assertEqual((stats["created_spawn_zones"], stats["updated_spawn_zones"]), (0, 1))

    def test_exact_zone_name_wins_over_another_difficulty(self):
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = [
            SpawnZone(name="North Beach (Hard)"),
            SpawnZone(name="North Beach (Easy)"),
        ]
        self.session.add(map_item)
        self.session.commit()
        expected = {zone.id: zone.name for zone in map_item.spawn_zones}
        self._write_csv(
            "spawn_zones.csv",
            ["map_name", "zone_name"],
            [{"map_name": "The Island", "zone_name": "North Beach (Easy)"}],
        )

        stats = import_ark_catalog(self.session, self.data_dir)

        zones = {zone.id: zone.name for zone in self.session.query(SpawnZone)}
        self.assertEqual(zones, expected)
        self.assertEqual((stats["created_spawn_zones"], stats["updated_spawn_zones"]), (0, 0))

    def test_zone_difficulty_is_recognized_regardless_of_case(self):
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = [SpawnZone(name="South Zone 1 (hard)")]
        self.session.add(map_item)
        self.session.commit()
        zone_id = map_item.spawn_zones[0].id
        self._write_csv(
            "spawn_zones.csv",
            ["map_name", "zone_name"],
            [{"map_name": "The Island", "zone_name": "South Zone 1 (Easy)"}],
        )

        stats = import_ark_catalog(self.session, self.data_dir)

        zones = {zone.id: zone.name for zone in self.session.query(SpawnZone)}
        self.assertEqual(zones, {zone_id: "South Zone 1 (Easy)"})
        self.assertEqual((stats["created_spawn_zones"], stats["updated_spawn_zones"]), (0, 1))

    def test_retired_zones_are_deleted_only_when_unused(self):
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = [
            SpawnZone(name="Old Free (Easy)"),
            SpawnZone(name="Old Used (Easy)"),
            SpawnZone(name="Old Free"),
        ]
        self.session.add(map_item)
        self.session.flush()
        used = map_item.spawn_zones[1]
        self.session.add(Challenge(name="Reto", map_id=map_item.id, spawn_zone_id=used.id))
        self.session.commit()
        self._write_csv(
            "retired_spawn_zones.csv",
            ["map_name", "zone_name"],
            [
                {"map_name": "The Island", "zone_name": "Old Free (Easy)"},
                {"map_name": "The Island", "zone_name": "Old Used (Easy)"},
                {"map_name": "Unknown", "zone_name": "Nowhere"},
            ],
        )

        first = import_ark_catalog(self.session, self.data_dir)
        second = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual((first["removed_spawn_zones"], first["deactivated_spawn_zones"]), (1, 1))
        self.assertEqual((second["removed_spawn_zones"], second["deactivated_spawn_zones"]), (0, 0))
        zones = {zone.name: zone.is_active for zone in self.session.query(SpawnZone)}
        self.assertEqual(zones, {"North Beach": True, "Old Free": True, "Old Used (Easy)": False})

    def test_retired_zone_used_only_by_a_player_is_deactivated(self):
        map_item = Map(name="The Island", game="ark_survival_ascended")
        map_item.spawn_zones = [SpawnZone(name="Old Player (Easy)")]
        player = Player(name="Jugador")
        self.session.add_all([map_item, player])
        self.session.flush()
        zone = map_item.spawn_zones[0]
        challenge = Challenge(name="Reto", map_id=map_item.id)
        self.session.add(challenge)
        self.session.flush()
        challenge_player = ChallengePlayer(
            challenge_id=challenge.id,
            player_id=player.id,
            spawn_zone_id=zone.id,
            position=1,
        )
        self.session.add(challenge_player)
        self.session.commit()
        self._write_csv(
            "retired_spawn_zones.csv",
            ["map_name", "zone_name"],
            [{"map_name": "The Island", "zone_name": "Old Player (Easy)"}],
        )

        stats = import_ark_catalog(self.session, self.data_dir)

        self.assertEqual((stats["removed_spawn_zones"], stats["deactivated_spawn_zones"]), (0, 1))
        self.session.expire_all()
        retired = self.session.get(SpawnZone, zone.id)
        self.assertEqual((retired.name, retired.is_active), ("Old Player (Easy)", False))
        self.assertEqual(challenge_player.spawn_zone_id, retired.id)

    def test_real_catalog_replaces_the_previous_zones(self):
        real_data = Path(__file__).resolve().parent.parent / "import_data"

        first = import_ark_catalog(self.session, real_data)
        second = import_ark_catalog(self.session, real_data)

        self.assertEqual(first["created_spawn_zones"], 172)
        self.assertEqual((first["missing_maps"], first["removed_spawn_zones"]), (0, 0))
        self.assertEqual((second["created_spawn_zones"], second["updated_spawn_zones"]), (0, 0))
        self.assertEqual(self.session.query(SpawnZone).count(), 172)

    def test_accented_and_spaced_names_match_public_asset_slug_format(self):
        self._write_catalog(map_name="Fjördur: Île", dino_name="Équus, Night")

        import_ark_catalog(self.session, self.data_dir)

        self.assertEqual(self.session.query(Map).one().image_url, "/assets/maps/fjordur_ile.webp")
        self.assertEqual(self.session.query(Dino).one().image_url, "/assets/dinos/equus_night.webp")


if __name__ == "__main__":
    unittest.main()
