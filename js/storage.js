const STORAGE_KEY = 'doma_runner_save_v1';

const DEFAULT_SAVE = {
  bestScore: 0,
  bestDistance: 0,
  coins: 0,
  totalDoma: 0,
  unlockedSkins: ['vanguard'],
  selectedSkin: 'vanguard',
  settings: {
    music: true,
    sfx: true,
    shake: true,
  },
};

function cloneDefaults() {
  return {
    ...DEFAULT_SAVE,
    unlockedSkins: [...DEFAULT_SAVE.unlockedSkins],
    settings: { ...DEFAULT_SAVE.settings },
  };
}

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefaults(),
        ...parsed,
        unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length
          ? Array.from(new Set(['vanguard', ...parsed.unlockedSkins]))
          : ['vanguard'],
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return cloneDefaults();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }

  reset() {
    this.data = cloneDefaults();
    this.save();
    return this.data;
  }
}