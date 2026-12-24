from fastapi import WebSocket

from src.utils.websocket_manager import WebSocketManager

EDITORS_ROOM = 0


class OverlaySockets:
    def __init__(self) -> None:
        self._overlays = WebSocketManager()
        self._editors = WebSocketManager()

    def connected_players(self) -> list[int]:
        return sorted(self._overlays.active_connections)

    async def join_overlay(self, player_id: int, websocket: WebSocket) -> None:
        await self._overlays.connect(player_id, websocket)
        await self._send_presence()

    async def leave_overlay(self, player_id: int, websocket: WebSocket) -> None:
        self._overlays.disconnect(player_id, websocket)
        await self._send_presence()

    async def join_editors(self, websocket: WebSocket) -> None:
        await self._editors.connect(EDITORS_ROOM, websocket)
        await websocket.send_json(self._presence())

    def leave_editors(self, websocket: WebSocket) -> None:
        self._editors.disconnect(EDITORS_ROOM, websocket)

    async def send_layout(self, saved: dict, source: str) -> None:
        message = {"type": "layout", **saved}
        await self._overlays.broadcast(saved["player_id"], message)
        await self._editors.broadcast(EDITORS_ROOM, {**message, "source": source})

    async def send_test(self, player_id: int, kind: str) -> bool:
        await self._overlays.broadcast(player_id, {"type": "test", "kind": kind})
        return player_id in self._overlays.active_connections

    def _presence(self) -> dict:
        return {"type": "presence", "connected": self.connected_players()}

    async def _send_presence(self) -> None:
        await self._editors.broadcast(EDITORS_ROOM, self._presence())


overlay_sockets = OverlaySockets()
