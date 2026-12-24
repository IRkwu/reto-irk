from tests.challenge_case import ChallengeCase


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

    def test_difficulty_is_saved_changed_and_cleared(self):
        zone = self.call("POST", self.zones, {"name": "Puerto", "difficulty": "Very Hard"}, 201)
        self.assertEqual((zone["name"], zone["difficulty"]), ("Puerto", "Very Hard"))
        url = f"{self.zones}/{zone['id']}"
        self.assertEqual(self.call("PATCH", url, {"name": "Muelle"})["difficulty"], "Very Hard")
        self.assertEqual(self.call("PATCH", url, {"difficulty": "Easy"})["difficulty"], "Easy")
        self.assertIsNone(self.call("PATCH", url, {"difficulty": None})["difficulty"])
        self.assertIsNone(self.call("POST", self.zones, {"name": "Pantano"}, 201)["difficulty"])

    def test_unknown_difficulty_is_rejected(self):
        self.call("POST", self.zones, {"name": "Mala", "difficulty": "Extreme"}, 422)
        self.call("PATCH", f"{self.zones}/1", {"difficulty": "easy"}, 422)
