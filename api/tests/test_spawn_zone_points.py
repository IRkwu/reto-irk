import os
import unittest
from unittest.mock import patch

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.pool import StaticPool

from tests.challenge_case import ChallengeCase

with patch.dict(os.environ, DATABASE_URL="sqlite://", ADMIN_USERNAME="test",
                ADMIN_PASSWORD="test", SECRET_KEY="local-test", ALGORITHM="HS256"):
    from scripts.add_spawn_zone_points import add_point_columns


class SpawnZonePointTests(ChallengeCase):
    zones = "/maps/1/spawn-zones"

    def test_point_is_saved_moved_and_cleared(self):
        zone = self.call("POST", self.zones, {"name": "Puerto", "point_x": 0, "point_y": 62.5}, 201)
        self.assertEqual((zone["point_x"], zone["point_y"]), (0, 62.5))
        url = f"{self.zones}/{zone['id']}"
        moved = self.call("PATCH", url, {"point_x": 10, "point_y": 20})
        self.assertEqual((moved["name"], moved["point_x"], moved["point_y"]), ("Puerto", 10, 20))
        renamed = self.call("PATCH", url, {"name": "Muelle"})
        self.assertEqual((renamed["point_x"], renamed["point_y"]), (10, 20))
        cleared = self.call("PATCH", url, {"point_x": None, "point_y": None})
        self.assertEqual((cleared["point_x"], cleared["point_y"]), (None, None))

    def test_zone_without_point(self):
        zone = self.call("POST", self.zones, {"name": "Pantano"}, 201)
        self.assertEqual((zone["point_x"], zone["point_y"]), (None, None))

    def test_incomplete_or_outside_points_are_rejected(self):
        for point in ({"point_x": 5}, {"point_y": 5}, {"point_x": None},
                      {"point_x": 5, "point_y": None}, {"point_x": -1, "point_y": 5},
                      {"point_x": 5, "point_y": 100.1}):
            with self.subTest(point=point):
                self.call("POST", self.zones, {"name": "Mala", **point}, 422)
                self.call("PATCH", f"{self.zones}/1", point, 422)


class AddPointColumnsTests(unittest.TestCase):
    def test_columns_are_added_once_and_rows_survive(self):
        engine = create_engine("sqlite://", poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        self.assertEqual(add_point_columns(engine), [])
        with engine.begin() as connection:
            connection.execute(text("CREATE TABLE spawn_zones (id INTEGER PRIMARY KEY, name TEXT)"))
            connection.execute(text("INSERT INTO spawn_zones (name) VALUES ('Costa')"))
        self.assertEqual(add_point_columns(engine), ["point_x", "point_y"])
        self.assertEqual(add_point_columns(engine), [])
        names = [column["name"] for column in inspect(engine).get_columns("spawn_zones")]
        self.assertEqual(names, ["id", "name", "point_x", "point_y"])
        with engine.connect() as connection:
            row = connection.execute(text("SELECT name, point_x, point_y FROM spawn_zones")).one()
        self.assertEqual(tuple(row), ("Costa", None, None))
