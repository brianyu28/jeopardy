// TypeScript description of the game file format documented in README.md.
// Keys marked with `?` are optional in the JSON.

// Represents a Jeopardy game configuration
export interface GameData {
  game: Game;
  players?: Player[];
  round?: RoundName;
}

// Represents a player in the Jeopardy game
export interface Player {
  name: string;
  score: number;
  correct: number;
  incorrect: number;
}

export type RoundName = "single" | "double" | "final" | "done";

export interface Game {
  single: GameRound;

  // Configuration allows for games without Double Jeopardy
  double?: GameRound;

  final: FinalRound;
}

export type GameRound = Category[];

export interface Category {
  category: string;
  clues: Clue[];
}

export interface Clue {
  value: number;
  clue: string;
  solution: string;
  dailyDouble?: boolean;
  html?: boolean;

  // Tracks whether the clue has already been played
  chosen?: boolean;
}

export interface FinalRound {
  category: string;
  clue: string;
  solution: string;
  html?: boolean;
}
