from __future__ import annotations

from dataclasses import dataclass, field
from itertools import cycle
from math import atan2
from random import Random

from app.core.math3d import Vec3, clamp, distance, forward_from_yaw


WORLD_BOUNDS = 280.0
PLAYER_WALK_SPEED = 6.0
PLAYER_SPRINT_SPEED = 10.0
PLAYER_JUMP_VELOCITY = 6.5
GRAVITY = -18.0
VEHICLE_ACCELERATION = 18.0
VEHICLE_BRAKE = 22.0
VEHICLE_DRAG = 2.5
VEHICLE_STEER = 1.9
VEHICLE_MAX_SPEED = 24.0


@dataclass
class InputState:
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


@dataclass
class RuntimeActor:
    id: str
    kind: str
    position: Vec3
    velocity: Vec3
    yaw: float
    health: int


@dataclass
class RuntimePlayer(RuntimeActor):
    name: str
    ammo: int
    state: str = "idle"
    input_state: InputState = field(default_factory=InputState)
    grounded: bool = True
    vehicle_id: str | None = None
    chair_id: str | None = None
    weapon_id: str = "pistol"
    connected: bool = True
    camera_mode: str = "follow"


@dataclass
class RuntimeVehicle(RuntimeActor):
    driver_id: str | None = None
    speed: float = 0.0


@dataclass
class RuntimeNpc(RuntimeActor):
    ai_state: str = "idle"
    patrol_route: list[Vec3] = field(default_factory=list)
    patrol_index: int = 0
    target_player_id: str | None = None


@dataclass
class RuntimeChair:
    id: str
    position: Vec3
    occupied_by: str | None = None


class WorldStateService:
    def __init__(self) -> None:
        self.players: dict[str, RuntimePlayer] = {}
        self.vehicles: dict[str, RuntimeVehicle] = {}
        self.npcs: dict[str, RuntimeNpc] = {}
        self.chairs: dict[str, RuntimeChair] = {}
        self.revision = 0
        self.events: list[dict] = []
        self._dirty: dict[str, set[str]] = {"player": set(), "vehicle": set(), "npc": set()}
        self._random = Random(7)
        self._seed_world()

    def _seed_world(self) -> None:
        for index, position in enumerate(
            [
                Vec3(10, 0.5, -6),
                Vec3(-16, 0.5, -8),
                Vec3(32, 0.5, 14),
            ]
        ):
            vehicle_id = f"vehicle-{index + 1}"
            self.vehicles[vehicle_id] = RuntimeVehicle(
                id=vehicle_id,
                kind="vehicle",
                position=position,
                velocity=Vec3(0, 0, 0),
                yaw=0.0,
                health=100,
            )

        for index, position in enumerate([Vec3(6, 0.0, 8), Vec3(-10, 0.0, 14), Vec3(22, 0.0, -10)]):
            chair_id = f"chair-{index + 1}"
            self.chairs[chair_id] = RuntimeChair(id=chair_id, position=position)

        patrol_sets = [
            [Vec3(-24, 0, -24), Vec3(-12, 0, -12), Vec3(-24, 0, 4), Vec3(-36, 0, -8)],
            [Vec3(12, 0, 28), Vec3(28, 0, 24), Vec3(30, 0, 4), Vec3(8, 0, 6)],
            [Vec3(40, 0, -30), Vec3(58, 0, -24), Vec3(48, 0, -6), Vec3(34, 0, -16)],
        ]

        for index, patrol in enumerate(patrol_sets):
            npc_id = f"npc-{index + 1}"
            self.npcs[npc_id] = RuntimeNpc(
                id=npc_id,
                kind="npc",
                position=patrol[0].copy(),
                velocity=Vec3(0, 0, 0),
                yaw=0.0,
                health=100,
                ai_state="patrol",
                patrol_route=patrol,
            )

    def add_player(self, player_id: str, name: str, health: int = 100, ammo: int = 72, position: dict | None = None) -> RuntimePlayer:
        spawn = Vec3(0, 1, 0) if not position else Vec3(position["x"], max(1.0, position["y"]), position["z"])
        player = RuntimePlayer(
            id=player_id,
            kind="player",
            name=name,
            position=spawn,
            velocity=Vec3(0, 0, 0),
            yaw=0.0,
            health=health,
            ammo=ammo,
        )
        self.players[player_id] = player
        self.mark_dirty("player", player_id)
        return player

    def remove_player(self, player_id: str) -> RuntimePlayer | None:
        player = self.players.get(player_id)
        if not player:
            return None
        player.connected = False
        if player.vehicle_id:
            vehicle = self.vehicles.get(player.vehicle_id)
            if vehicle:
                vehicle.driver_id = None
                self.mark_dirty("vehicle", vehicle.id)
        if player.chair_id:
            chair = self.chairs.get(player.chair_id)
            if chair:
                chair.occupied_by = None
        return self.players.pop(player_id, None)

    def ingest_input(self, player_id: str, payload: dict) -> None:
        player = self.players.get(player_id)
        if not player:
            return
        player.input_state = InputState(**payload)
        player.camera_mode = player.input_state.camera_mode
        self.mark_dirty("player", player_id)

    def mark_dirty(self, kind: str, entity_id: str) -> None:
        self._dirty[kind].add(entity_id)

    def enqueue_event(self, event_type: str, payload: dict) -> None:
        self.events.append({"type": event_type, "payload": payload})

    def handle_generic_interaction(self, player_id: str) -> None:
        player = self.players[player_id]
        if player.vehicle_id:
            self.exit_vehicle(player_id)
            return
        if player.chair_id:
            self.stand_up(player_id)
            return

        closest_vehicle = self.find_nearest_vehicle(player.position, 4.0)
        if closest_vehicle:
            self.enter_vehicle(player_id, closest_vehicle.id)
            return

        closest_chair = self.find_nearest_chair(player.position, 2.5)
        if closest_chair:
            self.sit(player_id, closest_chair.id)

    def enter_vehicle(self, player_id: str, vehicle_id: str) -> bool:
        player = self.players[player_id]
        vehicle = self.vehicles.get(vehicle_id)
        if not vehicle or vehicle.driver_id or distance(player.position, vehicle.position) > 4.0:
            return False
        vehicle.driver_id = player_id
        player.vehicle_id = vehicle_id
        player.state = "driving"
        player.velocity = Vec3(0, 0, 0)
        player.position = vehicle.position.copy()
        self.mark_dirty("vehicle", vehicle_id)
        self.mark_dirty("player", player_id)
        self.enqueue_event("interaction", {"actorId": player_id, "kind": "vehicle_enter", "targetId": vehicle_id})
        return True

    def exit_vehicle(self, player_id: str) -> bool:
        player = self.players[player_id]
        if not player.vehicle_id:
            return False
        vehicle = self.vehicles[player.vehicle_id]
        vehicle.driver_id = None
        player.position = vehicle.position + Vec3(1.8, 0.0, 0.0)
        player.vehicle_id = None
        player.state = "idle"
        self.mark_dirty("vehicle", vehicle.id)
        self.mark_dirty("player", player_id)
        self.enqueue_event("interaction", {"actorId": player_id, "kind": "vehicle_exit", "targetId": vehicle.id})
        return True

    def sit(self, player_id: str, chair_id: str) -> bool:
        player = self.players[player_id]
        chair = self.chairs.get(chair_id)
        if not chair or chair.occupied_by or distance(player.position, chair.position) > 2.5:
            return False
        chair.occupied_by = player_id
        player.chair_id = chair_id
        player.state = "sitting"
        player.position = chair.position + Vec3(0.0, 0.6, 0.0)
        self.mark_dirty("player", player_id)
        self.enqueue_event("interaction", {"actorId": player_id, "kind": "chair_sit", "targetId": chair_id})
        return True

    def stand_up(self, player_id: str) -> bool:
        player = self.players[player_id]
        if not player.chair_id:
            return False
        chair = self.chairs[player.chair_id]
        chair.occupied_by = None
        player.position = chair.position + Vec3(0.8, 0.0, 0.8)
        player.chair_id = None
        player.state = "idle"
        self.mark_dirty("player", player_id)
        self.enqueue_event("interaction", {"actorId": player_id, "kind": "chair_exit", "targetId": chair.id})
        return True

    def find_nearest_vehicle(self, position: Vec3, max_distance: float) -> RuntimeVehicle | None:
        closest: RuntimeVehicle | None = None
        best_distance = max_distance
        for vehicle in self.vehicles.values():
            candidate_distance = distance(position, vehicle.position)
            if candidate_distance <= best_distance:
                best_distance = candidate_distance
                closest = vehicle
        return closest

    def find_nearest_chair(self, position: Vec3, max_distance: float) -> RuntimeChair | None:
        closest: RuntimeChair | None = None
        best_distance = max_distance
        for chair in self.chairs.values():
            candidate_distance = distance(position, chair.position)
            if candidate_distance <= best_distance:
                best_distance = candidate_distance
                closest = chair
        return closest

    def serialize_player(self, player: RuntimePlayer) -> dict:
        return {
            "id": player.id,
            "name": player.name,
            "position": player.position.to_dict(),
            "velocity": player.velocity.to_dict(),
            "yaw": round(player.yaw, 3),
            "health": player.health,
            "ammo": player.ammo,
            "state": player.state,
            "vehicleId": player.vehicle_id,
            "chairId": player.chair_id,
            "weaponId": player.weapon_id,
            "cameraMode": player.camera_mode,
        }

    def serialize_vehicle(self, vehicle: RuntimeVehicle) -> dict:
        return {
            "id": vehicle.id,
            "position": vehicle.position.to_dict(),
            "velocity": vehicle.velocity.to_dict(),
            "yaw": round(vehicle.yaw, 3),
            "driverId": vehicle.driver_id,
            "speed": round(vehicle.speed, 3),
            "health": vehicle.health,
        }

    def serialize_npc(self, npc: RuntimeNpc) -> dict:
        return {
            "id": npc.id,
            "position": npc.position.to_dict(),
            "velocity": npc.velocity.to_dict(),
            "yaw": round(npc.yaw, 3),
            "health": npc.health,
            "state": npc.ai_state,
            "targetPlayerId": npc.target_player_id,
        }

    def bootstrap_payload(self, player_id: str) -> dict:
        return {
            "playerId": player_id,
            "world": {
                "players": [self.serialize_player(player) for player in self.players.values()],
                "vehicles": [self.serialize_vehicle(vehicle) for vehicle in self.vehicles.values()],
                "npcs": [self.serialize_npc(npc) for npc in self.npcs.values()],
                "chairs": [
                    {"id": chair.id, "position": chair.position.to_dict(), "occupiedBy": chair.occupied_by}
                    for chair in self.chairs.values()
                ],
                "config": {"bounds": WORLD_BOUNDS, "vehicleMaxSpeed": VEHICLE_MAX_SPEED},
            },
        }

    def drain_delta(self) -> dict:
        payload = {
            "revision": self.revision,
            "players": [self.serialize_player(self.players[player_id]) for player_id in self._dirty["player"] if player_id in self.players],
            "vehicles": [
                self.serialize_vehicle(self.vehicles[vehicle_id]) for vehicle_id in self._dirty["vehicle"] if vehicle_id in self.vehicles
            ],
            "npcs": [self.serialize_npc(self.npcs[npc_id]) for npc_id in self._dirty["npc"] if npc_id in self.npcs],
            "events": self.events[:],
            "serverTime": self.revision,
        }
        self.events.clear()
        for dirty_set in self._dirty.values():
            dirty_set.clear()
        return payload

    def simulate(self, dt: float) -> None:
        self.revision += 1
        self._simulate_players(dt)
        self._simulate_vehicles(dt)
        self._simulate_npcs(dt)

    def _simulate_players(self, dt: float) -> None:
        for player in self.players.values():
            if player.health <= 0:
                continue
            if player.vehicle_id or player.chair_id:
                continue

            input_state = player.input_state
            local = Vec3(clamp(input_state.move_x, -1.0, 1.0), 0.0, clamp(input_state.move_z, -1.0, 1.0))
            length = local.length()
            if length > 1.0:
                local = local.normalized()
            speed = PLAYER_SPRINT_SPEED if input_state.sprint else PLAYER_WALK_SPEED
            if length > 0.001:
                forward = forward_from_yaw(input_state.yaw)
                right = Vec3(forward.z, 0.0, -forward.x)
                desired = (right * local.x) + (forward * local.z)
                horizontal_velocity = desired.normalized() * speed
                player.velocity.x = horizontal_velocity.x
                player.velocity.z = horizontal_velocity.z
                player.yaw = atan2(horizontal_velocity.x, horizontal_velocity.z)
            else:
                player.velocity.x *= 0.65
                player.velocity.z *= 0.65

            if input_state.jump and player.grounded:
                player.velocity.y = PLAYER_JUMP_VELOCITY
                player.grounded = False

            player.velocity.y += GRAVITY * dt
            player.position = player.position + player.velocity * dt
            if player.position.y <= 1.0:
                player.position.y = 1.0
                player.velocity.y = 0.0
                player.grounded = True

            player.position.x = clamp(player.position.x, -WORLD_BOUNDS, WORLD_BOUNDS)
            player.position.z = clamp(player.position.z, -WORLD_BOUNDS, WORLD_BOUNDS)

            if input_state.aim:
                player.state = "aiming"
            elif length <= 0.05:
                player.state = "idle"
            elif input_state.sprint:
                player.state = "running"
            else:
                player.state = "walking"
            self.mark_dirty("player", player.id)

    def _simulate_vehicles(self, dt: float) -> None:
        for vehicle in self.vehicles.values():
            driver = self.players.get(vehicle.driver_id) if vehicle.driver_id else None
            if driver:
                throttle = clamp(driver.input_state.move_z, -1.0, 1.0)
                steer = clamp(driver.input_state.move_x, -1.0, 1.0)
                if throttle >= 0:
                    vehicle.speed += throttle * VEHICLE_ACCELERATION * dt
                else:
                    vehicle.speed += throttle * VEHICLE_BRAKE * dt
                vehicle.speed -= vehicle.speed * VEHICLE_DRAG * dt
                vehicle.speed = clamp(vehicle.speed, -10.0, VEHICLE_MAX_SPEED)
                vehicle.yaw += steer * VEHICLE_STEER * dt * max(0.3, min(abs(vehicle.speed) / VEHICLE_MAX_SPEED, 1.0))
                forward = forward_from_yaw(vehicle.yaw)
                vehicle.velocity = forward * vehicle.speed
                vehicle.position = vehicle.position + vehicle.velocity * dt
                vehicle.position.x = clamp(vehicle.position.x, -WORLD_BOUNDS, WORLD_BOUNDS)
                vehicle.position.z = clamp(vehicle.position.z, -WORLD_BOUNDS, WORLD_BOUNDS)

                driver.position = vehicle.position.copy()
                driver.yaw = vehicle.yaw
                driver.state = "driving"
                self.mark_dirty("player", driver.id)
            else:
                vehicle.speed *= 0.96
                vehicle.velocity = vehicle.velocity * 0.96
                if abs(vehicle.speed) < 0.05:
                    vehicle.speed = 0.0
                    vehicle.velocity = Vec3(0, 0, 0)
            self.mark_dirty("vehicle", vehicle.id)

    def _simulate_npcs(self, dt: float) -> None:
        for npc in self.npcs.values():
            if npc.health <= 0:
                continue
            closest_player = self._nearest_player(npc.position)
            active = closest_player is not None and distance(npc.position, closest_player.position) <= 80.0
            if not active:
                continue

            if npc.target_player_id and npc.target_player_id in self.players:
                target = self.players[npc.target_player_id]
                if target.health <= 0:
                    npc.target_player_id = None
                    npc.ai_state = "wander"
                elif npc.ai_state == "flee":
                    direction = (npc.position - target.position).normalized()
                    npc.velocity = direction * 6.5
                else:
                    npc.ai_state = "chase"
                    direction = (target.position - npc.position).normalized()
                    npc.velocity = direction * 7.5
            elif npc.patrol_route:
                target_point = npc.patrol_route[npc.patrol_index]
                if distance(npc.position, target_point) < 1.5:
                    npc.patrol_index = (npc.patrol_index + 1) % len(npc.patrol_route)
                    target_point = npc.patrol_route[npc.patrol_index]
                direction = (target_point - npc.position).normalized()
                npc.velocity = direction * 3.0
                npc.ai_state = "wander" if self._random.random() > 0.85 else "patrol"
            else:
                npc.velocity = Vec3(0, 0, 0)
                npc.ai_state = "idle"

            npc.position = npc.position + npc.velocity * dt
            if npc.velocity.length() > 0.1:
                npc.yaw = npc.velocity.yaw()
            npc.position.x = clamp(npc.position.x, -WORLD_BOUNDS, WORLD_BOUNDS)
            npc.position.z = clamp(npc.position.z, -WORLD_BOUNDS, WORLD_BOUNDS)
            self.mark_dirty("npc", npc.id)

    def _nearest_player(self, position: Vec3) -> RuntimePlayer | None:
        candidates = [player for player in self.players.values() if player.health > 0]
        if not candidates:
            return None
        return min(candidates, key=lambda player: distance(player.position, position))
