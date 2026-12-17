import { AUTH_CONFIG } from '@/config/env';
import i18n from '@/i18n';
import { useAuthStore } from '@/store/authStore';
import type {
  FindTenantResult,
  LoginPayload,
  LoginResult,
  TokenResponse,
  User,
} from '@/types/auth';
import { api, ApiError, toTokenState } from './api/client';
import { queryClient } from './queryClient';

/**
 * Luồng đăng nhập giống web vaOnline2026 (src/api/services/auth.service.ts):
 * 1. MST -> tenantId qua /api/abp/multi-tenancy/tenants/by-name/{MST}
 * 2. POST /connect/token (grant_type=password) kèm header __tenant
 * 3. GET /api/account/my-profile
 */
export const authService = {
  async findTenant(taxCode: string) {
    const res = await api.get<FindTenantResult>(
      `/api/abp/multi-tenancy/tenants/by-name/${encodeURIComponent(taxCode)}`,
      { skipAuth: true },
    );
    if (!res?.success || !res.tenantId) {
      throw new ApiError(i18n.t('login.errors.taxCodeNotFound'), 404);
    }
    if (res.isActive === false) {
      throw new ApiError(i18n.t('login.errors.tenantInactive'), 403);
    }
    return { id: res.tenantId, name: res.name ?? taxCode };
  },

  async login(payload: LoginPayload): Promise<LoginResult> {
    const taxCode = payload.taxCode.trim();
    const tenant = await authService.findTenant(taxCode);

    const tokenRes = await api.post<TokenResponse>(
      '/connect/token',
      undefined,
      {
        skipAuth: true,
        headers: { __tenant: tenant.id },
        form: {
          client_id: AUTH_CONFIG.CLIENT_ID,
          client_secret: AUTH_CONFIG.CLIENT_SECRET,
          grant_type: 'password',
          username: payload.username.trim(),
          password: payload.password,
          scope: AUTH_CONFIG.SCOPE,
        },
      },
    );
    const token = toTokenState(tokenRes, tenant.id);

    // Token chưa lưu vào store -> gắn header thủ công
    const user = await api.get<User>('/api/account/my-profile', {
      skipAuth: true,
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        __tenant: tenant.id,
      },
    });

    return {
      token,
      user,
      tenant: { id: tenant.id, taxCode, name: tenant.name },
    };
  },

  /** Nguồn web: authService.changePassword. Thành công thì phải đăng nhập lại (giống web) */
  changePassword(currentPassword: string, newPassword: string) {
    return api.post<void>('/api/account/my-profile/change-password', {
      currentPassword,
      newPassword,
    });
  },

  /** Luôn xoá phiên phía app, kể cả khi API logout lỗi (giống web) */
  async logout() {
    try {
      await api.get('/api/account/logout', { timeout: 5000 });
    } catch {}
    useAuthStore.getState().logout();
    queryClient.clear();
  },
};
