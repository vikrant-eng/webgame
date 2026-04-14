from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class MessageEnvelope(BaseModel):
    type: Literal["input", "state", "chat", "interaction", "combat", "heartbeat", "hello", "event", "player_list", "bootstrap"]
    payload: dict[str, Any] = Field(default_factory=dict)


class InputPayload(BaseModel):
    sequence: int = 0
    move_x: float = 0.0
    move_z: float = 0.0
    jump: bool = False
    sprint: bool = False
    fire: bool = False
    interact: bool = False
    yaw: float = 0.0
    pitch: float = 0.0
    aim: bool = False
    camera_mode: str = "follow"
    vehicle_toggle: bool = False


class ChatPayload(BaseModel):
    message: str
    recipient_id: str | None = None


class InteractionPayload(BaseModel):
    kind: Literal["generic", "vehicle", "chair"]
    target_id: str | None = None


class CombatPayload(BaseModel):
    origin: dict[str, float]
    direction: dict[str, float]
