import { useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';

import { snapshotBuffer } from '../network/snapshotBuffer';
import type { BufferedKind, NpcState, PlayerState, VehicleState } from '../types';

type EntityMap = {
  players: PlayerState;
  vehicles: VehicleState;
  npcs: NpcState;
};

export function useBufferedEntity<K extends BufferedKind>(kind: K, id: string, fallback: EntityMap[K]) {
  const [state, setState] = useState<EntityMap[K]>(fallback);

  useEffect(() => {
    setState(fallback);
  }, [fallback]);

  useFrame(() => {
    const sampled = snapshotBuffer.sample(kind, id, performance.now() - 100);
    if (sampled) {
      setState(sampled as EntityMap[K]);
    }
  });

  return state;
}
