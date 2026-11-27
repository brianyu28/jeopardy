import { FormEvent, useState } from "react";

import { Player } from "../../types";
import "./PlayerSetup.css";

interface PlayerSetupProps {
  title: string;
  players: Player[];
  onAdd: (name: string) => void;
  onRemove: (index: number) => void;
  onStart: () => void;
}

export default function PlayerSetup({
  title,
  players,
  onAdd,
  onRemove,
  onStart,
}: PlayerSetupProps) {
  const [name, setName] = useState("");

  function addPlayer(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) {
      onAdd(name.trim());
      setName("");
    }
  }

  return (
    <div className="player-setup">
      <p className="player-setup-game">{title}</p>
      <h1>Players</h1>
      {players.length > 0 ? (
        <ul className="player-list">
          {players.map((player, i) => (
            <li key={i}>
              <span>{player.name}</span>
              <button
                aria-label={`Remove ${player.name}`}
                onClick={() => onRemove(i)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Add a name for each player or team.</p>
      )}
      <form className="player-form" onSubmit={addPlayer}>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus
          type="text"
          placeholder="Player name"
          aria-label="Player name"
        />
        <button type="submit" disabled={!name.trim()}>
          Add Player
        </button>
      </form>
      <button className="primary large" onClick={onStart}>
        Play Game
      </button>
    </div>
  );
}
