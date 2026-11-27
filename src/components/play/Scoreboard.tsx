import { useState } from "react";

import { Player } from "../../types";
import { formatMoney } from "../../game/rules";
import "./Scoreboard.css";

interface ScoreboardProps {
  players: Player[];
  // Value of the clue being played, or null when no clue is open.
  clueValue: number | null;
  // Daily Doubles and Final Jeopardy use each player's wager instead.
  wagering: boolean;
  showResults: boolean;
  onScore: (playerIndex: number, amount: number, correct: boolean) => void;
}

// The parent gives this a new `key` for each clue, which resets the wagers.
export default function Scoreboard(props: ScoreboardProps) {
  const { players, clueValue, wagering, showResults, onScore } = props;
  const [wagers, setWagers] = useState<string[]>(() => players.map(() => ""));

  const topScore = Math.max(...players.map((player) => player.score));

  function setWager(index: number, wager: string) {
    setWagers(players.map((_, i) => (i === index ? wager : (wagers[i] ?? ""))));
  }

  function score(index: number, amount: number, correct: boolean) {
    setWager(index, "");
    onScore(index, amount, correct);
  }

  return (
    <div className="scoreboard">
      {players.map((player, i) => {
        const value = wagering ? parseInt(wagers[i] ?? "") || 0 : clueValue;
        const isWinner =
          showResults && players.length > 1 && player.score === topScore;
        return (
          <div key={i} className={`podium${isWinner ? " winner" : ""}`}>
            {isWinner && <div className="podium-badge">Winner</div>}
            <div
              className={`podium-score${player.score < 0 ? " negative" : ""}`}
            >
              {formatMoney(player.score)}
            </div>
            <div className="podium-name">{player.name}</div>
            {wagering && (
              <input
                className="podium-wager"
                inputMode="numeric"
                placeholder="Wager"
                aria-label={`Wager for ${player.name}`}
                value={wagers[i] ?? ""}
                onChange={(event) =>
                  setWager(i, event.target.value.replace(/\D/g, ""))
                }
              />
            )}
            {clueValue !== null && value !== null && (
              <div className="podium-actions">
                <button
                  className="incorrect"
                  onClick={() => score(i, -value, false)}
                >
                  -${value}
                </button>
                <button
                  className="correct"
                  onClick={() => score(i, value, true)}
                >
                  +${value}
                </button>
              </div>
            )}
            {showResults && (
              <div className="podium-stats">
                <span>Correct: {player.correct}</span>
                <span>Incorrect: {player.incorrect}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
