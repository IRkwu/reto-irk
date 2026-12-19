import os
import re
import unittest
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch
from uuid import uuid4

from dotenv import dotenv_values
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.schema import CreateSchema, DropSchema

from challenge_case import ChallengeCase
from src.repositories import challenge_event_repository


@unittest.skipUnless(os.environ.get("IRK_TEST_LOCAL_PG") == "1", "Requiere PostgreSQL local aislado")
class PostgreSQLActions(ChallengeCase):
    def make_engine(self):
        url = make_url(dotenv_values(".env", interpolate=False)["DATABASE_URL"])
        if url.host not in {"localhost", "127.0.0.1", "::1"} or url.query or url.get_backend_name() != "postgresql":
            raise RuntimeError("Se requiere PostgreSQL local sin opciones de conexión")
        if os.environ.get("IRK_TEST_PSYCOPG2") == "1":
            url = url.set(drivername="postgresql+psycopg2")
        schema = "irk_test_" + uuid4().hex
        admin = create_engine(url, connect_args={"connect_timeout": 5})
        self.addCleanup(admin.dispose)
        with admin.begin() as conn:
            conn.execute(CreateSchema(schema))

        def cleanup():
            if not re.fullmatch("irk_test_[0-9a-f]{32}", schema):
                raise RuntimeError("Esquema inesperado")
            with admin.begin() as conn:
                conn.execute(DropSchema(schema, cascade=True))

        self.addCleanup(cleanup)
        engine = create_engine(url, connect_args={"options": f"-c search_path={schema} -c lock_timeout=5000 -c statement_timeout=10000"})
        self.addCleanup(engine.dispose)
        with engine.connect() as conn:
            self.assertEqual(conn.exec_driver_sql("SELECT current_schema()").scalar_one(), schema)
        return engine

    def simultaneous(self, path):
        gate = Barrier(2, timeout=10)

        def post():
            gate.wait()
            return self.client.post(path, json={}).status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(post) for _ in range(2)]
            return sorted(f.result(timeout=25) for f in futures)

    def test_decrements(self):
        self.draft(2)
        self.call("POST", self.url + "/start")
        self.assertEqual(self.simultaneous(self.url + "/lives/decrease"), [200, 200])
        self.assertEqual(self.call("GET", self.url)["current_lives"], 0)
        events = self.call("GET", self.url + "/events")
        self.assertEqual([e["lives_after"] for e in events if e["event_type"] == "life_decreased"], [0, 1])

    def test_tame_once(self):
        self.draft(2)
        self.call("POST", self.url + "/start")
        self.assertEqual(self.simultaneous(self.items[0] + "/tame"), [200, 400])
        self.assertEqual(self.call("GET", self.url)["current_lives"], 3)
        events = self.call("GET", self.url + "/events")
        self.assertEqual(sum(e["event_type"] == "dino_tamed" for e in events), 1)

    def test_rollback(self):
        self.draft()
        self.call("POST", self.url + "/start")
        with patch.object(challenge_event_repository, "create_challenge_event", side_effect=RuntimeError):
            self.call("POST", self.url + "/lives/decrease", {}, 500)
        self.assertEqual(self.call("GET", self.url)["current_lives"], 1)
        self.assertEqual(len(self.call("GET", self.url + "/events")), 1)
