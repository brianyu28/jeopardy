// Small pieces of game logic shared by the player screens.

import { Game, GameRound, Player, RoundName } from "../types";

export function hasDoubleRound(game: Game): boolean {
  return Array.isArray(game.double) && game.double.length > 0;
}

export function isRoundComplete(round: GameRound): boolean {
  return round.every((category) => category.clues.every((clue) => clue.chosen));
}

// The round that follows a completed single or double round.
export function roundAfter(game: Game, round: RoundName): RoundName {
  return round === "single" && hasDoubleRound(game) ? "double" : "final";
}

export function newPlayer(name: string): Player {
  return { name, score: 0, correct: 0, incorrect: 0 };
}

export function formatMoney(amount: number): string {
  return amount >= 0 ? `$${amount}` : `-$${-amount}`;
}

// Number of rows needed to show every clue, even if categories are uneven.
export function rowCount(round: GameRound): number {
  return Math.max(0, ...round.map((category) => category.clues.length));
}

export const ROUND_LABELS: Record<RoundName, string> = {
  single: "Jeopardy",
  double: "Double Jeopardy",
  final: "Final Jeopardy",
  done: "Finished",
};
