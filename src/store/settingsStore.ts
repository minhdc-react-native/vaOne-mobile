import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import i18n, { AppLanguage, getDeviceLanguage } from '@/i18n';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { zustandStorage } from './storage';

interface SettingsState {
  language: AppLanguage | null;
  setLanguage: (lang: AppLanguage) => void;
  /** Áp dụng ngôn ngữ đã lưu (hoặc ngôn ngữ thiết bị) cho i18n */
  applyLanguage: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      language: null,
      setLanguage: lang => {
        set({ language: lang });
        i18n.changeLanguage(lang);
      },
      applyLanguage: async () => {
        const lang = get().language ?? getDeviceLanguage();
        await i18n.changeLanguage(lang);
      },
    }),
    {
      name: STORAGE_KEYS.SETTINGS,
      storage: zustandStorage,
      partialize: s => ({ language: s.language }),
    },
  ),
);
