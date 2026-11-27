import { useState } from "react";

import { GameRound } from "../../types";
import { isAdvanceKey, useKeyDown } from "../../util/useKeyDown";

interface CategoryIntroProps {
  round: GameRound;
  index: number;
  onAdvance: () => void;
}

// Shows one category at a time. Each new category slides in from the right as
// the previous one slides out to the left.
export default function CategoryIntro({
  round,
  index,
  onAdvance,
}: CategoryIntroProps) {
  // The first category appears without sliding in.
  const [firstIndex] = useState(index);
  const [shownIndex, setShownIndex] = useState(index);
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null);
  if (shownIndex !== index) {
    setLeavingIndex(shownIndex);
    setShownIndex(index);
  }

  useKeyDown((event) => {
    if (isAdvanceKey(event)) {
      event.preventDefault();
      onAdvance();
    }
  });

  return (
    <div className="category-intro" onClick={onAdvance}>
      {leavingIndex !== null && (
        <div
          key={`leaving-${leavingIndex}`}
          className="category-card slide-out"
          onAnimationEnd={() => setLeavingIndex(null)}
        >
          <div className="category-name">{round[leavingIndex].category}</div>
        </div>
      )}
      <div
        key={index}
        className={`category-card${index === firstIndex ? "" : " slide-in"}`}
      >
        <div className="category-name">{round[index].category}</div>
      </div>
    </div>
  );
}
