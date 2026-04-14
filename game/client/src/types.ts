export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type PlayerState = {
  id: string;
  name: string;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  health: number;
  ammo: number;
  state: 'idle' | 'walking' | 'running' | 'aiming' | 'shooting' | 'driving' | 'sitting';
  vehicleId: string | null;
  chairId: string | null;
  weaponId: string;
  cameraMode: 'follow' | 'vehicle';
};

export type VehicleState = {
  id: string;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  driverId: string | null;
  speed: number;
  health: number;
};

export type NpcState = {
  id: string;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  health: number;
  state: 'idle' | 'patrol' | 'wander' | 'chase' | 'flee';
  targetPlayerId: string | null;
};

export type ChairState = {
  id: string;
  position: Vec3;
  occupiedBy: string | null;
};

export type WorldConfig = {
  bounds: number;
  vehicleMaxSpeed: number;
};

export type ChatMessage = {
  id: number | string;
  senderId: string;
  senderName: string;
  recipientId?: string | null;
  channel: 'global' | 'private';
  message: string;
};

export type WorldEvent = {
  type: string;
  payload: Record<string, unknown>;
};

export type InteractionPrompt = {
  label: string;
  targetId: string | null;
  kind: 'vehicle' | 'chair' | 'generic';
};

export type InputState = {
  sequence: number;
  moveX: number;
  moveZ: number;
  jump: boolean;
  sprint: boolean;
  fire: boolean;
  interact: boolean;
  yaw: number;
  pitch: number;
  aim: boolean;
  cameraMode: 'follow' | 'vehicle';
  vehicleToggle: boolean;
};

export type SnapshotDelta = {
  revision: number;
  players: PlayerState[];
  vehicles: VehicleState[];
  npcs: NpcState[];
  events: WorldEvent[];
  serverTime: number;
};

export type BootstrapPayload = {
  playerId: string;
  world: {
    players: PlayerState[];
    vehicles: VehicleState[];
    npcs: NpcState[];
    chairs: ChairState[];
    config: WorldConfig;
  };
};

export type BufferedKind = 'players' | 'vehicles' | 'npcs';
