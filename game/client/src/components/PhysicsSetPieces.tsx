import * as CANNON from 'cannon-es';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { useEngine } from '../engine/EngineProvider';

type PropInstance = {
  id: string;
  kind: 'crate' | 'barrier';
  position: [number, number, number];
  size: [number, number, number];
  impulse: [number, number, number];
};

function createProps(): PropInstance[] {
  return [
    { id: 'crate-1', kind: 'crate', position: [6, 6, -2], size: [1.2, 1.2, 1.2], impulse: [0.8, 0, 0.2] },
    { id: 'crate-2', kind: 'crate', position: [7.4, 8, -1.3], size: [1.2, 1.2, 1.2], impulse: [-0.4, 0, 0.3] },
    { id: 'crate-3', kind: 'crate', position: [8.6, 10, -2.1], size: [1.2, 1.2, 1.2], impulse: [0.2, 0, -0.2] },
    { id: 'barrier-1', kind: 'barrier', position: [-5, 4.5, 10], size: [1.8, 0.9, 0.45], impulse: [0.6, 0, 0] },
    { id: 'barrier-2', kind: 'barrier', position: [-4.2, 6.2, 10.6], size: [1.8, 0.9, 0.45], impulse: [-0.2, 0, 0.2] },
    { id: 'barrier-3', kind: 'barrier', position: [-6.1, 7.9, 10.1], size: [1.8, 0.9, 0.45], impulse: [0.15, 0, -0.25] },
  ];
}

export function PhysicsSetPieces() {
  const { physics } = useEngine();
  const meshes = useRef<Record<string, THREE.Mesh | null>>({});
  const props = useMemo(() => createProps(), []);

  useEffect(() => {
    physics.createGround('world-ground');
    props.forEach((prop) => {
      const body = physics.createBoxBody(prop.id, prop.size, prop.position, {
        mass: prop.kind === 'crate' ? 18 : 28,
        material: physics.dynamicMaterial,
        linearDamping: 0.26,
        angularDamping: 0.34,
      });
      body.applyImpulse(
        new CANNON.Vec3(prop.impulse[0], 0, prop.impulse[2]),
        new CANNON.Vec3(0, 0, 0),
      );
    });

    return () => {
      props.forEach((prop) => physics.removeBody(prop.id));
    };
  }, [physics, props]);

  useFrame(() => {
    props.forEach((prop) => {
      const body = physics.getBody(prop.id);
      const mesh = meshes.current[prop.id];
      if (!body || !mesh) {
        return;
      }
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    });
  });

  return (
    <>
      {props.map((prop) => (
        <mesh
          key={prop.id}
          ref={(mesh) => {
            meshes.current[prop.id] = mesh;
          }}
          castShadow
          receiveShadow
          position={prop.position}
        >
          <boxGeometry args={prop.size} />
          <meshStandardMaterial
            color={prop.kind === 'crate' ? '#8a5e3b' : '#f3c160'}
            metalness={prop.kind === 'crate' ? 0.12 : 0.3}
            roughness={0.52}
          />
        </mesh>
      ))}
    </>
  );
}
