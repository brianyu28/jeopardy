// Pure functions used by the editor. Each returns a new object and leaves any
// keys it doesn't know about untouched, so files round-trip unchanged.

import { Category, Clue, FinalRound, Game, GameRound } from "../types";
import { rowCount } from "./rules";

export type EditableRound = "single" | "double";

// Default spacing between clue values in each round.
export const VALUE_STEP: Record<EditableRound, number> = {
  single: 200,
  double: 400,
};

function emptyClue(value: number): Clue {
  return { value, clue: "", solution: "" };
}

export function emptyRound(step: number, categories = 6, clues = 5): GameRound {
  return Array.from({ length: categories }, () => ({
    category: "",
    clues: Array.from({ length: clues }, (_, j) => emptyClue((j + 1) * step)),
  }));
}

export function emptyGame(): Game {
  return {
    single: emptyRound(VALUE_STEP.single),
    double: emptyRound(VALUE_STEP.double),
    final: { category: "", clue: "", solution: "" },
  };
}

export function setCategoryName(
  round: GameRound,
  index: number,
  name: string,
): GameRound {
  return round.map((category, i) =>
    i === index ? { ...category, category: name } : category,
  );
}

export function updateClue(
  round: GameRound,
  categoryIndex: number,
  clueIndex: number,
  changes: Partial<Clue>,
): GameRound {
  return round.map((category, i) =>
    i !== categoryIndex
      ? category
      : {
          ...category,
          clues: category.clues.map((clue, j) =>
            j === clueIndex ? { ...clue, ...changes } : clue,
          ),
        },
  );
}

// The value a new clue at the bottom of a category should get.
function nextValue(clues: Clue[], step: number): number {
  const last = clues[clues.length - 1]?.value ?? 0;
  const previous = clues[clues.length - 2]?.value;
  return (
    last + (previous !== undefined && last > previous ? last - previous : step)
  );
}

export function addCategory(round: GameRound, step: number): GameRound {
  const template = round[0]?.clues ?? [];
  const rows = Math.max(rowCount(round), 1);
  const clues = Array.from({ length: rows }, (_, j) =>
    emptyClue(template[j]?.value ?? (j + 1) * step),
  );
  return [...round, { category: "", clues }];
}

export function removeCategory(round: GameRound, index: number): GameRound {
  return round.filter((_, i) => i !== index);
}

export function moveCategory(
  round: GameRound,
  index: number,
  offset: number,
): GameRound {
  const target = index + offset;
  if (target < 0 || target >= round.length) return round;
  const result = [...round];
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}

// Adds a clue to the bottom of every category, evening out uneven columns.
export function addRow(round: GameRound, step: number): GameRound {
  const rows = rowCount(round);
  return round.map((category) => {
    const clues = [...category.clues];
    while (clues.length <= rows) clues.push(emptyClue(nextValue(clues, step)));
    return { ...category, clues };
  });
}

export function removeRow(round: GameRound, rowIndex: number): GameRound {
  return round.map((category) => ({
    ...category,
    clues: category.clues.filter((_, j) => j !== rowIndex),
  }));
}

export function setStandardValues(round: GameRound, step: number): GameRound {
  return round.map((category) => ({
    ...category,
    clues: category.clues.map((clue, j) => ({
      ...clue,
      value: (j + 1) * step,
    })),
  }));
}

export function updateFinal(
  final: FinalRound,
  changes: Partial<FinalRound>,
): FinalRound {
  return { ...final, ...changes };
}

// ---- Checks ----

export interface Warning {
  round: EditableRound | "final";
  message: string;
}

function countEmpty(round: GameRound, field: "clue" | "solution"): number {
  return round.reduce(
    (total, category) =>
      total + category.clues.filter((clue) => !clue[field]?.trim()).length,
    0,
  );
}

function plural(count: number, noun: string, nouns = `${noun}s`): string {
  return `${count} ${count === 1 ? noun : nouns}`;
}

function checkRound(name: EditableRound, round: GameRound): Warning[] {
  const warnings: string[] = [];
  const unnamed = round.filter(
    (category: Category) => !category.category?.trim(),
  ).length;
  if (unnamed)
    warnings.push(
      `${plural(unnamed, "category", "categories")} without a name`,
    );
  const emptyClues = countEmpty(round, "clue");
  if (emptyClues) warnings.push(`${plural(emptyClues, "clue")} left blank`);
  const emptySolutions = countEmpty(round, "solution");
  if (emptySolutions)
    warnings.push(`${plural(emptySolutions, "solution")} left blank`);
  if (new Set(round.map((category) => category.clues.length)).size > 1) {
    warnings.push("Categories have different numbers of clues");
  }
  if (
    !round.some((category) => category.clues.some((clue) => clue.dailyDouble))
  ) {
    warnings.push("No Daily Double in this round");
  }
  return warnings.map((message) => ({ round: name, message }));
}

export function checkGame(game: Game): Warning[] {
  const warnings = checkRound("single", game.single);
  if (game.double) warnings.push(...checkRound("double", game.double));
  const final = game.final;
  if (
    !final?.category?.trim() ||
    !final?.clue?.trim() ||
    !final?.solution?.trim()
  ) {
    warnings.push({
      round: "final",
      message: "Final Jeopardy isn't filled in yet",
    });
  }
  return warnings;
}
