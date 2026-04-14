import type { BufferedKind, NpcState, PlayerState, VehicleState } from '../types';

type Sample<T> = {
  timestamp: number;
  state: T;
};

type EntityStateMap = {
  players: PlayerState;
  vehicles: VehicleState;
  npcs: NpcState;
};

class SnapshotBuffer {
  private readonly buffers: Record<BufferedKind, Map<string, Sample<any>[]>> = {
    players: new Map(),
    vehicles: new Map(),
    npcs: new Map(),
  };

  push<K extends BufferedKind>(kind: K, id: string, state: EntityStateMap[K], timestamp = performance.now()) {
    const queue = this.buffers[kind].get(id) ?? [];
    queue.push({ timestamp, state });
    this.buffers[kind].set(id, queue.slice(-20));
  }

  sample<K extends BufferedKind>(kind: K, id: string, renderTimestamp: number): EntityStateMap[K] | null {
    const queue = this.buffers[kind].get(id);
    if (!queue?.length) {
      return null;
    }
    let previous = queue[0];
    for (const sample of queue) {
      if (sample.timestamp <= renderTimestamp) {
        previous = sample;
      }
    }
    const next = queue.find((sample) => sample.timestamp >= renderTimestamp) ?? queue[queue.length - 1];
    if (!previous || !next || previous.timestamp === next.timestamp) {
      return previous?.state ?? next?.state ?? null;
    }
    const alpha = (renderTimestamp - previous.timestamp) / Math.max(next.timestamp - previous.timestamp, 1);
    return interpolateState(kind, previous.state, next.state, alpha) as EntityStateMap[K];
  }
}

function interpolateScalar(a: number, b: number, alpha: number) {
  return a + (b - a) * alpha;
}

function interpolateState(kind: BufferedKind, current: PlayerState | VehicleState | NpcState, next: PlayerState | VehicleState | NpcState, alpha: number) {
  const position = {
    x: interpolateScalar(current.position.x, next.position.x, alpha),
    y: interpolateScalar(current.position.y, next.position.y, alpha),
    z: interpolateScalar(current.position.z, next.position.z, alpha),
  };
  const velocity = {
    x: interpolateScalar(current.velocity.x, next.velocity.x, alpha),
    y: interpolateScalar(current.velocity.y, next.velocity.y, alpha),
    z: interpolateScalar(current.velocity.z, next.velocity.z, alpha),
  };
  if (kind === 'players') {
    return {
      ...(current as PlayerState),
      ...(next as PlayerState),
      position,
      velocity,
      yaw: interpolateScalar(current.yaw, next.yaw, alpha),
    };
  }
  if (kind === 'vehicles') {
    return {
      ...(current as VehicleState),
      ...(next as VehicleState),
      position,
      velocity,
      yaw: interpolateScalar(current.yaw, next.yaw, alpha),
      speed: interpolateScalar((current as VehicleState).speed, (next as VehicleState).speed, alpha),
    };
  }
  return {
    ...(current as NpcState),
    ...(next as NpcState),
    position,
    velocity,
    yaw: interpolateScalar(current.yaw, next.yaw, alpha),
  };
}

export const snapshotBuffer = new SnapshotBuffer();
