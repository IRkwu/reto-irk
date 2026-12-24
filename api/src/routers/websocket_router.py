from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from src.utils.overlay_sockets import overlay_sockets
from src.utils.websocket_manager import websocket_manager

router = APIRouter(tags=["websockets"])

@router.websocket("/ws/challenges/{challenge_id}")
async def challenge_websocket(websocket: WebSocket, challenge_id: int) -> None:
    await websocket_manager.connect(challenge_id, websocket)
    await websocket.send_json({"type": "connected", "challenge_id": challenge_id})

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        websocket_manager.disconnect(challenge_id, websocket)

@router.websocket("/ws/overlay-layouts")
async def overlay_editors_websocket(websocket: WebSocket) -> None:
    try:
        await overlay_sockets.join_editors(websocket)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        overlay_sockets.leave_editors(websocket)

@router.websocket("/ws/overlay-layouts/{player_id}")
async def overlay_websocket(websocket: WebSocket, player_id: int) -> None:
    try:
        await overlay_sockets.join_overlay(player_id, websocket)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        await overlay_sockets.leave_overlay(player_id, websocket)
