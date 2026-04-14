from __future__ import annotations

from dataclasses import dataclass
from math import atan2, sqrt


@dataclass
class Vec3:
    x: float
    y: float
    z: float

    def copy(self) -> "Vec3":
        return Vec3(self.x, self.y, self.z)

    def to_dict(self) -> dict[str, float]:
        return {"x": round(self.x, 3), "y": round(self.y, 3), "z": round(self.z, 3)}

    def __add__(self, other: "Vec3") -> "Vec3":
        return Vec3(self.x + other.x, self.y + other.y, self.z + other.z)

    def __sub__(self, other: "Vec3") -> "Vec3":
        return Vec3(self.x - other.x, self.y - other.y, self.z - other.z)

    def __mul__(self, scale: float) -> "Vec3":
        return Vec3(self.x * scale, self.y * scale, self.z * scale)

    def length(self) -> float:
        return sqrt(self.x * self.x + self.y * self.y + self.z * self.z)

    def normalized(self) -> "Vec3":
        length = self.length()
        if length <= 0.0001:
            return Vec3(0.0, 0.0, 0.0)
        return Vec3(self.x / length, self.y / length, self.z / length)

    def horizontal(self) -> "Vec3":
        return Vec3(self.x, 0.0, self.z)

    def yaw(self) -> float:
        return atan2(self.x, self.z)


def clamp(value: float, min_value: float, max_value: float) -> float:
    return max(min_value, min(max_value, value))


def distance(a: Vec3, b: Vec3) -> float:
    return (a - b).length()


def lerp(a: Vec3, b: Vec3, alpha: float) -> Vec3:
    return Vec3(
        a.x + (b.x - a.x) * alpha,
        a.y + (b.y - a.y) * alpha,
        a.z + (b.z - a.z) * alpha,
    )


def forward_from_yaw(yaw: float) -> Vec3:
    from math import sin, cos

    return Vec3(sin(yaw), 0.0, cos(yaw))
