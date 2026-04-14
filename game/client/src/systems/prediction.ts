import type { InputState, PlayerState, Vec3, VehicleState } from '../types';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const normalize = (vector: Vec3): Vec3 => {
  const length = Math.hypot(vector.x, vector.y, vector.z);
  if (length < 0.0001) {
    return { x: 0, y: 0, z: 0 };
  }
  return {
    x: vector.x / length,
    y: vector.y / length,
    z: vector.z / length,
  };
};

const forwardFromYaw = (yaw: number): Vec3 => ({
  x: Math.sin(yaw),
  y: 0,
  z: Math.cos(yaw),
});

export function predictPlayer(player: PlayerState, input: InputState, dt: number, worldBounds: number): PlayerState {
  if (player.vehicleId || player.chairId) {
    return {
      ...player,
      yaw: input.yaw,
      cameraMode: input.cameraMode,
    };
  }

  const speed = input.sprint ? 10 : 6;
  const forward = forwardFromYaw(input.yaw);
  const right = { x: forward.z, y: 0, z: -forward.x };
  const rawMove = normalize({
    x: right.x * input.moveX + forward.x * input.moveZ,
    y: 0,
    z: right.z * input.moveX + forward.z * input.moveZ,
  });
  const velocity = {
    x: rawMove.x * speed,
    y: player.position.y > 1 ? player.velocity.y - 18 * dt : input.jump ? 6.5 : 0,
    z: rawMove.z * speed,
  };
  const nextPosition = {
    x: clamp(player.position.x + velocity.x * dt, -worldBounds, worldBounds),
    y: Math.max(1, player.position.y + velocity.y * dt),
    z: clamp(player.position.z + velocity.z * dt, -worldBounds, worldBounds),
  };

  return {
    ...player,
    position: nextPosition,
    velocity,
    yaw: rawMove.x || rawMove.z ? Math.atan2(rawMove.x, rawMove.z) : player.yaw,
    cameraMode: input.cameraMode,
    state: input.aim
      ? 'aiming'
      : Math.abs(input.moveX) + Math.abs(input.moveZ) < 0.1
        ? 'idle'
        : input.sprint
          ? 'running'
          : 'walking',
  };
}

export function predictVehicle(vehicle: VehicleState, input: InputState, dt: number): VehicleState {
  const throttle = clamp(input.moveZ, -1, 1);
  const steering = clamp(input.moveX, -1, 1);
  const nextSpeed = clamp(vehicle.speed + throttle * 18 * dt - vehicle.speed * 2.5 * dt, -10, 24);
  const yaw = vehicle.yaw + steering * 1.9 * dt * Math.max(0.3, Math.min(Math.abs(nextSpeed) / 24, 1));
  const forward = forwardFromYaw(yaw);
  const velocity = { x: forward.x * nextSpeed, y: 0, z: forward.z * nextSpeed };
  return {
    ...vehicle,
    speed: nextSpeed,
    yaw,
    velocity,
    position: {
      x: vehicle.position.x + velocity.x * dt,
      y: vehicle.position.y,
      z: vehicle.position.z + velocity.z * dt,
    },
  };
}
