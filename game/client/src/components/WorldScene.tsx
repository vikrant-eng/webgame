import { Sky } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';

import { CameraRig } from './CameraRig';
import { CombatEffects } from './CombatEffects';
import { InteractionMarker } from './InteractionMarker';
import { NpcEntity } from './NpcEntity';
import { PhysicsSetPieces } from './PhysicsSetPieces';
import { PlayerAvatar } from './PlayerAvatar';
import { VehicleEntity } from './VehicleEntity';
import { WorldChunk } from './WorldChunk';
import { useEngine } from '../engine/EngineProvider';
import { getChunksAround } from '../systems/chunkStreaming';
import { useGameStore } from '../store/gameStore';

export function WorldScene() {
  const { scene } = useThree();
  const { sceneManager, physics } = useEngine();
  const localPlayerId = useGameStore((state) => state.localPlayerId);
  const localPlayer = useGameStore((state) =>
    state.localPlayerId ? state.predictedPlayer ?? state.players[state.localPlayerId] : null,
  );
  const playerMap = useGameStore((state) => state.players);
  const vehicleMap = useGameStore((state) => state.vehicles);
  const npcMap = useGameStore((state) => state.npcs);
  const chairMap = useGameStore((state) => state.chairs);
  const activeNpcIds = useGameStore((state) => state.activeNpcIds);
  const activeChunkKeys = useGameStore((state) => state.activeChunkKeys);
  const setInteractionPrompt = useGameStore((state) => state.setInteractionPrompt);

  const players = useMemo(() => Object.values(playerMap), [playerMap]);
  const vehicles = useMemo(() => Object.values(vehicleMap), [vehicleMap]);
  const npcs = useMemo(() => Object.values(npcMap), [npcMap]);
  const chairs = useMemo(() => Object.values(chairMap), [chairMap]);

  useEffect(() => {
    scene.fog = null;
    sceneManager.attachScene(scene);
  }, [scene, sceneManager]);

  useEffect(() => {
    physics.createGround('world-ground');
  }, [physics]);

  useEffect(() => {
    chairs.forEach((chair) => {
      physics.createBoxBody(`chair-${chair.id}`, [0.9, 1.1, 0.9], [chair.position.x, chair.position.y + 0.55, chair.position.z], {
        mass: 0,
        material: physics.groundMaterial,
      });
    });

    return () => {
      chairs.forEach((chair) => physics.removeBody(`chair-${chair.id}`));
    };
  }, [chairs, physics]);

  const chunks = useMemo(() => {
    if (!localPlayer) {
      return [];
    }
    return getChunksAround(localPlayer.position, 2);
  }, [localPlayer]);

  useEffect(() => {
    if (!localPlayer) {
      setInteractionPrompt(null);
      return;
    }
    const nearestVehicle = vehicles.find((vehicle) => {
      const dx = vehicle.position.x - localPlayer.position.x;
      const dz = vehicle.position.z - localPlayer.position.z;
      return Math.hypot(dx, dz) < 4;
    });
    if (nearestVehicle) {
      setInteractionPrompt({ label: 'Press E to enter vehicle', targetId: nearestVehicle.id, kind: 'vehicle' });
      return;
    }
    const nearestChair = chairs.find((chair) => {
      const dx = chair.position.x - localPlayer.position.x;
      const dz = chair.position.z - localPlayer.position.z;
      return Math.hypot(dx, dz) < 2.6 && chair.occupiedBy == null;
    });
    if (nearestChair) {
      setInteractionPrompt({ label: 'Press E to sit', targetId: nearestChair.id, kind: 'chair' });
      return;
    }
    if (localPlayer.vehicleId) {
      setInteractionPrompt({ label: 'Press E to exit vehicle', targetId: localPlayer.vehicleId, kind: 'vehicle' });
      return;
    }
    if (localPlayer.chairId) {
      setInteractionPrompt({ label: 'Press E to stand', targetId: localPlayer.chairId, kind: 'chair' });
      return;
    }
    setInteractionPrompt(null);
  }, [chairs, localPlayer, setInteractionPrompt, vehicles]);

  useFrame((_, delta) => {
    sceneManager.tick(delta);
    physics.step(delta);
  });

  return (
    <>
      <color attach="background" args={['#9bc1e7']} />
      <fog attach="fog" args={['#9bc1e7', 90, 250]} />
      <ambientLight intensity={0.55} />
      <directionalLight castShadow position={[28, 40, 18]} intensity={1.6} shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <hemisphereLight intensity={0.45} groundColor="#29353c" color="#f5f7fb" />
      <Sky sunPosition={[50, 30, 10]} turbidity={8} />
      <PhysicsSetPieces />
      {chunks
        .filter((chunk) => activeChunkKeys.length === 0 || activeChunkKeys.includes(chunk.key))
        .map((chunk) => (
          <WorldChunk key={chunk.key} chunk={chunk} />
        ))}

      {chairs.map((chair) => (
        <group key={chair.id} position={[chair.position.x, chair.position.y + 0.55, chair.position.z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.1, 0.8]} />
            <meshStandardMaterial color="#7c5236" />
          </mesh>
          <mesh castShadow position={[0, 0.45, -0.3]}>
            <boxGeometry args={[0.8, 0.9, 0.1]} />
            <meshStandardMaterial color="#7c5236" />
          </mesh>
        </group>
      ))}

      {vehicles.map((vehicle) => (
        <VehicleEntity key={vehicle.id} vehicle={vehicle} />
      ))}

      {players.map((player) => (
        <PlayerAvatar key={player.id} player={player.id === localPlayerId && localPlayer ? localPlayer : player} local={player.id === localPlayerId} />
      ))}

      {npcs
        .filter((npc) => activeNpcIds.length === 0 || activeNpcIds.includes(npc.id))
        .map((npc) => (
          <NpcEntity key={npc.id} npc={npc} />
        ))}

      <CombatEffects />
      <InteractionMarker />
      <CameraRig />
    </>
  );
}
