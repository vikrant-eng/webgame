from __future__ import annotations

import asyncio
from collections import defaultdict
from time import monotonic

from fastapi import WebSocket
from starlette.websockets import WebSocketDisconnect


class ConnectionManager:
    def __init__(self) -> None:
        self.connections: dict[str, WebSocket] = {}
        self.last_heartbeat: dict[str, float] = defaultdict(monotonic)

    async def connect(self, player_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.connections[player_id] = websocket
        self.last_heartbeat[player_id] = monotonic()

    async def disconnect(self, player_id: str) -> None:
        websocket = self.connections.pop(player_id, None)
        self.last_heartbeat.pop(player_id, None)
        if websocket:
            await asyncio.sleep(0)

    def touch(self, player_id: str) -> None:
        self.last_heartbeat[player_id] = monotonic()

    def stale_players(self, timeout_seconds: float) -> list[str]:
        now = monotonic()
        return [
            player_id
            for player_id, timestamp in self.last_heartbeat.items()
            if now - timestamp > timeout_seconds
        ]

    async def send(self, player_id: str, message: dict) -> bool:
        websocket = self.connections.get(player_id)
        if not websocket:
            return False
        try:
            await websocket.send_json(message)
            return True
        except (WebSocketDisconnect, RuntimeError):
            await self.disconnect(player_id)
            return False
        except Exception:
            await self.disconnect(player_id)
            return False

    async def broadcast(self, message: dict) -> None:
        disconnected: list[str] = []
        for player_id, websocket in list(self.connections.items()):
            try:
                await websocket.send_json(message)
            except (WebSocketDisconnect, RuntimeError, Exception):
                disconnected.append(player_id)
        for player_id in disconnected:
            await self.disconnect(player_id)
