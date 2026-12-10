import { CrosshairSettings, GameSettings, PlayerProfile, RankTierInfo } from './types';

const memoryStore = new Map<string, unknown>();

export const DEFAULT_CROSSHAIR: CrosshairSettings = {
  color: '#82ff82',
  size: 9,
  gap: 5,
  dot: true,
};

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  fov: 78,
  masterVolume: 0.8,
  musicVolume: 0.35,
  sfxVolume: 0.85,
  graphicsQuality: 'high',
  weaponSkin: 'factory',
  crosshair: { ...DEFAULT_CROSSHAIR },
};

export const RANK_TIERS: RankTierInfo[] = [
  { name: 'Recruit', minRp: 0, nextRp: 100, color: '#9aa6b2' },
  { name: 'Operative', minRp: 100, nextRp: 250, color: '#68c480' },
  { name: 'Specialist', minRp: 250, nextRp: 450, color: '#4dc2f0' },
  { name: 'Vanguard', minRp: 450, nextRp: 700, color: '#6090ff' },
  { name: 'Tactician', minRp: 700, nextRp: 1000, color: '#b07aff' },
  { name: 'Commander', minRp: 1000, nextRp: 1350, color: '#f0a248' },
  { name: 'Apex', minRp: 1350, nextRp: 1800, color: '#ff5e52' },
  { name: 'Sovereign', minRp: 1800, nextRp: 2500, color: '#ffd85c' },
];

export function getRankForRp(rp: number): RankTierInfo {
  let tier = RANK_TIERS[0];
  for (const t of RANK_TIERS) {
    if (rp >= t.minRp) tier = t;
  }
  return tier;
}

export const DEFAULT_PROFILE: PlayerProfile = {
  rp: 120, // Start at Operative tier so players see progression right away
  wins: 0,
  losses: 0,
  kills: 0,
  deaths: 0,
  matchesPlayed: 0,
  history: [],
};

async function storageGet<T>(key: string): Promise<T | null> {
  try {
    if (window.pillowfort?.storage) {
      const saved = await Promise.race([
        window.pillowfort.storage.get<T>(key),
        new Promise<null>((res) => setTimeout(() => res(null), 500)),
      ]);
      if (saved && typeof saved === 'object') return saved;
    } else {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    const cached = memoryStore.get(key) as T | undefined;
    if (cached) return cached;
  }
  return null;
}

async function storageSet<T>(key: string, value: T): Promise<void> {
  memoryStore.set(key, value);
  try {
    if (window.pillowfort?.storage) {
      await window.pillowfort.storage.set(key, value);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Sandboxed iframe fallback already saved in memoryStore
  }
}

export async function loadSettings(): Promise<GameSettings> {
  const saved = await storageGet<Partial<GameSettings>>('opzero_settings');
  if (saved) {
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      crosshair: { ...DEFAULT_CROSSHAIR, ...(saved.crosshair || {}) },
    };
  }
  return { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_CROSSHAIR } };
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  await storageSet('opzero_settings', settings);
}

export async function loadProfile(): Promise<PlayerProfile> {
  const saved = await storageGet<Partial<PlayerProfile>>('opzero_profile');
  if (saved) {
    return {
      ...DEFAULT_PROFILE,
      ...saved,
      history: Array.isArray(saved.history) ? saved.history.slice(0, 12) : [],
    };
  }
  return { ...DEFAULT_PROFILE, history: [] };
}

export async function saveProfile(profile: PlayerProfile): Promise<void> {
  await storageSet('opzero_profile', profile);
}
