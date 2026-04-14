import { snapshotBuffer } from './snapshotBuffer';
import { useGameStore } from '../store/gameStore';
import type { BootstrapPayload, InputState, SnapshotDelta } from '../types';

const wsUrl = import.meta.env.VITE_WS_URL ?? 'ws://127.0.0.1:8000/ws';
const playerName = import.meta.env.VITE_PLAYER_NAME ?? 'Architect';

class SocketClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: number | null = null;

  connect() {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const { clientId } = useGameStore.getState();
    const url = new URL(wsUrl);
    url.searchParams.set('clientId', clientId);
    url.searchParams.set('playerName', playerName);
    this.socket = new WebSocket(url.toString());
    this.socket.addEventListener('open', this.handleOpen);
    this.socket.addEventListener('close', this.handleClose);
    this.socket.addEventListener('message', this.handleMessage);
    this.socket.addEventListener('error', this.handleError);
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
  }

  send(type: string, payload: Record<string, unknown>) {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      return;
    }
    this.socket.send(JSON.stringify({ type, payload }));
  }

  sendInput(input: InputState) {
    this.send('input', {
      sequence: input.sequence,
      move_x: input.moveX,
      move_z: input.moveZ,
      jump: input.jump,
      sprint: input.sprint,
      fire: input.fire,
      interact: input.interact,
      yaw: input.yaw,
      pitch: input.pitch,
      aim: input.aim,
      camera_mode: input.cameraMode,
      vehicle_toggle: input.vehicleToggle,
    });
  }

  sendChat(message: string, recipientId?: string | null) {
    this.send('chat', { message, recipient_id: recipientId ?? null });
  }

  sendInteraction(kind: 'generic' | 'vehicle' | 'chair', targetId?: string | null) {
    this.send('interaction', { kind, target_id: targetId ?? null });
  }

  sendHeartbeat() {
    this.send('heartbeat', { at: performance.now() });
  }

  private handleOpen = () => {
    useGameStore.getState().setConnected(true);
    this.sendHeartbeat();
  };

  private handleClose = () => {
    useGameStore.getState().setConnected(false);
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = window.setTimeout(() => this.connect(), 1500);
  };

  private handleError = () => {
    this.socket?.close();
  };

  private handleMessage = (event: MessageEvent<string>) => {
    const message = JSON.parse(event.data) as { type: string; payload: any };
    const store = useGameStore.getState();

    if (message.type === 'bootstrap') {
      const payload = message.payload as BootstrapPayload;
      payload.world.players.forEach((player) => snapshotBuffer.push('players', player.id, player));
      payload.world.vehicles.forEach((vehicle) => snapshotBuffer.push('vehicles', vehicle.id, vehicle));
      payload.world.npcs.forEach((npc) => snapshotBuffer.push('npcs', npc.id, npc));
      store.setBootstrap(payload);
      return;
    }

    if (message.type === 'state') {
      const payload = message.payload as SnapshotDelta;
      payload.players.forEach((player) => snapshotBuffer.push('players', player.id, player));
      payload.vehicles.forEach((vehicle) => snapshotBuffer.push('vehicles', vehicle.id, vehicle));
      payload.npcs.forEach((npc) => snapshotBuffer.push('npcs', npc.id, npc));
      store.applyDelta(payload);
      return;
    }

    if (message.type === 'chat') {
      store.pushChatMessage(message.payload);
      return;
    }

    if (message.type === 'player_list') {
      store.setPlayerList(message.payload.players);
      return;
    }

    if (message.type === 'heartbeat') {
      this.sendHeartbeat();
    }
  };
}

export const socketClient = new SocketClient();
