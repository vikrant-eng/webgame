from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.models.player import PlayerRecord


class PlayerManager:
    def __init__(self, session_factory: async_sessionmaker):
        self.session_factory = session_factory

    async def load_or_create_player(self, player_id: str, name: str) -> PlayerRecord:
        async with self.session_factory() as session:
            record = await session.get(PlayerRecord, player_id)
            if record:
                record.name = name or record.name
                await session.commit()
                await session.refresh(record)
                return record

            record = PlayerRecord(
                id=player_id,
                name=name,
                health=100,
                ammo=72,
                inventory=["pistol"],
                last_known_position={"x": 0.0, "y": 1.0, "z": 0.0},
                last_seen_at=datetime.now(timezone.utc),
            )
            session.add(record)
            await session.commit()
            await session.refresh(record)
            return record

    async def save_runtime_state(self, player_id: str, position: dict[str, float], health: int, ammo: int) -> None:
        async with self.session_factory() as session:
            record = await session.get(PlayerRecord, player_id)
            if not record:
                return
            record.last_known_position = position
            record.health = health
            record.ammo = ammo
            record.last_seen_at = datetime.now(timezone.utc)
            await session.commit()

    async def fetch_player_list(self) -> list[dict]:
        async with self.session_factory() as session:
            result = await session.execute(select(PlayerRecord))
            records = result.scalars().all()
            return [{"id": record.id, "name": record.name, "health": record.health} for record in records]
