from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from typing import Any
from fastapi import WebSocket

logger = logging.getLogger(__name__)

EventSubscriber = Callable[[dict[str, Any]], Awaitable[None]]


class WebSocketManager:
<<<<<<< HEAD
    """Manages active WebSocket clients and broadcasts real-time shipment & inventory updates."""

    def __init__(self) -> None:
        self._connections: dict[WebSocket, set[str]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, channels: set[str] | None = None) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections[websocket] = set(channels or {"shipments"})

    async def enable_channel(self, websocket: WebSocket, channel: str) -> None:
        async with self._lock:
            if websocket in self._connections:
                self._connections[websocket].add(channel)

    async def disconnect(self, websocket: WebSocket) -> None:
        async with self._lock:
            self._connections.pop(websocket, None)
=======
    """Manages active WebSocket clients and broadcasts real-time shipment updates."""

    def __init__(self) -> None:
        self._connections: set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections.add(websocket)

    async def disconnect(self, websocket: WebSocket) -> None:
        async with self._lock:
            self._connections.discard(websocket)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

    @property
    def client_count(self) -> int:
        return len(self._connections)

<<<<<<< HEAD
    async def broadcast(self, payload: dict[str, Any], channel: str | None = None) -> None:
        async with self._lock:
            targets = [
                ws
                for ws, chs in self._connections.items()
                if channel is None or channel in chs
            ]
=======
    async def broadcast(self, payload: dict[str, Any]) -> None:
        async with self._lock:
            targets = list(self._connections)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

        if not targets:
            return

        stale: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                stale.append(ws)

        if stale:
            async with self._lock:
                for ws in stale:
<<<<<<< HEAD
                    self._connections.pop(ws, None)


class EventBus:
    """In-process pub/sub bus connecting shipment mutations to WebSockets and AI/analytics subscribers."""
=======
                    self._connections.discard(ws)


class EventBus:
    """In-process pub/sub bus connecting shipment mutations to WebSockets and future AI/analytics subscribers."""
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

    def __init__(self, ws_manager: WebSocketManager) -> None:
        self.ws_manager = ws_manager
        self._subscribers: list[EventSubscriber] = []

    def subscribe(self, handler: EventSubscriber) -> None:
<<<<<<< HEAD
        """Register an async subscriber (e.g., anomaly detector or inventory predictor)."""
        self._subscribers.append(handler)

    async def publish(
        self, event_name: str, data: dict[str, Any], channel: str | None = None
    ) -> None:
        envelope = {"type": event_name, "data": data}
        await self.ws_manager.broadcast(envelope, channel=channel)
=======
        """Register an async subscriber (e.g., anomaly detector or agentic dispatcher)."""
        self._subscribers.append(handler)

    async def publish(self, event_name: str, data: dict[str, Any]) -> None:
        envelope = {"type": event_name, "data": data}
        await self.ws_manager.broadcast(envelope)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        for handler in self._subscribers:
            try:
                await handler(envelope)
            except Exception:
                logger.exception("EventBus subscriber failed for %s", event_name)
