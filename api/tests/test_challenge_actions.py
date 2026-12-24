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

    def test_finish_is_manual(self):
        self.draft()
        self.call("POST", self.url + "/start")
        with patch("src.utils.websocket_manager.websocket_manager.broadcast") as send:
            self.call("POST", self.items[0] + "/tame")
            self.assertEqual([c.args[1]["type"] for c in send.call_args_list], ["dino_tamed"])
        data = self.call("GET", self.url)
        self.assertEqual((data["status"], data["current_lives"], data["completed_at"]), ("active", 2, None))
        self.call("POST", self.items[0] + "/untame")
        self.call("POST", self.url + "/complete", code=400)
        self.call("POST", self.items[0] + "/tame")
        self.assertEqual(self.call("POST", self.url + "/complete")["status"], "completed")
        self.call("POST", self.items[0] + "/untame", code=400)
        self.assertEqual([e["event_type"] for e in self.call("GET", self.url + "/events")],
                         ["challenge_completed", "dino_tamed", "dino_untamed", "dino_tamed", "challenge_started"])

    def test_cancel_reason(self):
        for body, message in (
            (None, "Desafio cancelado"),
            ({}, "Desafio cancelado"),
            ({"reason": "   "}, "Desafio cancelado"),
            ({"reason": "  Nos quedamos sin vidas "}, "Nos quedamos sin vidas"),
            ({"reason": "x" * 120}, "x" * 120),
        ):
            with self.subTest(body=body):
                self.draft()
                self.call("POST", self.url + "/start")
                self.assertEqual(self.call("POST", self.url + "/cancel", body)["status"], "cancelled")
                self.call("POST", self.url + "/cancel", {"reason": "Otro"})
                events = self.call("GET", self.url + "/events")
                self.assertEqual([(e["event_type"], e["message"]) for e in events][0], ("challenge_cancelled", message))
                self.assertEqual(len(events), 2)

    def test_invalid_cancel_reason(self):
        self.draft()
        self.call("POST", self.url + "/start")
        self.call("POST", self.url + "/cancel", {"reason": "x" * 121}, 422)
        self.call("POST", self.url + "/cancel", {"motivo": "x"}, 422)
        self.assertEqual(self.call("GET", self.url)["status"], "active")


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
