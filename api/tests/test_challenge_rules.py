from unittest.mock import patch

from challenge_case import ChallengeCase


class ChallengeRulesTest(ChallengeCase):
    def test_start_requires_active_player_profile(self):
        self.draft()
        self.call("PATCH", "/players/7/deactivate")
        before = self.call("GET", self.url)
        with patch("src.routers.challenge_router.websocket_manager.broadcast") as broadcast:
            self.call("POST", self.url + "/start", code=400)
            broadcast.assert_not_called()
        self.assertEqual(self.call("GET", self.url), before)
        self.assertEqual(self.call("GET", self.url + "/events"), [])
        self.call("PATCH", "/players/7/activate")
        self.assertEqual(self.call("POST", self.url + "/start")["status"], "active")
        self.assertEqual(len(self.call("GET", self.url + "/events")), 1)

    def test_reserved_fields_and_transitions(self):
        self.draft()
        for data in ({"status": "active"}, {"current_lives": -3}, {"name": None}, {"map_id": None}, {"player_count": None}):
            self.call("PATCH", self.url, data, 422)
        self.call("POST", self.url + "/complete", code=400)
        self.call("POST", self.url + "/assignments", {"player_id": self.pid, "dino_id": 2, "is_tamed": True}, 422)
        self.call("POST", self.url + "/start")
        for data in ({"is_tamed": True}, {"tamed_by_player_id": self.pid}, {"tamed_at": None}, {"dino_id": None}, {"player_id": None}):
            self.call("PATCH", self.items[0], data, 422)
        self.call("POST", self.url + "/events", {"event_type": "dino_tamed"}, 405)
        self.call("POST", self.url + "/complete", code=400)
        self.call("POST", self.items[0] + "/untame", code=400)
        self.call("POST", self.url + "/start")
        self.call("POST", self.items[0] + "/tame")
        self.call("POST", self.url + "/complete")
        finished = self.call("GET", self.url)
        self.assertEqual(self.call("POST", self.url + "/complete"), finished)
        self.assertEqual(len(self.call("GET", self.url + "/events")), 3)

    def test_delete_last_pending(self):
        self.draft(3)
        self.call("POST", self.url + "/start")
        self.call("POST", self.items[0] + "/tame")
        self.call("DELETE", self.items[1], code=204)
        before = self.call("GET", self.url)
        self.call("DELETE", self.items[2], code=409)
        self.assertEqual(self.call("GET", self.url), before)
        self.assertEqual(len(self.call("GET", self.url + "/events")), 2)
        self.call("POST", self.items[2] + "/tame")
        self.assertEqual(self.call("GET", self.url)["status"], "active")

    def test_add_requires_pending_dino(self):
        self.draft()
        self.call("POST", self.url + "/start")
        self.call("POST", self.items[0] + "/tame")
        assignments = self.url + "/assignments"
        body = {"player_id": self.pid, "dino_id": 2}
        before = self.call("GET", self.url)
        for route in (assignments, assignments + "/from-roulette"):
            with self.subTest(route=route):
                self.call("POST", route, body, 409)
        self.assertEqual([a["dino_id"] for a in self.call("GET", assignments)], [1])
        self.assertEqual(self.call("GET", self.url), before)
        self.call("POST", self.items[0] + "/untame")
        self.call("POST", assignments, body, 201)
        self.call("POST", assignments + "/from-roulette", {**body, "dino_id": 3}, 201)

    def test_zone_change_requires_pending_dino(self):
        self.draft()
        player = self.url + "/players/" + str(self.pid)
        self.call("PATCH", player, {"spawn_zone_id": 1})
        self.call("POST", self.url + "/start")
        self.call("POST", self.items[0] + "/tame")
        self.call("PATCH", player, {"spawn_zone_id": None}, 409)
        self.assertEqual(self.call("GET", self.url + "/players")[0]["spawn_zone_id"], 1)
        self.call("POST", self.items[0] + "/untame")
        self.assertIsNone(self.call("PATCH", player, {"spawn_zone_id": None})["spawn_zone_id"])

    def test_map_and_player(self):
        self.draft()
        player = self.url + "/players/" + str(self.pid)
        self.call("PATCH", player + "/active", {"is_active": False})
        self.call("POST", self.url + "/start", code=400)
        self.call("PATCH", player + "/active?is_active=true", {"is_active": False}, 422)
        self.call("PATCH", player + "/active", code=422)
        self.call("PATCH", player + "/active?is_active=true")
        self.call("PATCH", self.url, {"map_id": 2}, 400)
        self.call("DELETE", self.items[0], code=204)
        self.call("PATCH", player, {"spawn_zone_id": 1})
        self.call("PATCH", self.url, {"map_id": 2}, 400)
        self.call("PATCH", player, {"spawn_zone_id": None})
        self.call("PATCH", self.url, {"spawn_zone_id": 1})
        data = self.call("PATCH", self.url, {"map_id": 2, "spawn_zone_id": None})
        self.assertEqual((data["map_id"], data["spawn_zone_id"]), (2, None))
        self.call("POST", self.url + "/cancel")
        self.call("POST", self.url + "/cancel")
        self.assertEqual(len(self.call("GET", self.url + "/events")), 1)
