import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { HumanoidBody } from './HumanoidBody';
import { SoldierCharacter } from './SoldierCharacter';
import { useBufferedEntity } from './useBufferedEntity';
import type { PlayerState } from '../types';

export function PlayerAvatar({
  player,
  local = false,
}: {
  player: PlayerState;
  local?: boolean;
}) {
  const bufferedState = useBufferedEntity('players', player.id, player);
  const renderState = local ? player : bufferedState;
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!group.current) {
      return;
    }
    group.current.position.lerp(
      new THREE.Vector3(renderState.position.x, renderState.position.y - 1, renderState.position.z),
      Math.min(1, delta * 10),
    );
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, renderState.yaw, Math.min(1, delta * 10));
  });

  return (
    <group ref={group}>
      <SoldierCharacter
        motion={renderState.state}
        fallback={
          <HumanoidBody
            motion={renderState.state}
            posture={renderState.state === 'sitting' || renderState.state === 'driving' ? 'seated' : 'standing'}
            palette={
              local
                ? {
                    skin: '#d9b196',
                    jacket: '#4f5d75',
                    shirt: '#8896b1',
                    pants: '#25303f',
                    boots: '#161b22',
                    hair: '#261b17',
                    gear: '#737d89',
                  }
                : {
                    skin: '#c89874',
                    jacket: '#5f6f86',
                    shirt: '#d6dde7',
                    pants: '#39485c',
                    boots: '#15181d',
                    hair: '#352822',
                    gear: '#626d78',
                  }
            }
          />
        }
      />
      {!local && (
        <Html position={[0, 2.9, 0]} center distanceFactor={16}>
          <div className="name-tag">{renderState.name}</div>
        </Html>
      )}
    </group>
  );
}
