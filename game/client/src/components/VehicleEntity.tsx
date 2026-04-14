import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { useBufferedEntity } from './useBufferedEntity';
import type { VehicleState } from '../types';

export function VehicleEntity({ vehicle }: { vehicle: VehicleState }) {
  const renderState = useBufferedEntity('vehicles', vehicle.id, vehicle);
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!group.current) {
      return;
    }
    const speedFactor = Math.min(Math.abs(renderState.speed) / 24, 1);
    const bank = -renderState.velocity.x * 0.02;
    const pitch = -speedFactor * 0.08;
    group.current.position.lerp(
      new THREE.Vector3(renderState.position.x, renderState.position.y + 0.8, renderState.position.z),
      Math.min(1, delta * 8),
    );
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, renderState.yaw, Math.min(1, delta * 8));
    group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, bank, Math.min(1, delta * 5));
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pitch, Math.min(1, delta * 5));
  });

  return (
    <group ref={group}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.9, 4.2]} />
        <meshStandardMaterial color={renderState.driverId ? '#ef5350' : '#90a4ae'} metalness={0.62} roughness={0.28} />
      </mesh>
      <mesh castShadow position={[0, 0.7, -0.2]}>
        <boxGeometry args={[1.9, 0.7, 2]} />
        <meshStandardMaterial color="#5d6772" metalness={0.78} roughness={0.14} />
      </mesh>
      {[
        [-1.05, -0.45, 1.4],
        [1.05, -0.45, 1.4],
        [-1.05, -0.45, -1.4],
        [1.05, -0.45, -1.4],
      ].map((wheel, index) => (
        <mesh key={index} castShadow position={wheel as [number, number, number]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.45, 0.45, 0.35, 12]} />
          <meshStandardMaterial color="#1d1d1d" />
        </mesh>
      ))}
      <mesh position={[0, 0.32, 2.08]}>
        <planeGeometry args={[1.15, 0.18]} />
        <meshBasicMaterial color="#d8e9f7" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}
