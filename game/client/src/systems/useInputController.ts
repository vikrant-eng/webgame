import { useEffect, useRef } from 'react';

import { socketClient } from '../network/socketClient';
import { useGameStore } from '../store/gameStore';
import type { InputState } from '../types';

const emptyInput = (): InputState => ({
  sequence: 0,
  moveX: 0,
  moveZ: 0,
  jump: false,
  sprint: false,
  fire: false,
  interact: false,
  yaw: 0,
  pitch: -0.2,
  aim: false,
  cameraMode: 'follow',
  vehicleToggle: false,
});

export function useInputController() {
  const pressed = useRef<Record<string, boolean>>({});
  const sequence = useRef(0);
  const yaw = useRef(0);
  const pitch = useRef(-0.25);
  const firePressed = useRef(false);
  const interactRequested = useRef(false);
  const vehicleCameraRequested = useRef(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      if (event.code === 'KeyE') {
        interactRequested.current = true;
      }
      if (event.code === 'KeyC') {
        vehicleCameraRequested.current = true;
      }
      pressed.current[event.code] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      pressed.current[event.code] = false;
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (event.button === 0) {
        firePressed.current = true;
      }
      if (event.button === 2) {
        pressed.current.MouseRight = true;
      }
      if (document.pointerLockElement == null) {
        document.body.requestPointerLock();
      }
    };

    const handleMouseUp = (event: MouseEvent) => {
      if (event.button === 0) {
        firePressed.current = false;
      }
      if (event.button === 2) {
        pressed.current.MouseRight = false;
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement == null) {
        return;
      }
      yaw.current -= event.movementX * 0.0024;
      pitch.current = Math.max(-1.1, Math.min(0.55, pitch.current - event.movementY * 0.0018));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('contextmenu', (event) => event.preventDefault());

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const store = useGameStore.getState();
      if (!store.connected || !store.localPlayerId || store.chatFocused || store.controlsLocked) {
        return;
      }

      const currentPlayer = store.predictedPlayer ?? store.players[store.localPlayerId];
      const input = emptyInput();
      input.sequence = ++sequence.current;
      input.moveZ = (pressed.current.KeyS ? 1 : 0) - (pressed.current.KeyW ? 1 : 0);
      input.moveX = (pressed.current.KeyD ? 1 : 0) - (pressed.current.KeyA ? 1 : 0);
      input.jump = Boolean(pressed.current.Space);
      input.sprint = Boolean(pressed.current.ShiftLeft || pressed.current.ShiftRight);
      input.fire = firePressed.current;
      input.interact = interactRequested.current;
      input.yaw = yaw.current;
      input.pitch = pitch.current;
      input.aim = Boolean(pressed.current.MouseRight);
      input.cameraMode = currentPlayer?.cameraMode ?? 'follow';
      input.vehicleToggle = vehicleCameraRequested.current;

      if (vehicleCameraRequested.current && currentPlayer) {
        input.cameraMode = currentPlayer.cameraMode === 'follow' ? 'vehicle' : 'follow';
      }

      store.setLastInput(input);
      socketClient.sendInput(input);
      interactRequested.current = false;
      vehicleCameraRequested.current = false;
    }, 50);

    return () => window.clearInterval(interval);
  }, []);
}
