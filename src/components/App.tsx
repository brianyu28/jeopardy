import { useEffect } from "react";

import { GameData } from "../types";
import { parseGameFile } from "../game/files";
import {
  clearSession,
  loadSession,
  newSession,
  saveSession,
  Session,
} from "../game/storage";
import { logEvent } from "../util/analytics";
import { navigate, useRoute } from "../util/router";
import Editor from "./editor/Editor";
import GamePlayer from "./play/GamePlayer";
import Home from "./Home";

// Games that can be launched with /?game=<id>, served from public/.
const PRELOADED_GAMES: Record<string, string> = {
  sample: "sample_game.json",
  cs51_part1: "games/cs51_part1.json",
  cs51_part2: "games/cs51_part2.json",
};

// Starts a new game; "Exit" comes back to the current page.
function startGame(data: GameData, title: string) {
  saveSession(newSession(data, title, window.location.hash));
  navigate("#/play");
}

function exitGame(session: Session) {
  if (session.round === "done") clearSession();
  navigate(session.returnTo);
}

export default function App() {
  const route = useRoute();

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("game");
    if (id === null || !Object.hasOwn(PRELOADED_GAMES, id)) return;
    let cancelled = false;
    fetch(import.meta.env.BASE_URL + PRELOADED_GAMES[id])
      .then((response) => response.text())
      .then((text) => {
        if (cancelled) return;
        logEvent("Load Preloaded Game", id);
        window.history.replaceState(null, "", window.location.pathname);
        startGame(parseGameFile(text), id);
      })
      .catch((error) => console.error(`Couldn't load game "${id}"`, error));
    return () => {
      cancelled = true;
    };
  }, []);

  const session = route === "#/play" ? loadSession() : null;
  useEffect(() => {
    if (route === "#/play" && session === null) navigate("", { replace: true });
  }, [route, session]);

  if (session) {
    return <GamePlayer initial={session} onExit={exitGame} />;
  }

  const editId = route.match(/^#\/edit\/(.+)$/)?.[1];
  if (editId) {
    return (
      <Editor
        key={editId}
        id={decodeURIComponent(editId)}
        onPlay={startGame}
        onClose={() => navigate("")}
      />
    );
  }

  return (
    <Home
      onPlay={startGame}
      onResume={() => navigate("#/play")}
      onEdit={(id) => navigate(`#/edit/${encodeURIComponent(id)}`)}
    />
  );
}
