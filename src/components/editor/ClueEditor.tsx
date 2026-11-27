import { useEffect, useRef } from "react";

import { Clue } from "../../types";

interface ClueEditorProps {
  category: string;
  clue: Clue;
  onChange: (changes: Partial<Clue>) => void;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onClose: () => void;
}

export default function ClueEditor(props: ClueEditorProps) {
  const { category, clue, onChange, onPrevious, onNext, onClose } = props;
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  return (
    <section className="clue-editor" ref={panel}>
      <div className="clue-editor-header">
        <h3>
          {category.trim() || "Untitled category"} · ${clue.value}
        </h3>
        <div className="button-row">
          <button
            className="small"
            disabled={!onPrevious}
            onClick={onPrevious ?? undefined}
          >
            ← Previous
          </button>
          <button
            className="small"
            disabled={!onNext}
            onClick={onNext ?? undefined}
          >
            Next →
          </button>
          <button className="small" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <label>
        Clue
        <textarea
          rows={3}
          autoFocus
          value={clue.clue}
          onChange={(event) => onChange({ clue: event.target.value })}
        />
      </label>
      <label>
        Solution
        <textarea
          rows={2}
          value={clue.solution}
          onChange={(event) => onChange({ solution: event.target.value })}
        />
      </label>

      <div className="field-row">
        <label className="value-field">
          Value
          <input
            type="number"
            min={0}
            value={clue.value}
            onChange={(event) =>
              onChange({ value: Number(event.target.value) || 0 })
            }
          />
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={clue.dailyDouble === true}
            onChange={(event) =>
              onChange({ dailyDouble: event.target.checked || undefined })
            }
          />
          Daily Double
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={clue.html === true}
            onChange={(event) =>
              onChange({ html: event.target.checked || undefined })
            }
          />
          Treat as HTML
        </label>
      </div>
    </section>
  );
}
