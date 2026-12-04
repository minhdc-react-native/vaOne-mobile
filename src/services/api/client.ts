import { AUTH_CONFIG, ENV } from '@/config/env';
import { useAuthStore } from '@/store/authStore';
import i18n from '@/i18n';
import type { TokenResponse, TokenState } from '@/types/auth';

/**
 * HTTP client mỏng dựa trên `fetch` có sẵn của React Native (không cần axios).
 * Hành vi giống axiosClient của web vaOnline2026:
 * - Gắn Bearer token, `__tenant`, `__orgId`, Accept-Language, X-Requested-With
 * - Tự làm mới token trước khi hết hạn; gặp 401 thì refresh 1 lần rồi gọi lại
 * - Refresh thất bại -> đăng xuất
 * - Đọc thông báo lỗi chuẩn ABP (error.message / validationErrors / error_description)
 */

export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  query?: Query;
  body?: unknown;
  /** Gửi dạng application/x-www-form-urlencoded (dùng cho /connect/token) */
  form?: Record<string, string>;
  headers?: Record<string, string>;
  timeout?: number;
  /** Không tự gắn token / refresh / xử lý 401 (API đăng nhập, công khai) */
  skipAuth?: boolean;
}

const buildUrl = (path: string, query?: Query) => {
  const url = path.startsWith('http') ? path : `${ENV.API_BASE_URL}${path}`;
  if (!query) {
    return url;
  }
  const qs = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(
      ([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
    )
    .join('&');
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
};

/** URLSearchParams của RN chưa đầy đủ -> tự encode */
const encodeForm = (form: Record<string, string>) =>
  Object.entries(form)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

const safeJson = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/** Lấy thông báo lỗi giống `notificationError` của web */
const extractMessage = (status: number, data: any): string => {
  const validation = data?.error?.validationErrors
    ?.map((x: any) => x?.message)
    .filter(Boolean)
    .join('\n');
  const apiMessage =
    validation ||
    data?.error?.message ||
    data?.message ||
    data?.error_description;
  if (apiMessage) {
    return apiMessage;
  }
  const key = `errors.http${status}`;
  return i18n.exists(key)
    ? i18n.t(key)
    : i18n.t('errors.unknown', { status: status || '' });
};

async function rawRequest<T>(
  path: string,
  opts: RequestOptions,
  token: TokenState | null,
): Promise<T> {
  const {
    query,
    body,
    form,
    headers,
    timeout = ENV.API_TIMEOUT,
    skipAuth,
    ...rest
  } = opts;
  if (skipAuth) {
    token = null;
  }
  const orgUnitId = useAuthStore.getState().selectedOrgUnit?.id;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': form
      ? 'application/x-www-form-urlencoded'
      : 'application/json',
    'Accept-Language': i18n.language || 'vi',
    // ABP: thiếu header này thì request chưa xác thực bị 302 thay vì 401
    'X-Requested-With': 'XMLHttpRequest',
    ...(token?.accessToken
      ? { Authorization: `Bearer ${token.accessToken}` }
      : {}),
    ...(token?.tenantId ? { __tenant: token.tenantId } : {}),
    ...(orgUnitId ? { __orgId: orgUnitId } : {}),
    ...headers,
  };

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      ...rest,
      /**
       * KHÔNG gửi cookie (giống web gọi API khác domain).
       * XHR của RN mặc định withCredentials = true nên cookie antiforgery mà ABP set
       * ở /api/abp/application-configuration sẽ bị gửi kèm -> ABP bắt kiểm tra XSRF
       * cho POST/PUT/DELETE và trả 400 rỗng. App đã xác thực bằng Bearer token.
       */
      credentials: 'omit',
      signal: controller.signal,
      headers: finalHeaders,
      body: form
        ? encodeForm(form)
        : body === undefined
        ? undefined
        : JSON.stringify(body),
    });
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new ApiError(i18n.t('errors.timeout'), 0);
    }
    throw new ApiError(i18n.t('errors.network'), 0);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  const data = text ? safeJson(text) : undefined;
  if (!res.ok) {
    if (__DEV__) {
      console.warn(
        `[api] ${opts.method ?? 'GET'} ${path} -> ${res.status}`,
        data ?? '(empty body)',
      );
    }
    throw new ApiError(extractMessage(res.status, data), res.status, data);
  }
  return data as T;
}

// ─── Token ────────────────────────────────────────────────────────────────

let refreshTask: Promise<string> | null = null;

const isExpiringSoon = (token: TokenState) =>
  Date.now() >= token.expiresAt - AUTH_CONFIG.REFRESH_BUFFER_SECONDS * 1000;

export const toTokenState = (
  res: TokenResponse,
  tenantId: string,
  prevRefreshToken: string | null = null,
): TokenState => ({
  tenantId,
  accessToken: res.access_token,
  refreshToken: res.refresh_token ?? prevRefreshToken,
  expiresAt: Date.now() + res.expires_in * 1000,
});

/**
 * Làm mới access token (gộp các lời gọi đồng thời thành 1 request).
 * Server từ chối refresh token (400/401) -> đăng xuất.
 * Lỗi mạng -> giữ phiên, ném lỗi cho nơi gọi.
 */
export function refreshAccessToken(): Promise<string> {
  if (refreshTask) {
    return refreshTask;
  }
  refreshTask = (async () => {
    const current = useAuthStore.getState().token;
    if (!current?.refreshToken) {
      useAuthStore.getState().logout();
      throw new ApiError(i18n.t('errors.sessionExpired'), 401);
    }
    try {
      const res = await rawRequest<TokenResponse>(
        '/connect/token',
        {
          method: 'POST',
          form: {
            client_id: AUTH_CONFIG.CLIENT_ID,
            client_secret: AUTH_CONFIG.CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: current.refreshToken,
            scope: AUTH_CONFIG.SCOPE,
          },
        },
        // Chỉ gửi __tenant, không gửi Bearer cũ
        { ...current, accessToken: '' },
      );
      // Phiên đã đổi trong lúc chờ (đăng xuất / đăng nhập user khác) -> bỏ kết quả
      if (useAuthStore.getState().token !== current) {
        throw new ApiError(i18n.t('errors.sessionExpired'), 401);
      }
      const next = toTokenState(res, current.tenantId, current.refreshToken);
      useAuthStore.getState().setToken(next);
      return next.accessToken;
    } catch (e) {
      if (
        e instanceof ApiError &&
        (e.status === 400 || e.status === 401) &&
        useAuthStore.getState().token === current
      ) {
        useAuthStore.getState().logout();
        throw new ApiError(i18n.t('errors.sessionExpired'), 401, e.data);
      }
      throw e;
    }
  })().finally(() => {
    refreshTask = null;
  });
  return refreshTask;
}

/** Đảm bảo token còn hạn (dùng trước mỗi request và lúc mở app) */
export async function ensureValidToken(): Promise<void> {
  const token = useAuthStore.getState().token;
  if (token && isExpiringSoon(token)) {
    await refreshAccessToken();
  }
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (opts.skipAuth) {
    return rawRequest<T>(path, opts, null);
  }
  await ensureValidToken();
  try {
    return await rawRequest<T>(path, opts, useAuthStore.getState().token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) {
      throw e;
    }
    // 401: refresh 1 lần rồi gọi lại
    await refreshAccessToken();
    return rawRequest<T>(path, opts, useAuthStore.getState().token);
  }
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T>(path: string, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'DELETE' }),
};
