import { useState } from "react";

import { FinalRound } from "../../types";
import { isAdvanceKey, useKeyDown } from "../../util/useKeyDown";
import ClueText from "./ClueText";

interface FinalJeopardyProps {
  final: FinalRound;
  onFinish: () => void;
}

export default function FinalJeopardy({ final, onFinish }: FinalJeopardyProps) {
  const [showCategory, setShowCategory] = useState(true);
  const [showSolution, setShowSolution] = useState(false);

  function advance() {
    if (showCategory) setShowCategory(false);
    else setShowSolution(!showSolution);
  }

  useKeyDown((event) => {
    if (isAdvanceKey(event)) {
      event.preventDefault();
      advance();
    } else if (event.key === "Escape" && !showCategory && showSolution) {
      onFinish();
    }
  });

  if (showCategory) {
    return (
      <div className="clue" onClick={advance}>
        <div className="clue-card final-category">{final.category}</div>
      </div>
    );
  }
  return (
    <div className="clue" onClick={showSolution ? onFinish : advance}>
      <div className="clue-card">
        <ClueText
          text={showSolution ? final.solution : final.clue}
          html={final.html}
        />
      </div>
    </div>
  );
}
