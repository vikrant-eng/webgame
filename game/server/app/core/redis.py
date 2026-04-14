from __future__ import annotations

import asyncio
import json
from collections.abc import Awaitable, Callable

from redis.asyncio import Redis


class RedisBus:
    def __init__(self, url: str):
        self.url = url
        self.redis: Redis | None = None
        self._listener_task: asyncio.Task[None] | None = None

    async def connect(self) -> None:
        self.redis = Redis.from_url(self.url, decode_responses=True)
        await self.redis.ping()

    async def disconnect(self) -> None:
        if self._listener_task:
            self._listener_task.cancel()
            self._listener_task = None
        if self.redis:
            await self.redis.aclose()
            self.redis = None

    async def publish(self, channel: str, payload: dict) -> None:
        if not self.redis:
            return
        await self.redis.publish(channel, json.dumps(payload))

    async def subscribe(self, channel: str, handler: Callable[[dict], Awaitable[None]]) -> None:
        if not self.redis:
            return
        pubsub = self.redis.pubsub()
        await pubsub.subscribe(channel)

        async def _listen() -> None:
            async for message in pubsub.listen():
                if message["type"] != "message":
                    continue
                await handler(json.loads(message["data"]))

        self._listener_task = asyncio.create_task(_listen())
