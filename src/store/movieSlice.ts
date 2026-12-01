import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IMovie } from '../types';

interface MovieState {
  favorites: IMovie[];
  contentType: string;
}

const STORAGE_KEY = 'kinoteka_favorites';

function loadFavoritesFromStorage(): IMovie[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as IMovie[]) : [];
  } catch {
    return [];
  }
}

function saveFavoritesToStorage(favorites: IMovie[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    // Игнорируем ошибки хранилища
  }
}

const initialState: MovieState = {
  favorites: loadFavoritesFromStorage(),
  contentType: 'TOP_POPULAR_ALL',
};

const movieSlice = createSlice({
  name: 'movies',
  initialState,
  reducers: {
    toggleFavorite: (state, action: PayloadAction<IMovie>) => {
      const exists = state.favorites.some(movie => movie.id === action.payload.id);
      if (exists) {
        state.favorites = state.favorites.filter(movie => movie.id !== action.payload.id);
      } else {
        state.favorites.push(action.payload);
      }
      saveFavoritesToStorage(state.favorites);
    },
    setContentType: (state, action: PayloadAction<string>) => {
      state.contentType = action.payload;
    },
  },
});

export const { toggleFavorite, setContentType } = movieSlice.actions;
export default movieSlice.reducer;
