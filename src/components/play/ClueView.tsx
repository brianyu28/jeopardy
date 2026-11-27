import { useState } from "react";

import { Clue } from "../../types";
import { isAdvanceKey, useKeyDown } from "../../util/useKeyDown";
import ClueText from "./ClueText";

interface ClueViewProps {
  category: string;
  clue: Clue;
  onClose: () => void;
}

// Space/Enter or a click reveals the solution (after the Daily Double screen,
// if any). Clicking the solution or pressing Escape returns to the board.
export default function ClueView({ category, clue, onClose }: ClueViewProps) {
  const [showDailyDouble, setShowDailyDouble] = useState(
    clue.dailyDouble === true,
  );
  const [showSolution, setShowSolution] = useState(false);

  function advance() {
    if (showDailyDouble) setShowDailyDouble(false);
    else setShowSolution(!showSolution);
  }

  useKeyDown((event) => {
    if (isAdvanceKey(event)) {
      event.preventDefault();
      advance();
    } else if (event.key === "Escape") {
      onClose();
    }
  });

  return (
    <div
      className="clue"
      onClick={!showDailyDouble && showSolution ? onClose : advance}
    >
      <div className="clue-label">
        {category} - ${clue.value}
      </div>
      <div className={`clue-card${showDailyDouble ? " daily-double" : ""}`}>
        {showDailyDouble ? (
          "Daily Double"
        ) : (
          <ClueText
            text={showSolution ? clue.solution : clue.clue}
            html={clue.html}
          />
        )}
      </div>
    </div>
  );
}
