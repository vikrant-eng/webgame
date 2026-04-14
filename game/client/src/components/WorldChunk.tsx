import { Detailed } from '@react-three/drei';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

import { useEngine } from '../engine/EngineProvider';
import type { ChunkDescriptor } from '../systems/chunkStreaming';

export function WorldChunk({ chunk }: { chunk: ChunkDescriptor }) {
  const treeRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const buildingGroup = useRef<THREE.Group>(null);
  const { sceneManager, physics } = useEngine();

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    chunk.trees.forEach((tree, index) => {
      matrix.compose(
        new THREE.Vector3(tree.x, 2.2, tree.z),
        new THREE.Quaternion(),
        new THREE.Vector3(1.6, 4 + (index % 3), 1.6),
      );
      treeRef.current?.setMatrixAt(index, matrix);
    });
    if (treeRef.current) {
      treeRef.current.instanceMatrix.needsUpdate = true;
    }

    chunk.rocks.forEach((rock, index) => {
      matrix.compose(
        new THREE.Vector3(rock.x, 0.6, rock.z),
        new THREE.Quaternion(),
        new THREE.Vector3(1.1, 0.9 + (index % 2) * 0.3, 1.1),
      );
      rockRef.current?.setMatrixAt(index, matrix);
    });
    if (rockRef.current) {
      rockRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [chunk]);

  useLayoutEffect(() => {
    if (!buildingGroup.current) {
      return undefined;
    }
    return sceneManager.registerCollider(buildingGroup.current);
  }, [sceneManager]);

  useLayoutEffect(() => {
    chunk.buildings.forEach((building) => {
      physics.createBoxBody(
        `building-${building.id}`,
        [building.scale.x, building.scale.y, building.scale.z],
        [building.position.x, building.position.y, building.position.z],
        {
          mass: 0,
          material: physics.groundMaterial,
        },
      );
    });

    return () => {
      chunk.buildings.forEach((building) => physics.removeBody(`building-${building.id}`));
    };
  }, [chunk, physics]);

  return (
    <group>
      <mesh position={[chunk.center.x, -0.02, chunk.center.z]} receiveShadow rotation-x={-Math.PI / 2}>
        <planeGeometry args={[48, 48, 1, 1]} />
        <meshStandardMaterial color="#4f7b46" roughness={0.94} metalness={0.02} />
      </mesh>

      {chunk.roads.map((road, index) => (
        <mesh key={`${chunk.key}-road-${index}`} position={[road.position.x, road.position.y, road.position.z]} receiveShadow>
          <boxGeometry args={[road.scale.x, road.scale.y, road.scale.z]} />
          <meshStandardMaterial color="#31363c" roughness={0.88} metalness={0.08} />
        </mesh>
      ))}

      <instancedMesh ref={treeRef} args={[undefined, undefined, chunk.trees.length]} castShadow receiveShadow frustumCulled>
        <coneGeometry args={[1.25, 2.4, 6]} />
        <meshStandardMaterial color="#2e5e36" />
      </instancedMesh>

      <instancedMesh ref={rockRef} args={[undefined, undefined, chunk.rocks.length]} castShadow receiveShadow frustumCulled>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#70757a" roughness={0.9} />
      </instancedMesh>

      <group ref={buildingGroup}>
        {chunk.buildings.map((building) => (
          <group key={building.id} position={[building.position.x, 0, building.position.z]}>
            <Detailed distances={[28, 54, 100]}>
              <mesh castShadow receiveShadow position={[0, building.scale.y * 0.5, 0]}>
                <boxGeometry args={[building.scale.x, building.scale.y, building.scale.z]} />
                <meshStandardMaterial color="#8d837a" metalness={0.08} roughness={0.7} />
              </mesh>
              <mesh castShadow receiveShadow position={[0, building.scale.y * 0.5, 0]}>
                <boxGeometry args={[building.scale.x * 0.9, building.scale.y, building.scale.z * 0.9]} />
                <meshStandardMaterial color="#776f67" metalness={0.1} roughness={0.62} />
              </mesh>
              <mesh castShadow receiveShadow position={[0, building.scale.y * 0.5, 0]}>
                <boxGeometry args={[building.scale.x * 0.76, building.scale.y * 0.86, building.scale.z * 0.76]} />
                <meshStandardMaterial color="#69615b" metalness={0.12} roughness={0.56} />
              </mesh>
            </Detailed>
          </group>
        ))}
      </group>
    </group>
  );
}
