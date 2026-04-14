import { Html, Ring } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import { useGameStore } from '../store/gameStore';

export function InteractionMarker() {
  const group = useRef<THREE.Group>(null);
  const prompt = useGameStore((state) => state.interactionPrompt);
  const vehicles = useGameStore((state) => state.vehicles);
  const chairs = useGameStore((state) => state.chairs);
  const localPlayer = useGameStore((state) =>
    state.localPlayerId ? state.predictedPlayer ?? state.players[state.localPlayerId] : null,
  );

  const targetPosition = useMemo(() => {
    if (!prompt) {
      return null;
    }
    if (prompt.kind === 'vehicle' && prompt.targetId && vehicles[prompt.targetId]) {
      const target = vehicles[prompt.targetId];
      return [target.position.x, target.position.y + 2.1, target.position.z] as [number, number, number];
    }
    if (prompt.kind === 'chair' && prompt.targetId && chairs[prompt.targetId]) {
      const target = chairs[prompt.targetId];
      return [target.position.x, target.position.y + 1.8, target.position.z] as [number, number, number];
    }
    if (localPlayer) {
      return [localPlayer.position.x, localPlayer.position.y + 2.1, localPlayer.position.z] as [number, number, number];
    }
    return null;
  }, [chairs, localPlayer, prompt, vehicles]);

  useFrame((state, delta) => {
    if (!group.current) {
      return;
    }
    group.current.lookAt(state.camera.position);
    group.current.position.y += Math.sin(state.clock.elapsedTime * 2.2) * delta * 0.25;
  });

  if (!prompt || !targetPosition) {
    return null;
  }

  return (
    <group ref={group} position={targetPosition}>
      <Ring args={[0.5, 0.72, 24]} rotation-x={-Math.PI / 2}>
        <meshBasicMaterial color="#99f6e4" transparent opacity={0.85} />
      </Ring>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.6, 8]} />
        <meshBasicMaterial color="#8be9fd" transparent opacity={0.35} />
      </mesh>
      <Html center distanceFactor={12}>
        <div className="world-prompt-card">{prompt.label}</div>
      </Html>
    </group>
  );
}
