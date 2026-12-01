import React, { useState, useEffect, useCallback } from 'react';

interface IDbMovie {
  id: number;
  title: string;
  rating: number;
  comment: string;
}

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
  const [selectedMovie, setSelectedMovie] = useState<IDbMovie | null>(null);
  const [title, setTitle] = useState('');
  const [rating, setRating] = useState<number>(8);
  const [comment, setComment] = useState('');
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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

  useEffect(() => {
    void loadMovies();
    const handleDbUpdated = () => {
      void loadMovies();
    };
    window.addEventListener('movies-db-updated', handleDbUpdated);
    return () => {
      window.removeEventListener('movies-db-updated', handleDbUpdated);
    };
  }, [loadMovies]);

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
    setStatusBanner({ type: 'ok', text: `GET /movies/${id} выполнен успешно` });
  };

  const handleReplacePut = async (id: number) => {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, rating: Number(rating), comment }),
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
    await loadMovies();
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
    await loadMovies();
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
    await loadMovies();
  };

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
      <h2 style={{ marginTop: 0 }}>База данных фильмов</h2>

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
              style={{ width: '120px', padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff' }}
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
        {movies.map((m) => (
          <div
            key={m.id}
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
              <strong>#{m.id} {m.title}</strong> — ★ {m.rating}/10
              <div style={{ fontSize: '14px', color: '#a1a1aa' }}>{m.comment}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
