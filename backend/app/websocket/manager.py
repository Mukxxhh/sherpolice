"""WebSocket dashboard manager."""

from __future__ import annotations

import asyncio
import json
import logging
from collections import defaultdict

from fastapi import WebSocket, WebSocketDisconnect
from jose import JWTError

from app.core.security import decode_token, parse_uuid

log = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self) -> None:
        self._rooms: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, station_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._rooms[station_id].add(websocket)
        log.info("WS connected station=%s clients=%s", station_id, len(self._rooms[station_id]))

    def disconnect(self, station_id: str, websocket: WebSocket) -> None:
        self._rooms[station_id].discard(websocket)

    async def broadcast(self, station_id: str, message: dict) -> None:
        dead: list[WebSocket] = []
        payload = json.dumps(message)
        for ws in self._rooms.get(station_id, set()):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(station_id, ws)


manager = ConnectionManager()


async def _validate_ws_token(websocket: WebSocket, station_id: str) -> bool:
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4401, reason="Missing token")
        return False
    try:
        payload = decode_token(token)
        if payload.get("typ") == "mfa_challenge":
            await websocket.close(code=4401, reason="MFA required")
            return False
        rank_level = int(payload.get("rank_level") or 0)
        jwt_station = parse_uuid(payload.get("station_id"))
        if rank_level < 8 and jwt_station and str(jwt_station) != station_id:
            await websocket.close(code=4403, reason="Station scope violation")
            return False
        return True
    except (JWTError, ValueError, TypeError):
        await websocket.close(code=4401, reason="Invalid token")
        return False


async def dashboard_ws_handler(websocket: WebSocket, station_id: str) -> None:
    if not await _validate_ws_token(websocket, station_id):
        return
    await manager.connect(station_id, websocket)
    try:
        await websocket.send_json(
            {"type": "connected", "station_id": station_id, "advisory": "Real-time dashboard feed"}
        )
        while True:
            try:
                await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
            except asyncio.TimeoutError:
                await websocket.send_json({"type": "heartbeat", "station_id": station_id})
    except WebSocketDisconnect:
        manager.disconnect(station_id, websocket)
