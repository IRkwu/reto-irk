import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

with patch.dict(os.environ, DATABASE_URL="sqlite://", ADMIN_USERNAME="test",
                ADMIN_PASSWORD="test", SECRET_KEY="local-test", ALGORITHM="HS256"):
    from src.main import app
    from src.core.security import get_current_admin
    from src.database.base import Base
    from src.database.session import get_db
    from src.models import Dino, DinoMap, Map, Player, SpawnZone


class ChallengeCase(unittest.TestCase):
    def make_engine(self):
        engine = create_engine("sqlite://", poolclass=StaticPool,
                               connect_args={"check_same_thread": False})

        @event.listens_for(engine, "connect")
        def enable_fk(connection, record):
            connection.execute("PRAGMA foreign_keys=ON")

        return engine

    def setUp(self):
        self.engine = self.make_engine()
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(self.engine, autoflush=False)

        def database():
            with self.sessions() as db:
                yield db

        overrides = patch.dict(app.dependency_overrides, {
            get_db: database, get_current_admin: lambda: {"username": "test"}
        })
        overrides.start()
        self.addCleanup(overrides.stop)
        self.client = TestClient(app, raise_server_exceptions=False)
        self.addCleanup(self.client.close)
        with self.sessions.begin() as db:
            db.add_all([Map(id=1, name="A"), Map(id=2, name="B"), Player(id=7, name="P")])
            db.add_all(Dino(id=i, name=f"Dino{i}") for i in range(1, 4))
            db.flush()
            db.add(SpawnZone(id=1, map_id=1, name="Z"))
            db.add_all(DinoMap(map_id=1, dino_id=i) for i in range(1, 4))

    def call(self, method, url, body=None, code=200):
        response = self.client.request(method, url, json=body)
        self.assertEqual(response.status_code, code, response.text)
        return response.json() if code < 400 and code != 204 else None

    def draft(self, count=1):
        data = self.call("POST", "/challenges", {"name": "C", "map_id": 1}, 201)
        self.url = f"/challenges/{data['id']}"
        player = self.call("POST", self.url + "/players",
                           {"player_id": 7, "position": 1}, 201)
        self.pid = player["id"]
        self.items = []
        for i in range(1, count + 1):
            data = self.call("POST", self.url + "/assignments",
                             {"player_id": self.pid, "dino_id": i}, 201)
            self.items.append(self.url + "/assignments/" + str(data["id"]))
