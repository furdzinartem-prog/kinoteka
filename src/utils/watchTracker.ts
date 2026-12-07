export type WatchStatus = 'planned' | 'watching' | 'watched';

export interface IDbMovie {
  id: number;
  title: string;
  rating: number;
  comment: string;
  status: WatchStatus;
  durationMinutes: number;
  watchedAt: string | null;
}

export interface WatchStats {
  totalMovies: number;
  plannedCount: number;
  watchingCount: number;
  watchedCount: number;
  totalWatchedMinutes: number;
  totalWatchedHoursFormatted: string;
  averageWatchedRating: number;
  lastWatchedAt: string | null;
}

const STATS_CACHE_KEY = 'kinoteka_watch_stats_cache';
const CACHE_TTL_MS = 60_000;

interface CachedStatsEntry {
  timestamp: number;
  data: WatchStats;
}

const memoryFallbackStorage = new Map<string, string>();

function readStorage(key: string): string | null {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return window.sessionStorage.getItem(key);
  }
  return memoryFallbackStorage.get(key) ?? null;
}

function writeStorage(key: string, value: string): void {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.setItem(key, value);
    return;
  }
  memoryFallbackStorage.set(key, value);
}

function removeStorage(key: string): void {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.removeItem(key);
    return;
  }
  memoryFallbackStorage.delete(key);
}

export const STATUS_LABELS: Record<WatchStatus, string> = {
  planned: 'Буду смотреть',
  watching: 'Смотрю',
  watched: 'Просмотрено',
};

export function formatMinutesToHours(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return `${hours} ч ${minutes} мин`;
}

export function filterMoviesByStatus(
  movies: IDbMovie[],
  filter: WatchStatus | 'all',
): IDbMovie[] {
  if (filter === 'all') return movies;
  return movies.filter((m) => m.status === filter);
}

export function getCachedStats(now = Date.now()): WatchStats | null {
  try {
    const raw = readStorage(STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedStatsEntry;
    if (!parsed || typeof parsed.timestamp !== 'number' || !parsed.data) {
      return null;
    }
    if (now - parsed.timestamp > CACHE_TTL_MS) {
      removeStorage(STATS_CACHE_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function setCachedStats(data: WatchStats, now = Date.now()): void {
  try {
    const entry: CachedStatsEntry = { timestamp: now, data };
    writeStorage(STATS_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Игнорируем переполнение хранилища
  }
}

export function invalidateStatsCache(): void {
  try {
    removeStorage(STATS_CACHE_KEY);
  } catch {
    // Игнорируем ошибки хранилища
  }
}
