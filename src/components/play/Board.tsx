import { GameRound } from "../../types";
import { rowCount } from "../../game/rules";

interface BoardProps {
  round: GameRound;
  onChoose: (categoryIndex: number, clueIndex: number) => void;
}

export default function Board({ round, onChoose }: BoardProps) {
  return (
    <table className="board">
      <thead>
        <tr>
          {round.map((category, i) => (
            <th key={i} className="board-category">
              {category.category}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rowCount(round) }, (_, j) => (
          <tr key={j}>
            {round.map((category, i) => {
              const clue = category.clues[j];
              return (
                <td key={i} className="board-clue">
                  {clue && !clue.chosen && (
                    <button onClick={() => onChoose(i, j)}>
                      ${clue.value}
                    </button>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
