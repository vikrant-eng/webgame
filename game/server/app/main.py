from __future__ import annotations

import asyncio
import os
import sys
from contextlib import asynccontextmanager
from uuid import uuid4

if __package__ in (None, ""):
    sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.core.math3d import Vec3
from app.core.redis import RedisBus
from app.network.connection_manager import ConnectionManager
from app.schemas.messages import ChatPayload, CombatPayload, InputPayload, InteractionPayload, MessageEnvelope
from app.services.chat import ChatService
from app.services.combat import CombatService
from app.services.player_manager import PlayerManager
from app.services.world_state import WorldStateService

settings = get_settings()
connection_manager = ConnectionManager()
world_service = WorldStateService()
player_manager = PlayerManager(SessionLocal)
chat_service = ChatService(SessionLocal, settings.chat_rate_limit, settings.max_message_length)
combat_service = CombatService()
redis_bus = RedisBus(settings.redis_url)
simulation_task: asyncio.Task[None] | None = None
snapshot_task: asyncio.Task[None] | None = None


async def simulation_loop() -> None:
    tick_interval = 1 / settings.server_tick_rate
    while True:
        world_service.simulate(tick_interval)
        await asyncio.sleep(tick_interval)


async def snapshot_loop() -> None:
    snapshot_interval = 1 / settings.snapshot_rate
    while True:
        delta = world_service.drain_delta()
        if delta["players"] or delta["vehicles"] or delta["npcs"] or delta["events"]:
            await connection_manager.broadcast({"type": "state", "payload": delta})
        stale_players = connection_manager.stale_players(settings.heartbeat_timeout_ms / 1000)
        for player_id in stale_players:
            await disconnect_player(player_id)
        await connection_manager.broadcast({"type": "heartbeat", "payload": {"revision": world_service.revision}})
        await asyncio.sleep(snapshot_interval)


async def handle_redis_event(message: dict) -> None:
    if message.get("type") == "chat":
        await connection_manager.broadcast({"type": "chat", "payload": message["payload"]})


@asynccontextmanager
async def lifespan(_: FastAPI):
    global simulation_task, snapshot_task
    await init_db()
    try:
        await redis_bus.connect()
        await redis_bus.subscribe("world-events", handle_redis_event)
    except Exception:
        pass
    simulation_task = asyncio.create_task(simulation_loop())
    snapshot_task = asyncio.create_task(snapshot_loop())
    yield
    if simulation_task:
        simulation_task.cancel()
    if snapshot_task:
        snapshot_task.cancel()
    await redis_bus.disconnect()


app = FastAPI(title="Webgame Server", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.client_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "players": len(world_service.players), "revision": world_service.revision}


@app.get("/players")
async def players() -> list[dict]:
    return await player_manager.fetch_player_list()


async def disconnect_player(player_id: str) -> None:
    player = world_service.remove_player(player_id)
    await connection_manager.disconnect(player_id)
    if not player:
        return
    await player_manager.save_runtime_state(player_id, player.position.to_dict(), player.health, player.ammo)
    await connection_manager.broadcast({"type": "event", "payload": {"type": "player_leave", "playerId": player_id}})
    await connection_manager.broadcast(
        {
            "type": "player_list",
            "payload": {"players": [{"id": runtime_player.id, "name": runtime_player.name, "health": runtime_player.health} for runtime_player in world_service.players.values()]},
        }
    )


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    player_id = websocket.query_params.get("clientId") or str(uuid4())
    player_name = websocket.query_params.get("playerName", "Player")
    profile = await player_manager.load_or_create_player(player_id, player_name)
    world_service.remove_player(player_id)
    runtime_player = world_service.add_player(
        player_id=player_id,
        name=profile.name,
        health=profile.health,
        ammo=profile.ammo,
        position=profile.last_known_position,
    )
    await connection_manager.connect(player_id, websocket)
    bootstrap_sent = await connection_manager.send(player_id, {"type": "bootstrap", "payload": world_service.bootstrap_payload(player_id)})
    if not bootstrap_sent:
        await disconnect_player(player_id)
        return
    await connection_manager.broadcast({"type": "event", "payload": {"type": "player_join", "playerId": player_id, "name": profile.name}})
    await connection_manager.broadcast(
        {
            "type": "player_list",
            "payload": {"players": [{"id": player.id, "name": player.name, "health": player.health} for player in world_service.players.values()]},
        }
    )

    try:
        while True:
            envelope = MessageEnvelope.model_validate(await websocket.receive_json())
            connection_manager.touch(player_id)
            if envelope.type == "input":
                payload = InputPayload.model_validate(envelope.payload)
                world_service.ingest_input(player_id, payload.model_dump())
                if payload.interact or payload.vehicle_toggle:
                    world_service.handle_generic_interaction(player_id)
                if payload.fire:
                    player = world_service.players[player_id]
                    if player.health <= 0 or player.ammo <= 0 or player.vehicle_id or not combat_service.can_fire(player_id, player.weapon_id):
                        continue
                    combat_service.register_fire(player_id)
                    player.ammo -= 1
                    player.state = "shooting"
                    world_service.mark_dirty("player", player_id)
                    direction = Vec3(0.0, 0.0, 1.0)
                    if abs(payload.yaw) > 0.001:
                        direction = Vec3(*forward_vector(payload.yaw))
                    events = combat_service.resolve_hits(world_service, player_id, player.position + Vec3(0, 1.4, 0), direction)
                    for event in events:
                        world_service.enqueue_event(event.type, event.payload)
            elif envelope.type == "interaction":
                payload = InteractionPayload.model_validate(envelope.payload)
                if payload.kind == "generic":
                    world_service.handle_generic_interaction(player_id)
                elif payload.kind == "vehicle" and payload.target_id:
                    world_service.enter_vehicle(player_id, payload.target_id)
                elif payload.kind == "chair" and payload.target_id:
                    world_service.sit(player_id, payload.target_id)
            elif envelope.type == "combat":
                payload = CombatPayload.model_validate(envelope.payload)
                player = world_service.players[player_id]
                if player.health <= 0 or player.ammo <= 0 or not combat_service.can_fire(player_id, player.weapon_id):
                    continue
                combat_service.register_fire(player_id)
                player.ammo -= 1
                origin = Vec3(**payload.origin)
                direction = Vec3(**payload.direction)
                events = combat_service.resolve_hits(world_service, player_id, origin, direction)
                for event in events:
                    world_service.enqueue_event(event.type, event.payload)
            elif envelope.type == "chat":
                payload = ChatPayload.model_validate(envelope.payload)
                content = chat_service.validate_message(player_id, payload.message)
                record = await chat_service.persist(player_id, runtime_player.name, content, payload.recipient_id)
                chat_payload = {
                    "id": record.id,
                    "senderId": player_id,
                    "senderName": runtime_player.name,
                    "recipientId": payload.recipient_id,
                    "channel": record.channel,
                    "message": content,
                }
                await connection_manager.broadcast({"type": "chat", "payload": chat_payload})
                try:
                    await redis_bus.publish("world-events", {"type": "chat", "payload": chat_payload})
                except Exception:
                    pass
            elif envelope.type == "heartbeat":
                await connection_manager.send(player_id, {"type": "heartbeat", "payload": {"ack": True, "revision": world_service.revision}})
    except WebSocketDisconnect:
        await disconnect_player(player_id)
    except Exception:
        await disconnect_player(player_id)


def forward_vector(yaw: float) -> tuple[float, float, float]:
    from math import sin, cos

    return sin(yaw), 0.0, cos(yaw)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.app_host,
        port=settings.app_port,
        reload=settings.app_env == "development",
    )
