import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ReactNode } from 'react';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

type SoldierMotion =
  | 'idle'
  | 'walking'
  | 'running'
  | 'aiming'
  | 'shooting'
  | 'driving'
  | 'sitting'
  | 'patrol'
  | 'wander'
  | 'chase'
  | 'flee';

function SoldierRig({ motion }: { motion: SoldierMotion }) {
  const gltf = useGLTF('/models/Soldier.glb');
  const scene = useMemo(() => clone(gltf.scene) as THREE.Group, [gltf.scene]);
  const { actions, mixer } = useAnimations(gltf.animations, scene);

  useMemo(() => {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) {
        return;
      }
      object.castShadow = true;
      object.receiveShadow = true;
      const material = object.material;
      if (Array.isArray(material)) {
        material.forEach((entry) => {
          entry.roughness = 0.7;
          entry.metalness = 0.2;
        });
      } else if ('roughness' in material && 'metalness' in material) {
        material.roughness = 0.7;
        material.metalness = 0.2;
      }
    });
  }, [scene]);

  useEffect(() => {
    const nextActionName =
      motion === 'running' || motion === 'chase' || motion === 'flee'
        ? 'Run'
        : motion === 'walking' || motion === 'aiming' || motion === 'shooting' || motion === 'patrol' || motion === 'wander' || motion === 'driving'
          ? 'Walk'
          : 'Idle';

    const nextAction = actions[nextActionName];
    if (!nextAction) {
      return;
    }

    Object.entries(actions).forEach(([name, action]) => {
      if (!action) {
        return;
      }
      if (name === nextActionName) {
        action.reset().fadeIn(0.2).play();
      } else {
        action.fadeOut(0.2);
      }
    });

    return () => {
      nextAction.fadeOut(0.15);
    };
  }, [actions, motion]);

  useFrame((_, delta) => {
    mixer.update(delta);
  });

  const poseRotationX = motion === 'driving' || motion === 'sitting' ? -0.65 : 0;
  const posePositionY = motion === 'driving' || motion === 'sitting' ? -0.52 : -1.02;

  return (
    <group position={[0, posePositionY, 0]} rotation={[poseRotationX, Math.PI, 0]} scale={1}>
      <primitive object={scene} />
    </group>
  );
}

export function SoldierCharacter({
  motion,
  fallback,
}: {
  motion: SoldierMotion;
  fallback?: ReactNode;
}) {
  return (
    <Suspense fallback={fallback ?? null}>
      <SoldierRig motion={motion} />
    </Suspense>
  );
}

useGLTF.preload('/models/Soldier.glb');
