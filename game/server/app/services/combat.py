from __future__ import annotations

from dataclasses import dataclass
from time import monotonic

from app.core.math3d import Vec3, clamp, distance


WEAPONS = {
    "pistol": {"cooldown": 0.25, "damage": 20, "range": 50.0},
}


@dataclass
class CombatEvent:
    type: str
    payload: dict


class CombatService:
    def __init__(self) -> None:
        self.last_fire: dict[str, float] = {}

    def can_fire(self, player_id: str, weapon_id: str) -> bool:
        cooldown = WEAPONS[weapon_id]["cooldown"]
        last_fire = self.last_fire.get(player_id, 0.0)
        return monotonic() - last_fire >= cooldown

    def register_fire(self, player_id: str) -> None:
        self.last_fire[player_id] = monotonic()

    def resolve_hits(self, world: "WorldStateService", attacker_id: str, origin: Vec3, direction: Vec3) -> list[CombatEvent]:
        from app.services.world_state import RuntimeNpc, RuntimePlayer

        attacker = world.players[attacker_id]
        weapon = WEAPONS[attacker.weapon_id]
        hit_events: list[CombatEvent] = []
        direction = direction.normalized()
        if direction.length() <= 0.0001:
            return hit_events

        closest_hit: tuple[str, float, RuntimePlayer | RuntimeNpc] | None = None
        for entity in list(world.players.values()) + list(world.npcs.values()):
            if entity.id == attacker_id or entity.health <= 0:
                continue
            hit_distance = ray_sphere_intersection(origin, direction, entity.position, 0.85)
            if hit_distance is None or hit_distance > weapon["range"]:
                continue
            if closest_hit is None or hit_distance < closest_hit[1]:
                closest_hit = (entity.id, hit_distance, entity)

        if closest_hit is None:
            hit_events.append(CombatEvent(type="miss", payload={"attackerId": attacker_id}))
            return hit_events

        _, _, target = closest_hit
        target.health = clamp(target.health - weapon["damage"], 0, 100)
        world.mark_dirty(target.kind, target.id)
        if target.kind == "npc":
            target.target_player_id = attacker_id
            target.ai_state = "chase" if target.health > 35 else "flee"
        hit_events.append(
            CombatEvent(
                type="damage",
                payload={
                    "attackerId": attacker_id,
                    "targetId": target.id,
                    "targetKind": target.kind,
                    "damage": weapon["damage"],
                    "health": target.health,
                },
            )
        )
        if target.health <= 0:
            hit_events.append(
                CombatEvent(type="elimination", payload={"targetId": target.id, "targetKind": target.kind, "attackerId": attacker_id})
            )
        return hit_events


def ray_sphere_intersection(origin: Vec3, direction: Vec3, center: Vec3, radius: float) -> float | None:
    offset = center - origin
    projection = offset.x * direction.x + offset.y * direction.y + offset.z * direction.z
    if projection < 0:
        return None
    closest = origin + direction * projection
    if distance(closest, center) > radius:
        return None
    return projection
