import React, { useState, useEffect, useCallback } from 'react';
import {
  IDbMovie,
  WatchStats,
  WatchStatus,
  STATUS_LABELS,
  filterMoviesByStatus,
  getCachedStats,
  setCachedStats,
  invalidateStatsCache,
} from '../utils/watchTracker';

const API_URL = 'http://localhost:3000/movies';

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg)) {
      return msg.map(String).join('; ');
    }
    if (typeof msg === 'string') {
      return msg;
    }
  }
  return fallback;
}

export const DatabaseMovies: React.FC = () => {
  const [movies, setMovies] = useState<IDbMovie[]>([]);
  const [stats, setStats] = useState<WatchStats | null>(null);
  const [statsSource, setStatsSource] = useState<'cache' | 'network'>('network');
  const [activeFilter, setActiveFilter] = useState<WatchStatus | 'all'>('all');

  const [selectedMovie, setSelectedMovie] = useState<IDbMovie | null>(null);
  const [title, setTitle] = useState('');
  const [rating, setRating] = useState<number>(8);
  const [comment, setComment] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadStats = useCallback(async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cached = getCachedStats();
      if (cached) {
        setStats(cached);
        setStatsSource('cache');
        return;
      }
    }

    try {
      const response = await fetch(`${API_URL}/stats`);
      const data: unknown = await response.json();
      if (response.ok && typeof data === 'object' && data !== null) {
        const freshStats = data as WatchStats;
        setStats(freshStats);
        setCachedStats(freshStats);
        setStatsSource('network');
      }
    } catch {
      // Ошибка сети отобразится при загрузке списка
    }
  }, []);

  const loadMovies = useCallback(async () => {
    try {
      const response = await fetch(API_URL);
      const data: unknown = await response.json();
      if (!response.ok) {
        const msg = extractErrorMessage(data, 'Ошибка загрузки списка');
        setStatusBanner({ type: 'err', text: `HTTP ${response.status}: ${msg}` });
        return;
      }
      if (Array.isArray(data)) {
        setMovies(data as IDbMovie[]);
      }
    } catch {
      setStatusBanner({
        type: 'err',
        text: 'Сервер БД недоступен. Запустите сервер в папке server (npm run start:dev).',
      });
    }
  }, []);

  const refreshAll = useCallback(
    async (invalidate = false) => {
      if (invalidate) {
        invalidateStatsCache();
      }
      await Promise.all([loadMovies(), loadStats(invalidate)]);
    },
    [loadMovies, loadStats],
  );

  useEffect(() => {
    void refreshAll(false);
    const handleDbUpdated = () => {
      void refreshAll(true);
    };
    window.addEventListener('movies-db-updated', handleDbUpdated);
    return () => {
      window.removeEventListener('movies-db-updated', handleDbUpdated);
    };
  }, [refreshAll]);

  const handleGetById = async (id: number) => {
    const response = await fetch(`${API_URL}/${id}`);
    const data: unknown = await response.json();
    if (!response.ok) {
      setStatusBanner({
        type: 'err',
        text: `HTTP ${response.status}: ${extractErrorMessage(data, 'Запись не найдена')}`,
      });
      return;
    }
    const item = data as IDbMovie;
    setSelectedMovie(item);
    setTitle(item.title);
    setRating(item.rating);
    setComment(item.comment);
    setDurationMinutes(item.durationMinutes ?? 120);
    setStatusBanner({ type: 'ok', text: `GET /movies/${id} выполнен успешно` });
  };

  const handleReplacePut = async (id: number) => {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        rating: Number(rating),
        comment,
        durationMinutes: Number(durationMinutes),
      }),
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      setStatusBanner({
        type: 'err',
        text: `HTTP ${response.status}: ${extractErrorMessage(data, 'Ошибка при PUT-обновлении')}`,
      });
      return;
    }
    setStatusBanner({ type: 'ok', text: `PUT /movies/${id}: запись полностью заменена` });
    await refreshAll(true);
  };

  const handlePatchRating = async (movie: IDbMovie) => {
    const nextRating = movie.rating >= 10 ? 1 : movie.rating + 1;
    const response = await fetch(`${API_URL}/${movie.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: nextRating }),
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      setStatusBanner({
        type: 'err',
        text: `HTTP ${response.status}: ${extractErrorMessage(data, 'Ошибка при PATCH-обновлении')}`,
      });
      return;
    }
    setStatusBanner({
      type: 'ok',
      text: `PATCH /movies/${movie.id}: изменён только рейтинг на ${nextRating}`,
    });
    await refreshAll(true);
  };

  const handleStatusChange = async (movie: IDbMovie, nextStatus: WatchStatus) => {
    const response = await fetch(`${API_URL}/${movie.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      setStatusBanner({
        type: 'err',
        text: `HTTP ${response.status}: ${extractErrorMessage(data, 'Ошибка смены статуса')}`,
      });
      return;
    }
    setStatusBanner({
      type: 'ok',
      text: `Статус фильма «${movie.title}» изменён на «${STATUS_LABELS[nextStatus]}»`,
    });
    await refreshAll(true);
  };

  const handleDelete = async (id: number) => {
    const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    const data: unknown = await response.json();
    if (!response.ok) {
      setStatusBanner({
        type: 'err',
        text: `HTTP ${response.status}: ${extractErrorMessage(data, 'Ошибка при удалении')}`,
      });
      return;
    }
    if (selectedMovie?.id === id) {
      setSelectedMovie(null);
    }
    setStatusBanner({ type: 'ok', text: `DELETE /movies/${id}: запись удалена из базы данных` });
    await refreshAll(true);
  };

  const visibleMovies = filterMoviesByStatus(movies, activeFilter);

  return (
    <section
      style={{
        marginTop: '32px',
        padding: '20px',
        borderRadius: '12px',
        background: '#18181b',
        color: '#f4f4f5',
        border: '1px solid #27272a',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <h2 style={{ margin: 0 }}>Трекер просмотра и база данных фильмов</h2>
        {stats && (
          <span style={{ fontSize: '12px', color: '#a1a1aa' }}>
            Статистика: {statsSource === 'cache' ? 'из sessionStorage-кеша' : 'обновлена с сервера'}
          </span>
        )}
      </div>

      {stats && (
        <div
          data-testid="watch-stats-panel"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '10px',
            marginTop: '16px',
            marginBottom: '16px',
          }}
        >
          <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a' }}>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Всего в трекере</div>
            <div data-testid="stat-total" style={{ fontSize: '20px', fontWeight: 'bold' }}>{stats.totalMovies}</div>
          </div>
          <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a' }}>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Просмотрено</div>
            <div data-testid="stat-watched" style={{ fontSize: '20px', fontWeight: 'bold', color: '#4ade80' }}>
              {stats.watchedCount}
            </div>
          </div>
          <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a' }}>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>В планах / Смотрю</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
              {stats.plannedCount} / {stats.watchingCount}
            </div>
          </div>
          <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a' }}>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Время просмотра</div>
            <div data-testid="stat-hours" style={{ fontSize: '18px', fontWeight: 'bold', color: '#38bdf8' }}>
              {stats.totalWatchedHoursFormatted}
            </div>
          </div>
          <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a' }}>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Средний рейтинг</div>
            <div data-testid="stat-avg-rating" style={{ fontSize: '20px', fontWeight: 'bold', color: '#facc15' }}>
              ★ {stats.averageWatchedRating}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {(['all', 'planned', 'watching', 'watched'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveFilter(tab)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: activeFilter === tab ? 'bold' : 'normal',
              background: activeFilter === tab ? '#2563eb' : '#27272a',
              color: '#fff',
            }}
          >
            {tab === 'all' ? 'Все' : STATUS_LABELS[tab]}
          </button>
        ))}
      </div>

      {statusBanner && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderRadius: '8px',
            background: statusBanner.type === 'err' ? '#450a0a' : '#052e16',
            border: `1px solid ${statusBanner.type === 'err' ? '#dc2626' : '#16a34a'}`,
            color: '#fff',
          }}
        >
          {statusBanner.text}
        </div>
      )}

      {selectedMovie && (
        <div style={{ marginBottom: '16px', padding: '12px', background: '#27272a', borderRadius: '8px' }}>
          <div style={{ marginBottom: '10px' }}>
            <strong>Выбрано через GET /movies/{selectedMovie.id}:</strong> {selectedMovie.title} — ★ {selectedMovie.rating}/10 ({selectedMovie.comment})
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Название фильма"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
            />
            <input
              type="number"
              placeholder="Рейтинг (1-10)"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              style={{ width: '110px', padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
            />
            <input
              type="number"
              placeholder="Мин."
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              style={{ width: '90px', padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
            />
            <input
              type="text"
              placeholder="Комментарий"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              style={{ flex: 1, minWidth: '180px', padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
            />
            <button
              type="button"
              onClick={() => void handleReplacePut(selectedMovie.id)}
              style={{ padding: '8px 14px', borderRadius: '6px', background: '#0284c7', color: '#fff', border: 'none', cursor: 'pointer' }}
            >
              Сохранить замену (PUT)
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gap: '10px' }}>
        {visibleMovies.map((m) => (
          <div
            key={m.id}
            data-testid={`db-movie-row-${m.id}`}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '12px',
              background: '#27272a',
              borderRadius: '8px',
            }}
          >
            <div>
              <strong>#{m.id} {m.title}</strong> — ★ {m.rating}/10 ({m.durationMinutes ?? 120} мин.)
              <div style={{ fontSize: '14px', color: '#a1a1aa' }}>{m.comment}</div>
              {m.watchedAt && (
                <div style={{ fontSize: '12px', color: '#4ade80' }}>
                  Просмотрено: {new Date(m.watchedAt).toLocaleDateString('ru-RU')}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                aria-label={`Статус для ${m.title}`}
                value={m.status || 'planned'}
                onChange={(e) => void handleStatusChange(m, e.target.value as WatchStatus)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: '#18181b',
                  color: '#fff',
                  border: '1px solid #52525b',
                  cursor: 'pointer',
                }}
              >
                <option value="planned">Буду смотреть</option>
                <option value="watching">Смотрю</option>
                <option value="watched">Просмотрено</option>
              </select>
              <button
                type="button"
                onClick={() => void handleGetById(m.id)}
                style={{ padding: '6px 10px', borderRadius: '6px', background: '#52525b', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                Выбрать (GET :id)
              </button>
              <button
                type="button"
                onClick={() => void handlePatchRating(m)}
                style={{ padding: '6px 10px', borderRadius: '6px', background: '#7c3aed', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                Рейтинг +1 (PATCH)
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(m.id)}
                style={{ padding: '6px 10px', borderRadius: '6px', background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
