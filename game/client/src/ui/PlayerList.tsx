import { useGameStore } from '../store/gameStore';

export function PlayerList() {
  const players = useGameStore((state) => state.playerList);

  return (
    <div className="panel player-list">
      <div className="panel-title">Players</div>
      {players.map((player) => (
        <div key={player.id} className="player-list-row">
          <span>{player.name}</span>
          <span>{player.health}</span>
        </div>
      ))}
    </div>
  );
}
