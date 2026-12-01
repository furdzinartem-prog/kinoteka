import { useState } from 'react';
import { IMovie } from '../types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleFavorite } from '../store/movieSlice';

interface MovieCardProps {
  movie: IMovie;
  onClick: (id: number) => void;
}

const API_URL = 'http://localhost:3000/movies';

function MovieCard({ movie, onClick }: MovieCardProps) {
  const dispatch = useAppDispatch();
  const isFavorite = useAppSelector(state =>
    state.movies.favorites.some(fav => fav.id === movie.id)
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [rating, setRating] = useState<number>(8);
  const [comment, setComment] = useState('');
  const [errorText, setErrorText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const removeFromDbByTitle = async (title: string) => {
    try {
      const response = await fetch(API_URL);
      const data: unknown = await response.json();
      if (Array.isArray(data)) {
        const matches = (data as Array<{ id: number; title: string }>).filter(
          item => item.title === title
        );
        await Promise.all(
          matches.map(item => fetch(`${API_URL}/${item.id}`, { method: 'DELETE' }))
        );
        window.dispatchEvent(new Event('movies-db-updated'));
      }
    } catch {
      // Игнорируем сетевую ошибку при удалении из БД
    }
  };

  const handleFavorite = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isFavorite) {
      dispatch(toggleFavorite(movie));
      setIsFormOpen(false);
      void removeFromDbByTitle(movie.title);
      return;
    }
    setErrorText('');
    setIsFormOpen(prev => !prev);
  };

  const handleSaveToDb = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setErrorText('');
    setIsSaving(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: movie.title,
          rating: Number(rating),
          comment: comment.trim() || 'Без комментария',
        }),
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        if (typeof data === 'object' && data !== null && 'message' in data) {
          const msg = (data as { message: unknown }).message;
          setErrorText(Array.isArray(msg) ? msg.join('; ') : String(msg));
        } else {
          setErrorText(`Ошибка HTTP ${response.status}`);
        }
        return;
      }

      dispatch(toggleFavorite(movie));
      setIsFormOpen(false);
      setComment('');
      setRating(8);
      window.dispatchEvent(new Event('movies-db-updated'));
    } catch {
      setErrorText('Сервер БД недоступен');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="movie-card"
      onClick={() => onClick(movie.id)}
      style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}
    >
      <img
        src={movie.poster}
        alt={movie.title}
        className="movie-poster"
        style={{ width: '100%', borderRadius: '8px', objectFit: 'cover' }}
      />
      <h3 className="movie-title" style={{ fontSize: '16px', margin: '0', flexGrow: 1 }}>
        {movie.title}
      </h3>

      {isFormOpen && (
        <form
          onSubmit={handleSaveToDb}
          onClick={e => e.stopPropagation()}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px',
            borderRadius: '6px',
            background: '#27272a',
            border: '1px solid #3f3f46',
          }}
        >
          <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
            Оценка и отзыв для «{movie.title}»
          </div>
          <input
            type="number"
            min={1}
            max={10}
            value={rating}
            onChange={e => setRating(Number(e.target.value))}
            placeholder="Оценка (1-10)"
            style={{
              padding: '6px 8px',
              borderRadius: '4px',
              border: '1px solid #52525b',
              background: '#18181b',
              color: '#fff',
            }}
          />
          <input
            type="text"
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Комментарий к фильму"
            style={{
              padding: '6px 8px',
              borderRadius: '4px',
              border: '1px solid #52525b',
              background: '#18181b',
              color: '#fff',
            }}
          />
          {errorText && (
            <div style={{ fontSize: '12px', color: '#f87171' }}>{errorText}</div>
          )}
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="submit"
              disabled={isSaving}
              style={{
                flex: 1,
                padding: '6px 8px',
                borderRadius: '4px',
                border: 'none',
                background: '#2563eb',
                color: '#fff',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              {isSaving ? 'Сохранение...' : 'Сохранить'}
            </button>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setIsFormOpen(false);
              }}
              style={{
                padding: '6px 8px',
                borderRadius: '4px',
                border: 'none',
                background: '#52525b',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      <button
        onClick={handleFavorite}
        style={{
          padding: '8px 12px',
          borderRadius: '5px',
          border: 'none',
          background: isFavorite ? '#ffcc00' : '#444',
          color: isFavorite ? '#000' : '#fff',
          cursor: 'pointer',
          fontWeight: 'bold',
          width: '100%',
          marginTop: 'auto',
        }}
      >
        {isFavorite ? '★ В избранном' : '☆ В избранное'}
      </button>
    </div>
  );
}

export default MovieCard;
