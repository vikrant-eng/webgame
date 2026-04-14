import { useGameStore } from '../store/gameStore';

export function PlayerList() {
  const players = useGameStore((state) => state.playerList);

  return (
    <div className="panel player-list">
      <div className="panel-title">Squad Roster</div>
      {players.map((player) => (
        <div key={player.id} className="player-list-row">
          <div className="player-list-meta">
            <span>{player.name}</span>
            <small>{player.health}%</small>
          </div>
          <div className="player-list-health">
            <div className="player-list-health-fill" style={{ width: `${player.health}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
