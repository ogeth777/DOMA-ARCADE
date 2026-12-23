const PREFIX = "doma-arcade:";
const memory = new Map<string, string>();

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = window.localStorage;
    const probe = PREFIX + "__probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  const fullKey = PREFIX + key;
  try {
    const storage = getLocalStorage();
    const raw = storage ? storage.getItem(fullKey) : memory.get(fullKey) ?? null;
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  const fullKey = PREFIX + key;
  try {
    const raw = JSON.stringify(value);
    memory.set(fullKey, raw);
    const storage = getLocalStorage();
    if (!storage) return false;
    storage.setItem(fullKey, raw);
    return true;
  } catch {
    return false;
  }
}
