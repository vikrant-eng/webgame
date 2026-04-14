import { useEffect } from 'react';

import { useGameStore } from '../store/gameStore';
import { getChunksAround } from './chunkStreaming';
import type { InputState, PlayerState } from '../types';

type PhysicsWorkerMessage = {
  type: 'predict';
  payload: {
    player: PlayerState;
    input: InputState;
    dt: number;
    worldBounds: number;
  };
};

type AiWorkerMessage = {
  type: 'analyze';
  payload: {
    playerPosition: { x: number; y: number; z: number };
    npcs: { id: string; position: { x: number; y: number; z: number } }[];
    chunkKeys: string[];
  };
};

export function useWorldWorkers() {
  useEffect(() => {
    if (typeof Worker === 'undefined') {
      return undefined;
    }

    let physicsWorker: Worker;
    let aiWorker: Worker;

    try {
      physicsWorker = new Worker(new URL('../workers/physicsWorker.ts', import.meta.url), { type: 'module' });
      aiWorker = new Worker(new URL('../workers/aiWorker.ts', import.meta.url), { type: 'module' });
    } catch (error) {
      console.warn('Worker initialization failed. Continuing without worker offload.', error);
      return undefined;
    }

    physicsWorker.onmessage = (event: MessageEvent<{ player: PlayerState }>) => {
      useGameStore.getState().setPredictedPlayer(event.data.player);
    };

    aiWorker.onmessage = (event: MessageEvent<{ chunkKeys: string[]; npcIds: string[] }>) => {
      useGameStore.getState().setWorkerHints(event.data.chunkKeys, event.data.npcIds);
    };

    const physicsInterval = window.setInterval(() => {
      const store = useGameStore.getState();
      const localPlayerId = store.localPlayerId;
      const currentPlayer = (store.predictedPlayer ?? (localPlayerId ? store.players[localPlayerId] : null)) as PlayerState | null;
      if (!currentPlayer || !store.lastInput) {
        return;
      }
      const message: PhysicsWorkerMessage = {
        type: 'predict',
        payload: {
          player: currentPlayer,
          input: store.lastInput,
          dt: 1 / 30,
          worldBounds: store.worldConfig.bounds,
        },
      };
      physicsWorker.postMessage(message);
    }, 33);

    const aiInterval = window.setInterval(() => {
      const store = useGameStore.getState();
      const localPlayerId = store.localPlayerId;
      const focusPlayer = (store.predictedPlayer ?? (localPlayerId ? store.players[localPlayerId] : null)) as PlayerState | null;
      if (!focusPlayer) {
        return;
      }
      const message: AiWorkerMessage = {
        type: 'analyze',
        payload: {
          playerPosition: focusPlayer.position,
          npcs: Object.values(store.npcs).map((npc) => ({ id: npc.id, position: npc.position })),
          chunkKeys: getChunksAround(focusPlayer.position, 2).map((chunk) => chunk.key),
        },
      };
      aiWorker.postMessage(message);
    }, 250);

    return () => {
      window.clearInterval(physicsInterval);
      window.clearInterval(aiInterval);
      physicsWorker.terminate();
      aiWorker.terminate();
    };
  }, []);
}
