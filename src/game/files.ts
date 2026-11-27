// Reading and writing game files (the JSON format described in the README).

import { GameData } from "../types";

export class GameFileError extends Error {}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidRound(round: unknown): boolean {
  return (
    Array.isArray(round) &&
    round.length > 0 &&
    round.every(
      (category) => isObject(category) && Array.isArray(category.clues),
    )
  );
}

// Parses a game file. Only rejects files that could never be played; the data
// is otherwise passed through untouched, so any extra keys are preserved.
export function parseGameFile(text: string): GameData {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new GameFileError("This file isn't valid JSON.");
  }
  if (!isObject(data) || !isObject(data.game)) {
    throw new GameFileError('This file is missing the top-level "game" key.');
  }
  if (!isValidRound(data.game.single)) {
    throw new GameFileError(
      'The "single" round needs at least one category, each with a list of clues.',
    );
  }
  if (data.game.double != null && !isValidRound(data.game.double)) {
    throw new GameFileError(
      'The "double" round needs at least one category, each with a list of clues.',
    );
  }
  return data as unknown as GameData;
}

export async function readGameFile(file: File): Promise<GameData> {
  return parseGameFile(await file.text());
}

export function serializeGame(data: GameData): string {
  return JSON.stringify(data, null, 4);
}

// "My Game!" -> "My Game!.json", stripping characters file systems dislike.
export function toFilename(title: string): string {
  const name = title.replace(/[\\/:*?"<>|]+/g, "").trim();
  return `${name || "game"}.json`;
}

// "my_game.json" -> "my_game"
export function titleFromFilename(filename: string): string {
  return filename.replace(/\.json$/i, "") || "Untitled game";
}

export function downloadGame(data: GameData, filename = "game.json") {
  const blob = new Blob([serializeGame(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
