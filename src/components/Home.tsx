import { ChangeEvent, useState } from "react";

import { GameData } from "../types";
import { emptyGame } from "../game/editing";
import {
  downloadGame,
  readGameFile,
  titleFromFilename,
  toFilename,
} from "../game/files";
import { ROUND_LABELS } from "../game/rules";
import {
  addGame,
  clearSession,
  deleteGame,
  LibraryEntry,
  listGames,
  loadSession,
} from "../game/storage";
import { logEvent } from "../util/analytics";
import FileDrop from "./FileDrop";
import "./Home.css";

interface HomeProps {
  onPlay: (data: GameData, title: string) => void;
  onResume: () => void;
  onEdit: (id: string) => void;
}

const STORAGE_ERROR =
  "Couldn't save to this browser. Storage may be full or turned off.";

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong reading that file.";
}

function editedDate(entry: LibraryEntry): string {
  const date = new Date(entry.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `Edited ${date}`;
}

export default function Home({ onPlay, onResume, onEdit }: HomeProps) {
  const [games, setGames] = useState(listGames);
  const [session, setSession] = useState(loadSession);
  const [playError, setPlayError] = useState<string | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);

  function refresh() {
    setGames(listGames());
  }

  async function playFile(file: File) {
    logEvent("Upload Game");
    try {
      onPlay(await readGameFile(file), titleFromFilename(file.name));
    } catch (error) {
      setPlayError(errorMessage(error));
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    logEvent("Import Game");
    try {
      const entry = addGame(
        titleFromFilename(file.name),
        await readGameFile(file),
      );
      setLibraryError(entry ? null : STORAGE_ERROR);
      refresh();
    } catch (error) {
      setLibraryError(errorMessage(error));
    }
  }

  function createGame() {
    logEvent("Create Game");
    const entry = addGame("Untitled game", { game: emptyGame() });
    if (entry) onEdit(entry.id);
    else setLibraryError(STORAGE_ERROR);
  }

  function duplicate(entry: LibraryEntry) {
    if (!addGame(`${entry.title} (copy)`, structuredClone(entry.data))) {
      setLibraryError(STORAGE_ERROR);
    }
    refresh();
  }

  function remove(entry: LibraryEntry) {
    if (window.confirm(`Delete "${entry.title}"? This can't be undone.`)) {
      deleteGame(entry.id);
      refresh();
    }
  }

  function discardSession() {
    if (window.confirm("Discard the game in progress?")) {
      clearSession();
      setSession(null);
    }
  }

  return (
    <main className="home">
      <header className="home-header">
        <h1>Jeopardy Player</h1>
        <p>Designed by Brian Yu</p>
      </header>

      {session && (
        <section className="resume">
          <div>
            <div className="resume-label">Game in progress</div>
            <div className="resume-title">
              {session.title} ·{" "}
              {session.isGameStarted
                ? ROUND_LABELS[session.round]
                : "Choosing players"}
            </div>
          </div>
          <div className="button-row">
            <button className="primary" onClick={onResume}>
              Resume
            </button>
            <button onClick={discardSession}>Discard</button>
          </div>
        </section>
      )}

      <section className="home-section">
        <h2>Play a Game</h2>
        <FileDrop label="Choose a game file" onFile={playFile} />
        {playError && <p className="error">{playError}</p>}
      </section>

      <section className="home-section">
        <h2>Create a Game</h2>
        <p className="muted">
          Create a new game in the editor or download an empty game template.
        </p>
        <div className="button-row">
          <button className="primary" onClick={createGame}>
            Create new game
          </button>
          <a
            className="button"
            href={`${import.meta.env.BASE_URL}sample_game.json`}
            download="sample_game.json"
          >
            Download empty template
          </a>
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <h2>My Games</h2>
          <label className="button small">
            Import file
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={importFile}
            />
          </label>
        </div>
        {libraryError && <p className="error">{libraryError}</p>}
        {games.length === 0 ? (
          <p className="muted empty">
            Games you create or import are saved in your browser here
          </p>
        ) : (
          <ul className="game-list">
            {games.map((entry) => (
              <li key={entry.id}>
                <div className="game-info">
                  <div className="game-title">
                    {entry.title || "Untitled game"}
                  </div>
                  <div className="game-meta">{editedDate(entry)}</div>
                </div>
                <div className="game-actions">
                  <button
                    className="small primary"
                    onClick={() => onPlay(entry.data, entry.title)}
                  >
                    Play
                  </button>
                  <button className="small" onClick={() => onEdit(entry.id)}>
                    Edit
                  </button>
                  <button
                    className="small"
                    onClick={() =>
                      downloadGame(entry.data, toFilename(entry.title))
                    }
                  >
                    Download
                  </button>
                  <button className="small" onClick={() => duplicate(entry)}>
                    Duplicate
                  </button>
                  <button
                    className="small danger"
                    onClick={() => remove(entry)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {games.length > 0 && (
          <p className="fine-print">
            Saved in this browser only. Download a copy to back up a game or
            share it.
          </p>
        )}
      </section>
    </main>
  );
}
