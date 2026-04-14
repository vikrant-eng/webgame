from __future__ import annotations

from collections import defaultdict, deque
from time import monotonic

from sqlalchemy.ext.asyncio import async_sessionmaker

from app.models.chat import ChatMessageRecord


class ChatService:
    def __init__(self, session_factory: async_sessionmaker, rate_limit: int, max_length: int):
        self.session_factory = session_factory
        self.rate_limit = rate_limit
        self.max_length = max_length
        self.message_windows: dict[str, deque[float]] = defaultdict(deque)

    def validate_message(self, sender_id: str, content: str) -> str:
        normalized = content.strip()
        if not normalized:
            raise ValueError("Message is empty.")
        if len(normalized) > self.max_length:
            raise ValueError("Message too long.")

        window = self.message_windows[sender_id]
        now = monotonic()
        while window and now - window[0] > 1.0:
            window.popleft()
        if len(window) >= self.rate_limit:
            raise ValueError("Rate limit exceeded.")
        window.append(now)
        return normalized

    async def persist(self, sender_id: str, sender_name: str, content: str, recipient_id: str | None = None) -> ChatMessageRecord:
        channel = "private" if recipient_id else "global"
        async with self.session_factory() as session:
            record = ChatMessageRecord(
                sender_id=sender_id,
                sender_name=sender_name,
                recipient_id=recipient_id,
                channel=channel,
                content=content,
            )
            session.add(record)
            await session.commit()
            await session.refresh(record)
            return record
