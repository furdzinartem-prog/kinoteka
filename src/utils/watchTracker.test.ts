import {
  formatMinutesToHours,
  filterMoviesByStatus,
  getCachedStats,
  setCachedStats,
  invalidateStatsCache,
  IDbMovie,
  WatchStats,
} from './watchTracker';

describe('watchTracker utilities & cache (Unit)', () => {
  beforeEach(() => {
    invalidateStatsCache();
  });

  test('formatMinutesToHours: переводит минуты в часы и минуты', () => {
    expect(formatMinutesToHours(169)).toBe('2 ч 49 мин');
    expect(formatMinutesToHours(60)).toBe('1 ч 0 мин');
    expect(formatMinutesToHours(0)).toBe('0 ч 0 мин');
  });

  test('filterMoviesByStatus: фильтрует фильмы по выбранному статусу', () => {
    const list: IDbMovie[] = [
      { id: 1, title: 'A', rating: 9, comment: 'ok', status: 'watched', durationMinutes: 120, watchedAt: '2026-12-01' },
      { id: 2, title: 'B', rating: 8, comment: 'ok', status: 'planned', durationMinutes: 100, watchedAt: null },
    ];

    expect(filterMoviesByStatus(list, 'all')).toHaveLength(2);
    expect(filterMoviesByStatus(list, 'watched').map((m) => m.id)).toEqual([1]);
    expect(filterMoviesByStatus(list, 'planned').map((m) => m.id)).toEqual([2]);
  });

  test('кеш статистики: сохраняет, читает до истечения TTL, протухает и инвалидируется', () => {
    const stats: WatchStats = {
      totalMovies: 2,
      plannedCount: 1,
      watchingCount: 0,
      watchedCount: 1,
      totalWatchedMinutes: 120,
      totalWatchedHoursFormatted: '2 ч 0 мин',
      averageWatchedRating: 9,
      lastWatchedAt: '2026-12-01T00:00:00.000Z',
    };

    const t0 = 1_000_000;
    setCachedStats(stats, t0);

    expect(getCachedStats(t0 + 10_000)).toEqual(stats);
    expect(getCachedStats(t0 + 61_000)).toBeNull();

    setCachedStats(stats, t0);
    invalidateStatsCache();
    expect(getCachedStats(t0 + 1_000)).toBeNull();
  });
});
