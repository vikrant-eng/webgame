import { ChatBox } from './ChatBox';
import { MiniMap } from './MiniMap';
import { PlayerList } from './PlayerList';
import { useGameStore } from '../store/gameStore';

export function HUD() {
  const connected = useGameStore((state) => state.connected);
  const prompt = useGameStore((state) => state.interactionPrompt);
  const vehicles = useGameStore((state) => state.vehicles);
  const localPlayer = useGameStore((state) =>
    state.localPlayerId ? state.predictedPlayer ?? state.players[state.localPlayerId] : null,
  );
  const activeVehicle = localPlayer?.vehicleId ? vehicles[localPlayer.vehicleId] : null;
  const heading = localPlayer ? Math.round((((localPlayer.yaw * 180) / Math.PI) % 360 + 360) % 360) : 0;
  const speed = activeVehicle ? Math.round(Math.abs(activeVehicle.speed) * 5.4) : 0;

  return (
    <div className="hud-root">
      <div className="visor-overlay">
        <div className="visor-corners visor-corners-top" />
        <div className="visor-corners visor-corners-bottom" />
        <div className="hud-reticle">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="hud-top">
        <div className="status-chip">{connected ? 'Link Stable' : 'Signal Recovering'}</div>
        <div className="status-chip">Heading {heading.toString().padStart(3, '0')}</div>
      </div>

      <div className="hud-right">
        <PlayerList />
        <MiniMap />
      </div>

      <div className="hud-left">
        <div className="panel stats-panel panel-tilt">
          <div className="panel-title">Combat Telemetry</div>
          <div className="stat-row">
            <span>Health</span>
            <strong>{localPlayer?.health ?? 0}</strong>
          </div>
          <div className="health-bar">
            <div className="health-fill" style={{ width: `${localPlayer?.health ?? 0}%` }} />
          </div>
          <div className="stat-row">
            <span>Ammo</span>
            <strong>{localPlayer?.ammo ?? 0}</strong>
          </div>
          <div className="stat-row">
            <span>State</span>
            <strong>{localPlayer?.state ?? 'booting'}</strong>
          </div>
          <div className="stat-row">
            <span>Speed</span>
            <strong>{speed} km/h</strong>
          </div>
        </div>
        <ChatBox />
      </div>

      {prompt && <div className="interaction-prompt panel-tilt-soft">{prompt.label}</div>}
      <div className="controls-card panel-tilt-soft">
        <div className="panel-title">Field Guide</div>
        <div>WASD move, Shift sprint, Space jump</div>
        <div>E interact, C vehicle camera, Left mouse fire, Enter chat</div>
      </div>
    </div>
  );
}
