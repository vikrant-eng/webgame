import { useEffect, useRef } from 'react';

import { useGameStore } from '../store/gameStore';

export function MiniMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localPlayer = useGameStore((state) =>
    state.localPlayerId ? state.predictedPlayer ?? state.players[state.localPlayerId] : null,
  );
  const vehicles = useGameStore((state) => Object.values(state.vehicles));
  const npcs = useGameStore((state) => Object.values(state.npcs));
  const players = useGameStore((state) => Object.values(state.players));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !localPlayer) {
      return;
    }
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#0b1117';
    context.fillRect(0, 0, canvas.width, canvas.height);

    const scale = 2.8;
    const toCanvas = (x: number, z: number) => ({
      x: canvas.width * 0.5 + (x - localPlayer.position.x) * scale,
      y: canvas.height * 0.5 + (z - localPlayer.position.z) * scale,
    });

    context.strokeStyle = '#314657';
    context.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    context.strokeStyle = 'rgba(120, 183, 204, 0.18)';
    for (let offset = 18; offset < canvas.width; offset += 18) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset, canvas.height);
      context.stroke();

      context.beginPath();
      context.moveTo(0, offset);
      context.lineTo(canvas.width, offset);
      context.stroke();
    }

    vehicles.forEach((vehicle) => {
      const point = toCanvas(vehicle.position.x, vehicle.position.z);
      context.fillStyle = '#ff7043';
      context.fillRect(point.x - 2, point.y - 2, 4, 4);
    });

    npcs.forEach((npc) => {
      const point = toCanvas(npc.position.x, npc.position.z);
      context.fillStyle = '#ffd54f';
      context.fillRect(point.x - 1.5, point.y - 1.5, 3, 3);
    });

    players.forEach((player) => {
      const point = toCanvas(player.position.x, player.position.z);
      context.fillStyle = player.id === localPlayer.id ? '#5eead4' : '#93c5fd';
      context.beginPath();
      context.arc(point.x, point.y, player.id === localPlayer.id ? 4 : 3, 0, Math.PI * 2);
      context.fill();
    });

    context.strokeStyle = '#9bd8ed';
    context.beginPath();
    context.moveTo(canvas.width * 0.5, canvas.height * 0.5 - 12);
    context.lineTo(canvas.width * 0.5 + 6, canvas.height * 0.5 + 8);
    context.lineTo(canvas.width * 0.5, canvas.height * 0.5 + 4);
    context.lineTo(canvas.width * 0.5 - 6, canvas.height * 0.5 + 8);
    context.closePath();
    context.stroke();
  }, [localPlayer, npcs, players, vehicles]);

  return (
    <div className="panel minimap-panel">
      <div className="panel-title">Mini-map</div>
      <canvas ref={canvasRef} width={180} height={180} />
    </div>
  );
}
