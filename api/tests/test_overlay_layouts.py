from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.pool import StaticPool

from challenge_case import Base, ChallengeCase, app, get_current_admin
from src.models import Player
from src.repositories import overlay_layout_repository as layout_repo


class OverlayLayoutTests(ChallengeCase):
    def setUp(self):
        super().setUp()
        with self.sessions.begin() as db:
            db.add(Player(id=8, name="Q"))

    def save(self, player_id=7, layout=None, source="tab-a", code=200):
        return self.call("PUT", f"/overlay-layouts/{player_id}", {"layout": layout or {"style": "tek"}, "source": source}, code)

    def public(self, player_id=7, code=200):
        return self.call("GET", f"/public/overlay-layouts/{player_id}", code=code)

    def test_player_without_layout_reads_null(self):
        self.assertEqual(self.public(), {"player_id": 7, "revision": 0, "layout": None})
        self.assertEqual(self.call("GET", "/overlay-layouts"), [])
        self.public(99, 404)

    def test_each_player_keeps_their_own_layout(self):
        self.save(7, {"style": "tek"})
        self.save(8, {"style": "hud"})
        self.assertEqual(self.save(7, {"style": "chrome"})["revision"], 2)
        self.assertEqual(self.public(7), {"player_id": 7, "revision": 2, "layout": {"style": "chrome"}})
        self.assertEqual(self.public(8), {"player_id": 8, "revision": 1, "layout": {"style": "hud"}})
        self.assertEqual([item["player_id"] for item in self.call("GET", "/overlay-layouts")], [7, 8])

    def test_rejects_unknown_players_and_bad_bodies(self):
        self.save(99, code=404)
        self.save(7, {"text": "x" * 17_000}, code=422)
        self.save(7, source="", code=422)
        self.call("PUT", "/overlay-layouts/7", {"layout": [1], "source": "a"}, 422)
        self.assertIsNone(self.public()["layout"])

    def test_writing_and_listing_need_a_session(self):
        del app.dependency_overrides[get_current_admin]
        self.save(code=401)
        self.call("GET", "/overlay-layouts", code=401)
        self.call("POST", "/overlay-layouts/7/test", {"kind": "dino_tamed"}, 401)
        self.public()

    def test_deleting_the_player_removes_the_layout(self):
        self.save(8)
        self.call("DELETE", "/players/8", code=204)
        with self.sessions() as db:
            self.assertEqual(db.execute(text("SELECT count(*) FROM player_overlay_layouts")).scalar(), 0)

    def test_startup_adds_the_table_to_an_existing_database(self):
        engine = create_engine("sqlite://", poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        previous = [table for name, table in Base.metadata.tables.items() if name != "player_overlay_layouts"]
        Base.metadata.create_all(engine, tables=previous)
        with engine.begin() as connection:
            connection.execute(text("INSERT INTO players (id, name, is_active) VALUES (1, 'P', 1)"))
        Base.metadata.create_all(engine)
        self.assertTrue(inspect(engine).has_table("player_overlay_layouts"))
        with engine.connect() as connection:
            self.assertEqual(connection.execute(text("SELECT name FROM players")).scalar(), "P")


class OverlayLayoutConcurrencyTests(ChallengeCase):
    def make_engine(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        return create_engine(f"sqlite:///{(Path(folder.name) / 'test.sqlite').as_posix()}")

    def test_simultaneous_saves_get_their_own_revision(self):
        barrier = Barrier(2, timeout=10)

        def save(style):
            with self.sessions.begin() as db:
                barrier.wait()
                saved = layout_repo.save_overlay_layout(db, 7, {"style": style})
                return saved.revision, saved.layout

        with ThreadPoolExecutor(2) as threads:
            for turn in range(30):
                results = sorted(threads.map(save, ("tek", "hud")), key=lambda item: item[0])
                self.assertEqual([revision for revision, _ in results], [turn * 2 + 1, turn * 2 + 2])
                with self.sessions() as db:
                    stored = layout_repo.get_overlay_layout(db, 7)
                    self.assertEqual((stored.revision, stored.layout), results[-1])


class OverlaySocketTests(ChallengeCase):
    def setUp(self):
        super().setUp()
        with self.sessions.begin() as db:
            db.add(Player(id=8, name="Q"))
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def test_changes_reach_only_that_player_and_every_editor(self):
        with (
            self.client.websocket_connect("/ws/overlay-layouts") as editor,
            self.client.websocket_connect("/ws/overlay-layouts/7") as first,
            self.client.websocket_connect("/ws/overlay-layouts/8") as second,
        ):
            self.assertEqual(
                [editor.receive_json() for _ in range(3)],
                [{"type": "presence", "connected": ids} for ids in ([], [7], [7, 8])],
            )
            self.call("PUT", "/overlay-layouts/7", {"layout": {"style": "tek"}, "source": "tab-a"})
            message = {"type": "layout", "player_id": 7, "revision": 1, "layout": {"style": "tek"}}
            self.assertEqual(first.receive_json(), message)
            self.assertEqual(editor.receive_json(), {**message, "source": "tab-a"})
            self.call("PUT", "/overlay-layouts/8", {"layout": {"style": "hud"}, "source": "tab-a"})
            self.assertEqual(second.receive_json()["layout"], {"style": "hud"})

    def test_presence_waits_for_the_last_overlay_of_the_player(self):
        with self.client.websocket_connect("/ws/overlay-layouts") as editor:
            with self.client.websocket_connect("/ws/overlay-layouts/7"):
                with self.client.websocket_connect("/ws/overlay-layouts/7"):
                    pass
            self.assertEqual([editor.receive_json()["connected"] for _ in range(5)], [[], [7], [7], [7], []])

    def test_alert_test_reports_whether_the_overlay_was_connected(self):
        url = "/overlay-layouts/7/test"
        self.assertEqual(self.call("POST", url, {"kind": "challenge_lost"}), {"delivered": False})
        with self.client.websocket_connect("/ws/overlay-layouts/7") as overlay:
            self.assertEqual(self.call("POST", url, {"kind": "challenge_lost"}), {"delivered": True})
            self.assertEqual(overlay.receive_json(), {"type": "test", "kind": "challenge_lost"})
        self.call("POST", url, {"kind": "other"}, 422)


class OverlayPayloadTests(ChallengeCase):
    def test_overlay_reports_tames_pending_dinos_and_recent_events(self):
        self.draft(3)
        self.call("POST", self.url + "/start")
        with self.sessions.begin() as db:
            db.execute(text("UPDATE challenge_dino_assignments SET player_id = NULL WHERE dino_id = 3"))
        self.call("POST", self.items[0] + "/tame")
        data = self.call("GET", "/public" + self.url + "/overlay")
        self.assertEqual(data["players"][0]["tamed_count"], 1)
        self.assertEqual(
            [(item["id_dino"], item["dino_name"], item["challenge_player_id"]) for item in data["pending_dinos"]],
            [(2, "Dino2", self.pid), (3, "Dino3", None)],
        )
        self.assertIn("image_url", data["map"])
        latest = data["recent_events"][0]
        self.assertEqual((latest["event_type"], latest["id_dino"], latest["lives_after"]), ("dino_tamed", 1, 4))
        self.assertLess(latest["seconds_ago"], 20)

    def test_overlay_does_not_query_per_pending_dino(self):
        self.draft(3)
        self.call("POST", self.url + "/start")
        queries = []
        event.listen(self.engine, "before_cursor_execute", lambda *args: queries.append(args[2]))
        self.call("GET", "/public" + self.url + "/overlay")
        self.assertEqual(len([query for query in queries if "FROM dinos" in query]), 1)

    def test_last_tamed_dino_ignores_undone_tames(self):
        self.draft(3)
        self.call("POST", self.url + "/start")

        def latest():
            return self.call("GET", "/public" + self.url + "/overlay")["last_tamed_dino"]

        self.assertIsNone(latest())
        self.call("POST", self.items[1] + "/tame")
        self.call("POST", self.items[0] + "/tame")
        self.assertEqual(latest(), {"id_dino": 1, "dino_name": "Dino1", "dino_image_url": None})
        self.call("POST", self.items[0] + "/untame")
        self.assertEqual(latest()["id_dino"], 2)
        self.call("POST", self.items[1] + "/untame")
        self.assertIsNone(latest())

    def test_last_tamed_dino_breaks_ties_and_accepts_missing_dates(self):
        self.draft(3)
        self.call("POST", self.url + "/start")
        for tamed_at, dino_id in ((None, 3), ("2026-12-24 10:00:00.000000", 2)):
            with self.sessions.begin() as db:
                db.execute(
                    text("UPDATE challenge_dino_assignments SET is_tamed = 1, tamed_at = :moment WHERE dino_id <= :last"),
                    {"moment": tamed_at, "last": dino_id},
                )
            data = self.call("GET", "/public" + self.url + "/overlay")
            self.assertEqual(data["last_tamed_dino"]["id_dino"], dino_id)
