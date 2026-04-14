import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';

import { WorldScene } from '../components/WorldScene';
import { useGameStore } from '../store/gameStore';
import type { ChatMessage, InteractionPrompt, NpcState, PlayerState, VehicleState } from '../types';
import { HUD } from '../ui/HUD';

type LabScenario = 'combat' | 'vehicle' | 'social';

function createPlayers(localState: PlayerState['state'], localPosition: PlayerState['position']): Record<string, PlayerState> {
  return {
    'lab-local': {
      id: 'lab-local',
      name: 'Architect',
      position: localPosition,
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 0.45,
      health: 84,
      ammo: 27,
      state: localState,
      vehicleId: null,
      chairId: null,
      weaponId: 'pistol',
      cameraMode: 'follow',
    },
    'lab-alpha': {
      id: 'lab-alpha',
      name: 'Vega',
      position: { x: -4, y: 1, z: 6 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 1.4,
      health: 91,
      ammo: 45,
      state: 'walking',
      vehicleId: null,
      chairId: null,
      weaponId: 'pistol',
      cameraMode: 'follow',
    },
    'lab-bravo': {
      id: 'lab-bravo',
      name: 'Stone',
      position: { x: 8, y: 1, z: -3 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: -0.7,
      health: 67,
      ammo: 18,
      state: 'aiming',
      vehicleId: null,
      chairId: null,
      weaponId: 'pistol',
      cameraMode: 'follow',
    },
  };
}

function createVehicles(): Record<string, VehicleState> {
  return {
    'vehicle-1': {
      id: 'vehicle-1',
      position: { x: 10, y: 0.5, z: -6 },
      velocity: { x: 0.8, y: 0, z: 1.3 },
      yaw: 0.35,
      driverId: null,
      speed: 11,
      health: 92,
    },
    'vehicle-2': {
      id: 'vehicle-2',
      position: { x: -15, y: 0.5, z: 12 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: -0.9,
      driverId: 'lab-bravo',
      speed: 0,
      health: 88,
    },
  };
}

function createNpcs(): Record<string, NpcState> {
  return {
    'npc-1': {
      id: 'npc-1',
      position: { x: 16, y: 0, z: -12 },
      velocity: { x: 0.2, y: 0, z: 0.6 },
      yaw: 0.2,
      health: 75,
      state: 'chase',
      targetPlayerId: 'lab-local',
    },
    'npc-2': {
      id: 'npc-2',
      position: { x: -18, y: 0, z: -10 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: -0.6,
      health: 100,
      state: 'patrol',
      targetPlayerId: null,
    },
    'npc-3': {
      id: 'npc-3',
      position: { x: 12, y: 0, z: 18 },
      velocity: { x: -0.3, y: 0, z: -0.1 },
      yaw: 1.1,
      health: 42,
      state: 'flee',
      targetPlayerId: 'lab-local',
    },
  };
}

function createChatMessages(): ChatMessage[] {
  return [
    { id: 1, senderId: 'lab-alpha', senderName: 'Vega', channel: 'global', message: 'Perimeter looks clear.' },
    { id: 2, senderId: 'lab-bravo', senderName: 'Stone', channel: 'global', message: 'Vehicle is fueled and ready.' },
    { id: 3, senderId: 'lab-local', senderName: 'Architect', channel: 'private', recipientId: 'lab-alpha', message: 'Hold position near the ridge.' },
  ];
}

function buildScenario(scenario: LabScenario) {
  const players = createPlayers(
    scenario === 'vehicle' ? 'driving' : scenario === 'social' ? 'idle' : 'shooting',
    scenario === 'vehicle' ? { x: -15, y: 1, z: 12 } : scenario === 'social' ? { x: 6, y: 1, z: 8 } : { x: 0, y: 1, z: 0 },
  );
  const vehicles = createVehicles();
  const npcs = createNpcs();
  const chairs = {
    'chair-1': { id: 'chair-1', position: { x: 6, y: 0, z: 8 }, occupiedBy: scenario === 'social' ? 'lab-local' : null },
    'chair-2': { id: 'chair-2', position: { x: -8, y: 0, z: 14 }, occupiedBy: null },
  };
  const recentEvents =
    scenario === 'combat'
      ? [
          { type: 'damage', payload: { attackerId: 'lab-local', targetId: 'npc-1', targetKind: 'npc', damage: 20, health: 75 } },
          { type: 'miss', payload: { attackerId: 'lab-bravo' } },
        ]
      : [];
  const interactionPrompt: InteractionPrompt | null =
    scenario === 'vehicle'
      ? { label: 'Press E to exit vehicle', targetId: 'vehicle-2', kind: 'vehicle' }
      : scenario === 'social'
        ? { label: 'Press E to stand', targetId: 'chair-1', kind: 'chair' }
        : { label: 'Press E to enter vehicle', targetId: 'vehicle-1', kind: 'vehicle' };

  if (scenario === 'vehicle') {
    players['lab-local'] = { ...players['lab-local'], vehicleId: 'vehicle-2', yaw: vehicles['vehicle-2'].yaw };
  }

  if (scenario === 'social') {
    players['lab-local'] = { ...players['lab-local'], chairId: 'chair-1', state: 'sitting' };
  }

  return {
    initialized: true,
    connected: true,
    localPlayerId: 'lab-local',
    revision: 120,
    worldConfig: { bounds: 280, vehicleMaxSpeed: 24 },
    players,
    vehicles,
    npcs,
    chairs,
    playerList: Object.values(players).map((player) => ({ id: player.id, name: player.name, health: player.health })),
    chatMessages: createChatMessages(),
    interactionPrompt,
    recentEvents,
    predictedPlayer: players['lab-local'],
    lastInput: null,
    activeChunkKeys: [],
    activeNpcIds: [],
    chatFocused: false,
    controlsLocked: false,
  };
}

export function ComponentLabPage() {
  const [scenario, setScenario] = useState<LabScenario>('combat');
  const scenarioState = useMemo(() => buildScenario(scenario), [scenario]);

  useEffect(() => {
    useGameStore.setState(scenarioState);
  }, [scenarioState]);

  return (
    <div className="lab-page">
      <div className="lab-sidebar">
        <div className="lab-card">
          <div className="panel-title">Component Lab</div>
          <h1>Developer Preview Page</h1>
          <p>
            Use this page to inspect the live result of your UI and 3D component code without joining the networked game.
          </p>
          <p className="lab-path">Open <code>/dev/components</code> in the browser.</p>
        </div>

        <div className="lab-card">
          <div className="panel-title">Scenarios</div>
          <div className="lab-actions">
            <button type="button" className={scenario === 'combat' ? 'lab-button active' : 'lab-button'} onClick={() => setScenario('combat')}>
              Combat
            </button>
            <button type="button" className={scenario === 'vehicle' ? 'lab-button active' : 'lab-button'} onClick={() => setScenario('vehicle')}>
              Vehicle
            </button>
            <button type="button" className={scenario === 'social' ? 'lab-button active' : 'lab-button'} onClick={() => setScenario('social')}>
              Social
            </button>
          </div>
        </div>

        <div className="lab-card">
          <div className="panel-title">What You See</div>
          <div className="lab-list">
            <div>HUD, minimap, chat, roster, prompts</div>
            <div>Players, NPCs, vehicles, world chunks</div>
            <div>Gun tracer effects and pose changes</div>
            <div>Scenario states for quick visual QA</div>
          </div>
        </div>
      </div>

      <div className="lab-stage">
        <div className="lab-stage-shell">
          <Canvas
            shadows
            camera={{ fov: 60, position: [0, 7, 12] }}
            fallback={
              <div className="startup-fallback">
                <div className="startup-card">
                  <h1>WebGL unavailable</h1>
                  <p>This browser could not initialize the 3D renderer.</p>
                </div>
              </div>
            }
          >
            <WorldScene />
          </Canvas>
          <HUD />
        </div>
      </div>
    </div>
  );
}
