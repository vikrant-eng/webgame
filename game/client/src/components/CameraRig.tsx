import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';

import { useEngine } from '../engine/EngineProvider';
import { useGameStore } from '../store/gameStore';

export function CameraRig() {
  const { camera } = useThree();
  const { sceneManager } = useEngine();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);

  useFrame((_, delta) => {
    const store = useGameStore.getState();
    const localPlayer = store.localPlayerId
      ? store.predictedPlayer ?? store.players[store.localPlayerId]
      : null;
    if (!localPlayer) {
      return;
    }

    const input = store.lastInput;
    const yaw = input?.yaw ?? localPlayer.yaw;
    const pitch = input?.pitch ?? -0.25;
    const distance = localPlayer.cameraMode === 'vehicle' ? 9 : 6.5;
    const bob = localPlayer.vehicleId ? 0.04 : Math.min(localPlayer.velocity.x ** 2 + localPlayer.velocity.z ** 2, 14) * 0.012;
    const target = new THREE.Vector3(localPlayer.position.x, localPlayer.position.y + 1.7, localPlayer.position.z);
    const desiredOffset = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(pitch) * distance,
      Math.sin(-pitch) * distance + 1.5 + Math.sin(performance.now() * 0.008) * bob,
      Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    const desiredPosition = target.clone().add(desiredOffset);

    if (sceneManager.colliders.size > 0) {
      raycaster.set(target, desiredOffset.clone().normalize());
      const hits = raycaster.intersectObjects([...sceneManager.colliders], true);
      const blockingHit = hits.find((hit) => hit.distance < desiredOffset.length());
      if (blockingHit) {
        desiredPosition.copy(target).add(desiredOffset.clone().normalize().multiplyScalar(Math.max(1.4, blockingHit.distance - 0.5)));
      }
    }

    camera.position.lerp(desiredPosition, Math.min(1, delta * 6));
    camera.lookAt(target);
  });

  return null;
}
