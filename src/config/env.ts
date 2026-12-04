/**
 * Cấu hình môi trường. Có thể thay bằng react-native-config khi cần nhiều môi trường.
 */
export const ENV = {
  API_BASE_URL: 'http://10.8.0.146:30334',
  API_TIMEOUT: 30000,
};

/**
 * OpenIddict (ABP) — giống web vaOnline2026 (src/api/services/auth.service.ts).
 * TODO: nên tạo client riêng cho mobile (VD: VaOneApi_App, public client không secret)
 * trên server để không nhúng client_secret của web vào app.
 */
export const AUTH_CONFIG = {
  CLIENT_ID: 'VaOneApi_Web',
  CLIENT_SECRET: '1q2w3e*',
  SCOPE: 'VaOneApi offline_access',
  /** Làm mới token trước khi hết hạn (giây) — giống web */
  REFRESH_BUFFER_SECONDS: 120,
};
