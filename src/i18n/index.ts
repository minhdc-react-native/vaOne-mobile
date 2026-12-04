import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import vi from './locales/vi.json';
import en from './locales/en.json';

export const SUPPORTED_LANGUAGES = ['vi', 'en'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: AppLanguage = 'vi';

/** Ngôn ngữ của thiết bị nếu được hỗ trợ, ngược lại dùng tiếng Việt */
export const getDeviceLanguage = (): AppLanguage => {
  let code = '';
  try {
    // Hermes hỗ trợ Intl -> không cần thư viện native react-native-localize
    code = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0];
  } catch {}
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code ?? '')
    ? (code as AppLanguage)
    : DEFAULT_LANGUAGE;
};

i18n.use(initReactI18next).init({
  resources: {
    vi: { translation: vi },
    en: { translation: en },
  },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
