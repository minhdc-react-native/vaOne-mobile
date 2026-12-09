import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { zustandStorage } from './storage';

interface ReportState {
  /** Báo cáo yêu thích (mã web), web: appStore.favoriteIds */
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export const useReportStore = create<ReportState>()(
  persist(
    set => ({
      favorites: [],
      toggleFavorite: id =>
        set(s => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter(x => x !== id)
            : [...s.favorites, id],
        })),
    }),
    { name: STORAGE_KEYS.REPORTS, storage: zustandStorage },
  ),
);
