import unittest
from unittest.mock import AsyncMock, patch

from challenge_case import ChallengeCase
from src.repositories import challenge_event_repository
from src.utils.websocket_manager import WebSocketManager


class ChallengeActionsTest(ChallengeCase):
    def test_failed_action(self):
        self.draft()
        self.call("POST", self.url + "/start")
        for url in (self.url + "/lives/decrease", self.items[0] + "/tame"):
            with patch.object(challenge_event_repository, "create_challenge_event", side_effect=RuntimeError), patch("src.utils.websocket_manager.websocket_manager.broadcast") as send:
                self.call("POST", url, {}, 500)
                send.assert_not_called()
            data = self.call("GET", self.url)
            self.assertEqual((data["current_lives"], data["completed_dinos_count"], data["status"]), (1, 0, "active"))
            self.assertEqual(len(self.call("GET", self.url + "/events")), 1)

    def test_tame_and_finish(self):
        self.draft()
        self.call("POST", self.url + "/start")
        self.call("POST", self.items[0] + "/tame")
        data = self.call("GET", self.url)
        self.assertEqual((data["status"], data["current_lives"]), ("completed", 2))
        self.assertEqual([e["event_type"] for e in self.call("GET", self.url + "/events")],
                         ["challenge_completed", "dino_tamed", "challenge_started"])


class WebSocketManagerTest(unittest.IsolatedAsyncioTestCase):
    async def test_disconnect(self):
        manager = WebSocketManager()
        first, second = AsyncMock(), AsyncMock()
        first.send_json.side_effect = OSError()
        await manager.connect(1, first)
        await manager.connect(1, second)
        await manager.broadcast(1, {"type": "dino_tamed"})
        second.send_json.assert_awaited_once_with({"type": "dino_tamed"})
        self.assertEqual(manager.active_connections[1], [second])
