import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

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
      <mesh castShadow position={[0, 1.1, 0]}>
        <capsuleGeometry args={[0.4, 1.2, 4, 8]} />
        <meshStandardMaterial color={local ? '#ffcf44' : '#64b5f6'} />
      </mesh>
      <mesh castShadow position={[0, 2.3, 0]}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color="#f1d2b6" />
      </mesh>
      <mesh castShadow position={[0.28, 1.55, 0.15]} rotation-z={-0.3}>
        <boxGeometry args={[0.52, 0.08, 0.08]} />
        <meshStandardMaterial color="#262626" />
      </mesh>
      {!local && (
        <Html position={[0, 2.9, 0]} center distanceFactor={16}>
          <div className="name-tag">{renderState.name}</div>
        </Html>
      )}
    </group>
  );
}
