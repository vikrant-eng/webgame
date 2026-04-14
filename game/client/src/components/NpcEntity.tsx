import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { HumanoidBody } from './HumanoidBody';
import { SoldierCharacter } from './SoldierCharacter';
import { useBufferedEntity } from './useBufferedEntity';
import type { NpcState } from '../types';

const stateColor: Record<NpcState['state'], string> = {
  idle: '#b0bec5',
  patrol: '#81c784',
  wander: '#4db6ac',
  chase: '#ff7043',
  flee: '#ffd54f',
};

export function NpcEntity({ npc }: { npc: NpcState }) {
  const renderState = useBufferedEntity('npcs', npc.id, npc);
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!group.current) {
      return;
    }
    group.current.position.lerp(
      new THREE.Vector3(renderState.position.x, renderState.position.y + 0.4, renderState.position.z),
      Math.min(1, delta * 8),
    );
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, renderState.yaw, Math.min(1, delta * 8));
  });

  return (
    <group ref={group}>
      <SoldierCharacter
        motion={renderState.state}
        fallback={
          <HumanoidBody
            motion={renderState.state}
            palette={{
              skin: '#8d654d',
              jacket: stateColor[renderState.state],
              shirt: '#d7d4cd',
              pants: '#2f3742',
              boots: '#1a1d23',
              hair: '#1e1815',
              gear: '#7f878f',
            }}
          />
        }
      />
      <Html position={[0, 1.8, 0]} center distanceFactor={16}>
        <div className="npc-tag">{renderState.state}</div>
      </Html>
    </group>
  );
}
