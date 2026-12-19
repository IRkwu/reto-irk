from unittest.mock import patch

from sqlalchemy import event

from src.models import Dino, DinoMap
from challenge_case import ChallengeCase


class ChallengeViewsTest(ChallengeCase):
    def test_overlay(self):
        self.draft(3)
        public = "/public" + self.url + "/overlay"
        self.assertEqual(self.call("GET", public)["initial_lives"], 3)
        self.call("POST", self.url + "/start")
        self.call("DELETE", self.items[2], code=204)
        self.call("POST", self.items[0] + "/tame")
        data = self.call("GET", public)
        self.assertEqual((data["initial_lives"], data["total_dinos_count"]), (3, 2))
        for item in (data["players"][0], data["recent_tamed_dinos"][0], self.call("GET", "/public" + self.url + "/events")[0]):
            self.assertEqual((item["id_player"], item["challenge_player_id"]), (7, self.pid))

    def test_roulette_budget(self):
        self.draft()
        queries = []

        @event.listens_for(self.engine, "before_cursor_execute")
        def count(conn, cursor, statement, parameters, context, many):
            if statement.lstrip().upper().startswith("SELECT"):
                queries.append(statement)

        expected = {2, 3}
        for upper in (4, 142):
            if upper > 4:
                with self.sessions.begin() as db:
                    for i in range(4, upper):
                        db.add(Dino(id=i, name=f"Dino{i}", is_active=i != 4,
                                    game="ark_survival_ascended" if i == 5 else "ark_survival_evolved"))
                    db.flush()
                    db.add_all(DinoMap(map_id=1, dino_id=i, is_active=i != 6) for i in range(4, upper))
                expected.update(range(7, upper))
            queries.clear()
            dinos = self.call("GET", self.url + "/roulette/dinos")
            self.assertEqual({d["id"] for d in dinos}, expected)
            self.assertEqual([d["name"] for d in dinos], sorted(d["name"] for d in dinos))
            self.assertLessEqual(len(queries), 3)
            queries.clear()
            self.assertIn(self.call("POST", self.url + "/roulette/roll")["dino"]["id"], expected)
            self.assertLessEqual(len(queries), 3)

    def test_roulette_rejects_taming_fields(self):
        self.draft()
        assignments = self.url + "/assignments"
        route = assignments + "/from-roulette"
        body = {"player_id": self.pid, "dino_id": 2}
        with patch("src.utils.websocket_manager.websocket_manager.broadcast") as send:
            for field, value in (
                ("is_tamed", True), ("tamed_by_player_id", self.pid), ("tamed_at", "2026-12-19T00:00:00Z"),
            ):
                with self.subTest(field=field):
                    self.call("POST", route, {**body, field: value}, 422)
                    self.assertEqual([a["dino_id"] for a in self.call("GET", assignments)], [1])
                    self.assertEqual(self.call("GET", self.url)["current_lives"], 1)
                    send.assert_not_called()

            data = self.call("POST", route, body, 201)["assignment"]
            self.assertEqual((data["dino_id"], data["is_tamed"], data["tamed_by_player_id"], data["tamed_at"]), (2, False, None, None))
            self.assertEqual([a["dino_id"] for a in self.call("GET", assignments)], [1, 2])
            challenge = self.call("GET", self.url)
            self.assertEqual(challenge["current_lives"], 2)
            send.assert_awaited_once_with(challenge["id"], {"type": "assignment_created", "challenge_id": challenge["id"]})
