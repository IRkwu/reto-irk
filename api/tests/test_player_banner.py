from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.pool import StaticPool

from challenge_case import Base, ChallengeCase


class PlayerBannerTests(ChallengeCase):
    def banner(self, player_id=7):
        return self.call("GET", f"/players/{player_id}")["banner"]

    def test_player_without_banner_reads_null(self):
        self.assertIsNone(self.banner())

    def test_create_and_update_banner(self):
        created = self.call("POST", "/players", {"name": "N", "banner": {"tone": "dunes", "dino_id": 2}}, 201)
        self.assertEqual(created["banner"], {"tone": "dunes", "dino": {"id": 2, "name": "Dino2", "image_url": None}})
        updated = self.call("PATCH", f"/players/{created['id']}", {"banner": {"tone": "abyss", "dino_id": 3}})
        self.assertEqual((updated["banner"]["tone"], updated["banner"]["dino"]["id"]), ("abyss", 3))
        self.assertEqual(self.banner(created["id"]), updated["banner"])

    def test_other_changes_keep_the_banner_and_null_clears_it(self):
        self.call("PATCH", "/players/7", {"banner": {"tone": "forest"}})
        self.call("PATCH", "/players/7", {"name": "Otro"})
        self.assertEqual(self.banner(), {"tone": "forest", "dino": None})
        self.call("PATCH", "/players/7", {"banner": None})
        self.assertIsNone(self.banner())

    def test_rejects_unknown_tone_and_dino(self):
        self.call("PATCH", "/players/7", {"banner": {"tone": "lava"}}, 422)
        self.call("PATCH", "/players/7", {"banner": {"tone": "blood", "dino_id": 99}}, 404)
        self.assertIsNone(self.banner())

    def test_deleting_the_dino_keeps_the_tone_and_deleting_the_player_removes_the_banner(self):
        self.call("PATCH", "/players/7", {"banner": {"tone": "nebula", "dino_id": 1}})
        self.call("DELETE", "/dinos/1", code=204)
        self.assertEqual(self.banner(), {"tone": "nebula", "dino": None})
        self.call("DELETE", "/players/7", code=204)
        with self.sessions() as db:
            self.assertEqual(db.execute(text("SELECT count(*) FROM player_banners")).scalar(), 0)

    def test_listing_players_does_not_query_per_banner(self):
        for number in range(6):
            self.call("POST", "/players", {"name": f"J{number}", "banner": {"tone": "blood", "dino_id": 1}}, 201)
        queries = []
        event.listen(self.engine, "before_cursor_execute", lambda *args: queries.append(args[2]))
        self.assertEqual(len(self.call("GET", "/players")), 7)
        self.assertLessEqual(len(queries), 2)

    def test_startup_adds_the_table_to_an_existing_database(self):
        engine = create_engine("sqlite://", poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        previous = [table for name, table in Base.metadata.tables.items() if name != "player_banners"]
        Base.metadata.create_all(engine, tables=previous)
        with engine.begin() as connection:
            connection.execute(text("INSERT INTO players (id, name, is_active) VALUES (1, 'P', 1)"))
        Base.metadata.create_all(engine)
        self.assertTrue(inspect(engine).has_table("player_banners"))
        with engine.connect() as connection:
            self.assertEqual(connection.execute(text("SELECT name FROM players")).scalar(), "P")
