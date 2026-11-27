// Games saved in this browser (localStorage), plus the game in progress.
// Storage can be unavailable (private windows, full quota), so every access is
// guarded and the game in progress also falls back to memory.

import { GameData, Player, RoundName } from "../types";

const LIBRARY_KEY = "jeopardy.library";
const SESSION_KEY = "jeopardy.session";

function read<T>(key: string): T | null {
  try {
    const value = localStorage.getItem(key);
    return value === null ? null : (JSON.parse(value) as T);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do.
  }
}

function newId(): string {
  return (
    crypto.randomUUID?.() ??
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
  );
}

// ---- Library ----

export interface LibraryEntry {
  id: string;
  title: string;
  updatedAt: number;
  data: GameData;
}

export function listGames(): LibraryEntry[] {
  const games = read<LibraryEntry[]>(LIBRARY_KEY);
  return Array.isArray(games)
    ? [...games].sort((a, b) => b.updatedAt - a.updatedAt)
    : [];
}

export function getGame(id: string): LibraryEntry | null {
  return listGames().find((entry) => entry.id === id) ?? null;
}

// Inserts or updates an entry. Returns false if it couldn't be saved.
export function saveGame(entry: LibraryEntry): boolean {
  const others = listGames().filter((existing) => existing.id !== entry.id);
  return write(LIBRARY_KEY, [{ ...entry, updatedAt: Date.now() }, ...others]);
}

export function addGame(title: string, data: GameData): LibraryEntry | null {
  const entry: LibraryEntry = {
    id: newId(),
    title,
    updatedAt: Date.now(),
    data,
  };
  return saveGame(entry) ? entry : null;
}

export function deleteGame(id: string) {
  write(
    LIBRARY_KEY,
    listGames().filter((entry) => entry.id !== id),
  );
}

// ---- Game in progress ----

export interface Session {
  title: string;
  game: GameData["game"];
  players: Player[];
  round: RoundName;
  isGameStarted: boolean;
  categoriesShown: number;
  current: { category: number; clue: number } | null;
  // Where "Exit" returns to (the home page or the editor).
  returnTo: string;
}

let memorySession: Session | null = null;

// A session starts the same way an uploaded file always has: players in the
// file mean the game is already underway; otherwise go to player setup.
export function newSession(
  data: GameData,
  title: string,
  returnTo = "",
): Session {
  return {
    title,
    game: structuredClone(data.game),
    players: structuredClone(data.players ?? []),
    round: data.round ?? "single",
    isGameStarted: data.players !== undefined,
    categoriesShown: 0,
    current: null,
    returnTo,
  };
}

export function sessionToGameData(session: Session): GameData {
  return { game: session.game, players: session.players, round: session.round };
}

export function loadSession(): Session | null {
  return memorySession ?? read<Session>(SESSION_KEY);
}

export function saveSession(session: Session) {
  memorySession = session;
  write(SESSION_KEY, session);
}

export function clearSession() {
  memorySession = null;
  remove(SESSION_KEY);
}
