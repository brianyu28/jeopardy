import { beforeEach, describe, expect, it } from "vitest";

import sample from "../../public/sample_game.json";
import cs51Part1 from "../../public/games/cs51_part1.json";
import cs51Part2 from "../../public/games/cs51_part2.json";
import shortGame from "./fixtures/short_game.json";
import { GameData, GameRound } from "../types";
import {
  addCategory,
  addRow,
  checkGame,
  emptyGame,
  moveCategory,
  removeRow,
  setStandardValues,
  updateClue,
} from "./editing";
import {
  GameFileError,
  parseGameFile,
  serializeGame,
  toFilename,
} from "./files";
import {
  formatMoney,
  hasDoubleRound,
  isRoundComplete,
  roundAfter,
  rowCount,
} from "./rules";
import {
  addGame,
  deleteGame,
  getGame,
  listGames,
  loadSession,
  newSession,
  saveSession,
} from "./storage";

const existingFiles: Record<string, unknown> = {
  sample,
  cs51Part1,
  cs51Part2,
  shortGame,
};

// A file saved with "Download game in progress" partway through a game.
const inProgress = {
  game: {
    single: [
      {
        category: "A",
        clues: [
          { value: 200, clue: "a1", solution: "s1", chosen: true },
          { value: 400, clue: "a2", solution: "s2", dailyDouble: true },
        ],
      },
    ],
    final: { category: "F", clue: "f", solution: "fs" },
  },
  players: [{ name: "Ann", score: 200, correct: 1, incorrect: 0 }],
  round: "single",
};

describe("existing game files", () => {
  for (const [name, file] of Object.entries(existingFiles)) {
    it(`loads ${name} unchanged and round-trips exactly`, () => {
      const text = JSON.stringify(file);
      const data = parseGameFile(text);
      expect(data).toEqual(file);
      expect(JSON.parse(serializeGame(data))).toEqual(file);
    });
  }

  it("serializes with 4-space indentation, like the original app", () => {
    expect(serializeGame(parseGameFile(JSON.stringify(shortGame)))).toBe(
      JSON.stringify(shortGame, null, 4),
    );
  });

  it("resumes an in-progress file straight into the game", () => {
    const session = newSession(
      parseGameFile(JSON.stringify(inProgress)),
      "game",
    );
    expect(session.isGameStarted).toBe(true);
    expect(session.players).toEqual(inProgress.players);
    expect(session.round).toBe("single");
  });

  it("sends a fresh file to player setup", () => {
    const session = newSession(parseGameFile(JSON.stringify(sample)), "sample");
    expect(session.isGameStarted).toBe(false);
    expect(session.players).toEqual([]);
    expect(session.round).toBe("single");
  });

  it("keeps keys it doesn't know about", () => {
    const file = {
      ...inProgress,
      notes: "keep me",
      game: { ...inProgress.game, extra: 1 },
    };
    expect(parseGameFile(JSON.stringify(file))).toEqual(file);
  });
});

describe("invalid files", () => {
  it.each([
    ["not json", "isn't valid JSON"],
    ["[]", '"game" key'],
    ['{"players": []}', '"game" key'],
    ['{"game": {}}', '"single" round'],
    ['{"game": {"single": []}}', '"single" round'],
    ['{"game": {"single": [{"category": "x"}]}}', '"single" round'],
    [
      '{"game": {"single": [{"category": "x", "clues": []}], "double": [{}]}}',
      '"double" round',
    ],
  ])("rejects %s", (text, message) => {
    expect(() => parseGameFile(text)).toThrow(GameFileError);
    expect(() => parseGameFile(text)).toThrow(message);
  });
});

describe("rules", () => {
  const round = (chosen: (boolean | undefined)[]): GameRound => [
    {
      category: "A",
      clues: chosen.map((c, i) => ({
        value: i,
        clue: "",
        solution: "",
        chosen: c,
      })),
    },
  ];

  it("only treats chosen: true clues as played", () => {
    expect(isRoundComplete(round([true, true]))).toBe(true);
    expect(isRoundComplete(round([true, undefined]))).toBe(false);
    expect(isRoundComplete(round([true, false]))).toBe(false);
  });

  it("skips Double Jeopardy when a game has none", () => {
    const game = emptyGame();
    expect(roundAfter(game, "single")).toBe("double");
    expect(roundAfter(game, "double")).toBe("final");
    expect(roundAfter({ ...game, double: undefined }, "single")).toBe("final");
    expect(hasDoubleRound({ ...game, double: [] })).toBe(false);
  });

  it("formats negative scores", () => {
    expect(formatMoney(400)).toBe("$400");
    expect(formatMoney(-400)).toBe("-$400");
  });
});

describe("editing", () => {
  const round = emptyGame().single;

  it("creates a standard 6 × 5 board", () => {
    expect(round).toHaveLength(6);
    expect(round[0].clues.map((clue) => clue.value)).toEqual([
      200, 400, 600, 800, 1000,
    ]);
  });

  it("adds rows that continue each category's values and even out columns", () => {
    const uneven = [
      round[0],
      { ...round[1], clues: round[1].clues.slice(0, 3) },
    ];
    const result = addRow(uneven, 200);
    expect(result.map((c) => c.clues.length)).toEqual([6, 6]);
    expect(result[0].clues[5].value).toBe(1200);
    expect(result[1].clues.map((c) => c.value)).toEqual([
      200, 400, 600, 800, 1000, 1200,
    ]);
  });

  it("adds categories with matching values", () => {
    const result = addCategory(setStandardValues(round, 100), 200);
    expect(result).toHaveLength(7);
    expect(result[6].clues.map((c) => c.value)).toEqual([
      100, 200, 300, 400, 500,
    ]);
  });

  it("removes rows and moves categories", () => {
    expect(rowCount(removeRow(round, 0))).toBe(4);
    const named = round.map((c, i) => ({ ...c, category: `C${i}` }));
    expect(
      moveCategory(named, 0, 1)
        .map((c) => c.category)
        .slice(0, 2),
    ).toEqual(["C1", "C0"]);
    expect(moveCategory(named, 0, -1)).toBe(named);
  });

  it("preserves unknown keys and drops unchecked flags from the file", () => {
    const custom = [
      {
        category: "A",
        note: "x",
        clues: [{ value: 1, clue: "", solution: "", tag: 1 }],
      },
    ];
    const on = updateClue(custom, 0, 0, { dailyDouble: true });
    const off = updateClue(on, 0, 0, { dailyDouble: undefined });
    expect(JSON.parse(JSON.stringify(off))).toEqual(custom);
    expect(custom[0].clues[0]).not.toHaveProperty("dailyDouble");
  });

  it("warns about unfinished games", () => {
    const messages = checkGame(emptyGame()).map(
      (w) => `${w.round}: ${w.message}`,
    );
    expect(messages).toContain("single: 6 categories without a name");
    expect(messages).toContain("double: 30 clues left blank");
    expect(messages).toContain("single: No Daily Double in this round");
    expect(messages).toContain("final: Final Jeopardy isn't filled in yet");
    expect(checkGame(parseGameFile(JSON.stringify(sample)).game)).toEqual([]);
  });

  it("makes safe filenames", () => {
    expect(toFilename("Trivia: Night?")).toBe("Trivia Night.json");
    expect(toFilename("  ")).toBe("game.json");
  });
});

describe("storage", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    globalThis.localStorage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    } as Storage;
  });

  it("saves, lists and deletes games", () => {
    const data = sample as GameData;
    const first = addGame("First", data)!;
    const second = addGame("Second", data)!;
    expect(
      listGames()
        .map((g) => g.title)
        .sort(),
    ).toEqual(["First", "Second"]);
    expect(getGame(first.id)?.data).toEqual(data);
    deleteGame(second.id);
    expect(listGames().map((g) => g.title)).toEqual(["First"]);
  });

  it("copies game data into a session so play never edits the library", () => {
    const data = structuredClone(sample) as GameData;
    const session = newSession(data, "Sample");
    session.game.single[0].clues[0].chosen = true;
    expect(data.game.single[0].clues[0].chosen).toBeUndefined();
    saveSession(session);
    expect(loadSession()?.game.single[0].clues[0].chosen).toBe(true);
  });

  it("keeps the session in memory when storage is unavailable", () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    const session = newSession(sample as GameData, "Sample");
    saveSession(session);
    expect(loadSession()).toEqual(session);
    expect(addGame("x", sample as GameData)).toBeNull();
    expect(listGames()).toEqual([]);
  });
});
