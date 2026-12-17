from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from typing import Any
from fastapi import WebSocket

logger = logging.getLogger(__name__)

EventSubscriber = Callable[[dict[str, Any]], Awaitable[None]]


class WebSocketManager:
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

    @property
    def client_count(self) -> int:
        return len(self._connections)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        async with self._lock:
            targets = list(self._connections)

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
                    self._connections.discard(ws)


class EventBus:
    """In-process pub/sub bus connecting shipment mutations to WebSockets and future AI/analytics subscribers."""

    def __init__(self, ws_manager: WebSocketManager) -> None:
        self.ws_manager = ws_manager
        self._subscribers: list[EventSubscriber] = []

    def subscribe(self, handler: EventSubscriber) -> None:
        """Register an async subscriber (e.g., anomaly detector or agentic dispatcher)."""
        self._subscribers.append(handler)

    async def publish(self, event_name: str, data: dict[str, Any]) -> None:
        envelope = {"type": event_name, "data": data}
        await self.ws_manager.broadcast(envelope)
        for handler in self._subscribers:
            try:
                await handler(envelope)
            except Exception:
                logger.exception("EventBus subscriber failed for %s", event_name)
