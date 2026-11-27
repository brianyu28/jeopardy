import { useState } from "react";

import { Category, GameRound } from "../../types";
import {
  addCategory,
  addRow,
  moveCategory,
  removeCategory,
  removeRow,
  setCategoryName,
  setStandardValues,
  updateClue,
} from "../../game/editing";
import { rowCount } from "../../game/rules";
import ClueEditor from "./ClueEditor";

interface RoundEditorProps {
  round: GameRound;
  step: number;
  onChange: (round: GameRound) => void;
  onRemoveRound?: () => void;
}

interface Position {
  category: number;
  clue: number;
}

function hasContent(
  clue: { clue: string; solution: string } | undefined,
): boolean {
  return Boolean(clue?.clue?.trim() || clue?.solution?.trim());
}

function preview(text: string): string {
  return text.replace(/<[^>]*>/g, " ").trim();
}

export default function RoundEditor({
  round,
  step,
  onChange,
  onRemoveRound,
}: RoundEditorProps) {
  const [selected, setSelected] = useState<Position | null>(null);
  const rows = rowCount(round);
  const selectedClue =
    selected && round[selected.category]?.clues[selected.clue];

  // Every clue position in board order (down each category), for prev/next.
  const positions = round.flatMap((category, i) =>
    category.clues.map((_, j) => ({ category: i, clue: j })),
  );
  const selectedIndex = positions.findIndex(
    (p) => p.category === selected?.category && p.clue === selected?.clue,
  );

  function deleteCategory(index: number, category: Category) {
    const name = category.category.trim() || "this category";
    if (
      category.clues.some(hasContent) &&
      !window.confirm(`Delete ${name} and its clues?`)
    )
      return;
    setSelected(null);
    onChange(removeCategory(round, index));
  }

  function deleteRow(index: number) {
    const filled = round.some((category) => hasContent(category.clues[index]));
    if (
      filled &&
      !window.confirm(`Delete row ${index + 1} from every category?`)
    )
      return;
    setSelected(null);
    onChange(removeRow(round, index));
  }

  function standardValues() {
    const values = Array.from(
      { length: rows },
      (_, j) => `$${(j + 1) * step}`,
    ).join(", ");
    if (window.confirm(`Set clue values to ${values}?`)) {
      onChange(setStandardValues(round, step));
    }
  }

  return (
    <div className="round-editor">
      <div className="round-toolbar">
        <button
          className="small"
          onClick={() => onChange(addCategory(round, step))}
        >
          + Category
        </button>
        <button className="small" onClick={() => onChange(addRow(round, step))}>
          + Row
        </button>
        <button className="small" onClick={standardValues}>
          Standard values
        </button>
        {onRemoveRound && (
          <button className="small danger push-right" onClick={onRemoveRound}>
            Remove round
          </button>
        )}
      </div>

      <div className="grid-scroll">
        <div
          className="editor-grid"
          style={{
            gridTemplateColumns: `repeat(${round.length}, minmax(8.5rem, 1fr)) 2rem`,
          }}
        >
          {round.map((category, i) => (
            <div key={`category-${i}`} className="grid-category">
              <textarea
                rows={2}
                value={category.category}
                placeholder="Category name"
                aria-label={`Category ${i + 1} name`}
                onChange={(event) =>
                  onChange(setCategoryName(round, i, event.target.value))
                }
              />
              <div className="category-controls">
                <button
                  aria-label="Move category left"
                  disabled={i === 0}
                  onClick={() => onChange(moveCategory(round, i, -1))}
                >
                  ‹
                </button>
                <button
                  aria-label="Move category right"
                  disabled={i === round.length - 1}
                  onClick={() => onChange(moveCategory(round, i, 1))}
                >
                  ›
                </button>
                <button
                  aria-label="Delete category"
                  disabled={round.length === 1}
                  onClick={() => deleteCategory(i, category)}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
          <div />

          {Array.from({ length: rows }, (_, j) => [
            ...round.map((category, i) => {
              const clue = category.clues[j];
              if (!clue)
                return <div key={`${i}-${j}`} className="grid-missing" />;
              const isSelected =
                selected?.category === i && selected?.clue === j;
              return (
                <button
                  key={`${i}-${j}`}
                  className={`grid-clue${isSelected ? " selected" : ""}${hasContent(clue) ? "" : " empty"}`}
                  onClick={() =>
                    setSelected(isSelected ? null : { category: i, clue: j })
                  }
                >
                  <span className="grid-clue-top">
                    <span className="grid-value">${clue.value}</span>
                    {clue.dailyDouble && (
                      <span className="badge">Daily Double</span>
                    )}
                  </span>
                  <span className="grid-preview">
                    {preview(clue.clue) || "Empty"}
                  </span>
                </button>
              );
            }),
            <button
              key={`remove-${j}`}
              className="row-remove"
              aria-label={`Delete row ${j + 1}`}
              title="Delete row"
              disabled={rows === 1}
              onClick={() => deleteRow(j)}
            >
              ×
            </button>,
          ])}
        </div>
      </div>

      {selected && selectedClue && (
        <ClueEditor
          key={`${selected.category}-${selected.clue}`}
          category={round[selected.category].category}
          clue={selectedClue}
          onChange={(changes) =>
            onChange(
              updateClue(round, selected.category, selected.clue, changes),
            )
          }
          onPrevious={
            selectedIndex > 0
              ? () => setSelected(positions[selectedIndex - 1])
              : null
          }
          onNext={
            selectedIndex < positions.length - 1
              ? () => setSelected(positions[selectedIndex + 1])
              : null
          }
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
