import { create } from 'zustand';

import type {
  BootstrapPayload,
  ChatMessage,
  ChairState,
  InputState,
  InteractionPrompt,
  NpcState,
  PlayerState,
  SnapshotDelta,
  VehicleState,
  WorldConfig,
  WorldEvent,
} from '../types';

type PlayerListEntry = {
  id: string;
  name: string;
  health: number;
};

type GameState = {
  clientId: string;
  initialized: boolean;
  connected: boolean;
  localPlayerId: string | null;
  revision: number;
  worldConfig: WorldConfig;
  players: Record<string, PlayerState>;
  vehicles: Record<string, VehicleState>;
  npcs: Record<string, NpcState>;
  chairs: Record<string, ChairState>;
  playerList: PlayerListEntry[];
  chatMessages: ChatMessage[];
  interactionPrompt: InteractionPrompt | null;
  recentEvents: WorldEvent[];
  predictedPlayer: PlayerState | null;
  lastInput: InputState | null;
  activeChunkKeys: string[];
  activeNpcIds: string[];
  chatFocused: boolean;
  controlsLocked: boolean;
  setBootstrap: (payload: BootstrapPayload) => void;
  applyDelta: (payload: SnapshotDelta) => void;
  setConnected: (connected: boolean) => void;
  setPlayerList: (playerList: PlayerListEntry[]) => void;
  pushChatMessage: (message: ChatMessage) => void;
  setInteractionPrompt: (prompt: InteractionPrompt | null) => void;
  setPredictedPlayer: (player: PlayerState | null) => void;
  setLastInput: (input: InputState) => void;
  setWorkerHints: (chunkKeys: string[], npcIds: string[]) => void;
  setChatFocused: (focused: boolean) => void;
  setControlsLocked: (locked: boolean) => void;
};

const createClientId = () => {
  const storageKey = 'webgame-client-id';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing) {
      return existing;
    }
  } catch {
    // Ignore storage access issues and fall back to an in-memory identifier.
  }

  const created =
    typeof window.crypto !== 'undefined' && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    window.localStorage.setItem(storageKey, created);
  } catch {
    // Ignore storage access issues and continue with the generated identifier.
  }

  return created;
};

const defaultWorldConfig: WorldConfig = {
  bounds: 280,
  vehicleMaxSpeed: 24,
};

const toMap = <T extends { id: string }>(items: T[]): Record<string, T> =>
  items.reduce<Record<string, T>>((accumulator, item) => {
    accumulator[item.id] = item;
    return accumulator;
  }, {});

export const useGameStore = create<GameState>((set, get) => ({
  clientId: createClientId(),
  initialized: false,
  connected: false,
  localPlayerId: null,
  revision: 0,
  worldConfig: defaultWorldConfig,
  players: {},
  vehicles: {},
  npcs: {},
  chairs: {},
  playerList: [],
  chatMessages: [],
  interactionPrompt: null,
  recentEvents: [],
  predictedPlayer: null,
  lastInput: null,
  activeChunkKeys: [],
  activeNpcIds: [],
  chatFocused: false,
  controlsLocked: false,
  setBootstrap: (payload) =>
    set({
      initialized: true,
      localPlayerId: payload.playerId,
      players: toMap(payload.world.players),
      vehicles: toMap(payload.world.vehicles),
      npcs: toMap(payload.world.npcs),
      chairs: toMap(payload.world.chairs),
      worldConfig: payload.world.config,
      predictedPlayer: payload.world.players.find((player) => player.id === payload.playerId) ?? null,
    }),
  applyDelta: (payload) => {
    const nextPlayers = { ...get().players };
    payload.players.forEach((player) => {
      nextPlayers[player.id] = player;
    });
    const nextVehicles = { ...get().vehicles };
    payload.vehicles.forEach((vehicle) => {
      nextVehicles[vehicle.id] = vehicle;
    });
    const nextNpcs = { ...get().npcs };
    payload.npcs.forEach((npc) => {
      nextNpcs[npc.id] = npc;
    });
    const localPlayerId = get().localPlayerId;
    set({
      revision: payload.revision,
      players: nextPlayers,
      vehicles: nextVehicles,
      npcs: nextNpcs,
      recentEvents: payload.events,
      predictedPlayer: localPlayerId ? nextPlayers[localPlayerId] ?? get().predictedPlayer : get().predictedPlayer,
    });
  },
  setConnected: (connected) => set({ connected }),
  setPlayerList: (playerList) => set({ playerList }),
  pushChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages.slice(-59), message],
    })),
  setInteractionPrompt: (interactionPrompt) =>
    set((state) => {
      const current = state.interactionPrompt;
      const unchanged =
        current?.label === interactionPrompt?.label &&
        current?.targetId === interactionPrompt?.targetId &&
        current?.kind === interactionPrompt?.kind;

      if (unchanged) {
        return state;
      }

      return { interactionPrompt };
    }),
  setPredictedPlayer: (predictedPlayer) => set({ predictedPlayer }),
  setLastInput: (lastInput) => set({ lastInput }),
  setWorkerHints: (activeChunkKeys, activeNpcIds) => set({ activeChunkKeys, activeNpcIds }),
  setChatFocused: (chatFocused) => set({ chatFocused }),
  setControlsLocked: (controlsLocked) => set({ controlsLocked }),
}));
