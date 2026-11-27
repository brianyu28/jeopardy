import { useState } from "react";

import { Game, GameData } from "../../types";
import {
  checkGame,
  EditableRound,
  emptyRound,
  updateFinal,
  VALUE_STEP,
} from "../../game/editing";
import { downloadGame, toFilename } from "../../game/files";
import { rowCount } from "../../game/rules";
import { getGame, LibraryEntry, saveGame } from "../../game/storage";
import { logEvent } from "../../util/analytics";
import RoundEditor from "./RoundEditor";
import "./Editor.css";

interface EditorProps {
  id: string;
  onPlay: (data: GameData, title: string) => void;
  onClose: () => void;
}

type Tab = EditableRound | "final";

const TABS: { id: Tab; label: string }[] = [
  { id: "single", label: "Jeopardy" },
  { id: "double", label: "Double Jeopardy" },
  { id: "final", label: "Final Jeopardy" },
];

export default function Editor({ id, onPlay, onClose }: EditorProps) {
  const [entry, setEntry] = useState<LibraryEntry | null>(() => getGame(id));
  const [saved, setSaved] = useState(true);
  const [tab, setTab] = useState<Tab>("single");

  if (!entry) {
    return (
      <main className="editor-missing">
        <p>This game isn't saved in this browser.</p>
        <button onClick={onClose}>Back to home</button>
      </main>
    );
  }

  const { game } = entry.data;
  const warnings = checkGame(game);
  const final = game.final ?? { category: "", clue: "", solution: "" };

  // Every change is saved right away.
  function change(next: LibraryEntry) {
    setEntry(next);
    setSaved(saveGame(next));
  }

  function setGame(next: Game) {
    change({ ...entry!, data: { ...entry!.data, game: next } });
  }

  function addDoubleRound() {
    const step = VALUE_STEP.double;
    setGame({
      ...game,
      double: emptyRound(step, game.single.length, rowCount(game.single)),
    });
  }

  function removeDoubleRound() {
    if (
      window.confirm("Remove the Double Jeopardy round and all of its clues?")
    ) {
      setGame({ ...game, double: undefined });
    }
  }

  function download() {
    logEvent("Download Game");
    downloadGame(entry!.data, toFilename(entry!.title));
  }

  return (
    <main className="editor">
      <header className="editor-header">
        <button className="text-button" onClick={onClose}>
          ← Home
        </button>
        <input
          className="editor-title"
          value={entry.title}
          placeholder="Untitled game"
          aria-label="Game title"
          onChange={(event) => change({ ...entry, title: event.target.value })}
        />
        <span className={`save-status${saved ? "" : " error"}`}>
          {saved
            ? "Saved in this browser"
            : "Couldn't save. Download to keep your changes."}
        </span>
        <div className="button-row">
          <button onClick={download}>Download</button>
          <button
            className="primary"
            onClick={() => onPlay(entry.data, entry.title)}
          >
            Play
          </button>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map(({ id, label }) => {
          const count = warnings.filter(
            (warning) => warning.round === id,
          ).length;
          return (
            <button
              key={id}
              className={`tab${tab === id ? " active" : ""}`}
              onClick={() => setTab(id)}
            >
              {label}
              {count > 0 && <span className="tab-count">{count}</span>}
            </button>
          );
        })}
      </nav>

      <section className="editor-body">
        {tab === "single" && (
          <RoundEditor
            key="single"
            round={game.single}
            step={VALUE_STEP.single}
            onChange={(single) => setGame({ ...game, single })}
          />
        )}

        {tab === "double" &&
          (game.double ? (
            <RoundEditor
              key="double"
              round={game.double}
              step={VALUE_STEP.double}
              onChange={(double) => setGame({ ...game, double })}
              onRemoveRound={removeDoubleRound}
            />
          ) : (
            <div className="empty-round">
              <p>
                This game has no Double Jeopardy round, so play goes straight to
                Final Jeopardy.
              </p>
              <button className="primary" onClick={addDoubleRound}>
                Add Double Jeopardy round
              </button>
            </div>
          ))}

        {tab === "final" && (
          <div className="final-editor">
            <label>
              Category
              <input
                value={final.category}
                onChange={(event) =>
                  setGame({
                    ...game,
                    final: updateFinal(final, { category: event.target.value }),
                  })
                }
              />
            </label>
            <label>
              Clue
              <textarea
                rows={3}
                value={final.clue}
                onChange={(event) =>
                  setGame({
                    ...game,
                    final: updateFinal(final, { clue: event.target.value }),
                  })
                }
              />
            </label>
            <label>
              Solution
              <textarea
                rows={2}
                value={final.solution}
                onChange={(event) =>
                  setGame({
                    ...game,
                    final: updateFinal(final, { solution: event.target.value }),
                  })
                }
              />
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={final.html === true}
                onChange={(event) =>
                  setGame({
                    ...game,
                    final: updateFinal(final, {
                      html: event.target.checked || undefined,
                    }),
                  })
                }
              />
              Treat clue and solution as HTML
            </label>
          </div>
        )}

        {warnings.some((warning) => warning.round === tab) && (
          <ul className="warnings">
            {warnings
              .filter((warning) => warning.round === tab)
              .map((warning) => (
                <li key={warning.message}>{warning.message}</li>
              ))}
          </ul>
        )}
      </section>
    </main>
  );
}
