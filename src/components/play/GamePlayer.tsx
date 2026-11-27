import { useEffect, useState } from "react";

import { downloadGame } from "../../game/files";
import { updateClue } from "../../game/editing";
import {
  isRoundComplete,
  newPlayer,
  ROUND_LABELS,
  roundAfter,
} from "../../game/rules";
import { saveSession, Session, sessionToGameData } from "../../game/storage";
import { logEvent } from "../../util/analytics";
import Board from "./Board";
import CategoryIntro from "./CategoryIntro";
import ClueView from "./ClueView";
import FinalJeopardy from "./FinalJeopardy";
import PlayerSetup from "./PlayerSetup";
import Scoreboard from "./Scoreboard";
import "./play.css";

interface GamePlayerProps {
  initial: Session;
  onExit: (session: Session) => void;
}

// Runs a game from player setup through Final Jeopardy. Progress is saved
// after every change, so a refresh picks up where the game left off.
export default function GamePlayer({ initial, onExit }: GamePlayerProps) {
  const [session, setSession] = useState(initial);
  const { game, players, round, current } = session;

  useEffect(() => saveSession(session), [session]);

  function update(changes: Partial<Session>) {
    setSession((previous) => ({ ...previous, ...changes }));
  }

  function addPlayer(name: string) {
    logEvent("Add Player");
    update({ players: [...players, newPlayer(name)] });
  }

  function removePlayer(index: number) {
    update({ players: players.filter((_, i) => i !== index) });
  }

  function startGame() {
    logEvent("Play Game");
    update({ isGameStarted: true });
  }

  function showNextCategory() {
    logEvent("Show Category");
    update({ categoriesShown: session.categoriesShown + 1 });
  }

  function chooseClue(category: number, clue: number) {
    if (round !== "single" && round !== "double") return;
    logEvent("Show Clue");
    const board = updateClue(game[round] ?? [], category, clue, {
      chosen: true,
    });
    update({ game: { ...game, [round]: board }, current: { category, clue } });
  }

  function backToBoard() {
    logEvent("Back to Board");
    update({ current: null });
  }

  function updateScore(index: number, amount: number, correct: boolean) {
    logEvent("Update Score");
    update({
      players: players.map((player, i) =>
        i !== index
          ? player
          : {
              ...player,
              score: player.score + amount,
              correct: player.correct + (correct ? 1 : 0),
              incorrect: player.incorrect + (correct ? 0 : 1),
            },
      ),
    });
  }

  function proceed() {
    const next = roundAfter(game, round);
    logEvent(`Proceed to ${ROUND_LABELS[next]}`);
    update({ round: next, categoriesShown: 0, current: null });
  }

  function finishGame() {
    logEvent("Finish Game");
    update({ round: "done", current: null });
  }

  function download() {
    downloadGame(sessionToGameData(session));
  }

  const footer = (
    <footer className="game-footer">
      <button className="text-button" onClick={() => onExit(session)}>
        ← Exit game
      </button>
      <button className="text-button" onClick={download}>
        {round === "done"
          ? "Download game result"
          : "Download game in progress"}
      </button>
    </footer>
  );

  if (!session.isGameStarted) {
    return (
      <div className="game-screen centered">
        <PlayerSetup
          title={session.title}
          players={players}
          onAdd={addPlayer}
          onRemove={removePlayer}
          onStart={startGame}
        />
        {footer}
      </div>
    );
  }

  if (round === "single" || round === "double") {
    const board = game[round];
    if (!board?.length) {
      return (
        <div className="game-screen centered">
          This game has no {ROUND_LABELS[round]} round.{footer}
        </div>
      );
    }
    const clue = current && board[current.category]?.clues[current.clue];

    let stage;
    if (session.categoriesShown < board.length) {
      stage = (
        <CategoryIntro
          round={board}
          index={session.categoriesShown}
          onAdvance={showNextCategory}
        />
      );
    } else if (current && clue) {
      stage = (
        <ClueView
          key={`${round}-${current.category}-${current.clue}`}
          category={board[current.category].category}
          clue={clue}
          onClose={backToBoard}
        />
      );
    } else {
      stage = (
        <>
          {isRoundComplete(board) && (
            <button className="proceed" onClick={proceed}>
              Proceed to {ROUND_LABELS[roundAfter(game, round)]}
            </button>
          )}
          <Board round={board} onChoose={chooseClue} />
        </>
      );
    }

    return (
      <div className="game-screen">
        {stage}
        <Scoreboard
          key={
            current
              ? `scores-${round}-${current.category}-${current.clue}`
              : "scores"
          }
          players={players}
          clueValue={clue ? clue.value : null}
          wagering={clue?.dailyDouble === true}
          showResults={false}
          onScore={updateScore}
        />
        {footer}
      </div>
    );
  }

  if (round === "final") {
    return (
      <div className="game-screen">
        {game.final ? (
          <FinalJeopardy final={game.final} onFinish={finishGame} />
        ) : (
          <div className="clue" onClick={finishGame}>
            <div className="clue-card">
              This game has no Final Jeopardy round.
            </div>
          </div>
        )}
        <Scoreboard
          key="final"
          players={players}
          clueValue={0}
          wagering
          showResults={false}
          onScore={updateScore}
        />
        {footer}
      </div>
    );
  }

  return (
    <div className="game-screen results">
      <h1>Final Scores</h1>
      <Scoreboard
        players={players}
        clueValue={null}
        wagering={false}
        showResults
        onScore={updateScore}
      />
      <div className="button-row">
        <button className="primary" onClick={() => onExit(session)}>
          Done
        </button>
        <button onClick={download}>Download game result</button>
      </div>
    </div>
  );
}
