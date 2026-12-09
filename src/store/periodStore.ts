import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { zustandStorage } from './storage';

interface PeriodState {
  /** Năm làm việc dùng chung cho toàn app (chọn ở sidebar) */
  year: number;
  setYear: (year: number) => void;
}

/**
 * Năm mặc định là năm hiện tại; lưu lại để lần mở app sau giữ nguyên lựa chọn.
 */
export const usePeriodStore = create<PeriodState>()(
  persist(
    set => ({
      year: new Date().getFullYear(),
      setYear: year => set({ year }),
    }),
    { name: STORAGE_KEYS.PERIOD, storage: zustandStorage },
  ),
);

/** Năm đang chọn (dùng selector, không destructure store) */
export const useSelectedYear = () => usePeriodStore(s => s.year);
