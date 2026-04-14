from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Integer, JSON, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class PlayerRecord(Base):
    __tablename__ = "players"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), index=True)
    health: Mapped[int] = mapped_column(Integer, default=100)
    ammo: Mapped[int] = mapped_column(Integer, default=72)
    inventory: Mapped[list[str]] = mapped_column(JSON, default=list)
    last_known_position: Mapped[dict[str, float]] = mapped_column(JSON, default=dict)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
