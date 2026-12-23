import { readJSON, writeJSON } from "./storage";

const PROFILE_KEY = "profile";
const PROFILE_VERSION = 1;

export type GameRecord = {
  bestScore: number;
  plays: number;
  lastScore: number;
  updatedAt: number;
};

export type PlayerProfile = {
  version: number;
  id: string;
  name: string;
  createdAt: number;
  records: Record<string, GameRecord>;
};

const listeners = new Set<(profile: PlayerProfile) => void>();

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizePlayerName(value: unknown): string {
  const name = String(value ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 20);
  return name || "Player";
}

function createProfile(): PlayerProfile {
  return {
    version: PROFILE_VERSION,
    id: createId(),
    name: "Player",
    createdAt: Date.now(),
    records: {},
  };
}

function normalizeProfile(value: unknown): PlayerProfile | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Partial<PlayerProfile>;
  if (typeof source.id !== "string" || !source.id) return null;

  const records: Record<string, GameRecord> = {};
  if (source.records && typeof source.records === "object") {
    for (const [gameId, raw] of Object.entries(source.records)) {
      if (!raw || typeof raw !== "object") continue;
      const record = raw as Partial<GameRecord>;
      if (!Number.isFinite(record.bestScore)) continue;
      records[gameId] = {
        bestScore: Math.max(0, Math.floor(record.bestScore as number)),
        plays: Math.max(0, Math.floor(Number(record.plays) || 0)),
        lastScore: Math.max(0, Math.floor(Number(record.lastScore) || 0)),
        updatedAt: Number(record.updatedAt) || 0,
      };
    }
  }

  return {
    version: PROFILE_VERSION,
    id: source.id,
    name: sanitizePlayerName(source.name),
    createdAt: Number(source.createdAt) || Date.now(),
    records,
  };
}

export function loadProfile(): PlayerProfile {
  const existing = normalizeProfile(readJSON<unknown>(PROFILE_KEY, null));
  if (existing) return existing;

  const profile = createProfile();
  // One-time migration from the original DOMA RUNNER personal-best key.
  try {
    const legacyBest = Number(window.localStorage.getItem("doma-runner-best") || 0);
    if (Number.isFinite(legacyBest) && legacyBest > 0) {
      profile.records.runner = {
        bestScore: Math.floor(legacyBest),
        plays: 0,
        lastScore: 0,
        updatedAt: Date.now(),
      };
    }
  } catch {
    // Storage can be unavailable; the in-memory profile remains usable.
  }
  writeJSON(PROFILE_KEY, profile);
  return profile;
}

function saveProfile(profile: PlayerProfile): boolean {
  const persisted = writeJSON(PROFILE_KEY, profile);
  for (const listener of listeners) listener(profile);
  return persisted;
}

export function getBestScore(gameId: string): number {
  return loadProfile().records[gameId]?.bestScore ?? 0;
}

export function recordGameResult(gameId: string, score: number) {
  const normalizedScore = Math.floor(Number(score));
  if (!gameId || !Number.isFinite(normalizedScore) || normalizedScore < 0) {
    throw new Error("recordGameResult: invalid game ID or score");
  }

  const profile = loadProfile();
  const previous = profile.records[gameId] ?? {
    bestScore: 0,
    plays: 0,
    lastScore: 0,
    updatedAt: 0,
  };
  const isNewBest = normalizedScore > previous.bestScore;
  profile.records[gameId] = {
    bestScore: isNewBest ? normalizedScore : previous.bestScore,
    plays: previous.plays + 1,
    lastScore: normalizedScore,
    updatedAt: Date.now(),
  };
  const persisted = saveProfile(profile);

  return {
    isNewBest,
    bestScore: profile.records[gameId].bestScore,
    previousBest: previous.bestScore,
    persisted,
  };
}

export function updatePlayerName(name: string): PlayerProfile {
  const profile = loadProfile();
  profile.name = sanitizePlayerName(name);
  saveProfile(profile);
  return profile;
}

export function subscribeToProfile(listener: (profile: PlayerProfile) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
