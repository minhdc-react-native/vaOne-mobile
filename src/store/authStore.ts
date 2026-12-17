import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import type { Org, OrgUnit, Tenant, TokenState, User } from '@/types/auth';
import { secureAuthStorage } from './storage';

/**
 * Phiên đăng nhập — giống features/store/authStore.ts của web:
 * token (theo tenant) -> chọn công ty -> chọn đơn vị cơ sở.
 */
interface AuthState {
  token: TokenState | null;
  user: User | null;
  tenant: Tenant | null;
  selectedOrg: Org | null;
  selectedOrgUnit: OrgUnit | null;
  /** ĐVCS dùng gần nhất (giữ cả khi đổi đơn vị / đăng xuất) -> chọn sẵn ở màn chọn đơn vị */
  lastOrgUnitId: string | null;
  rememberedTaxCode: string;
  rememberedUsername: string;
  /** auth.grantedPolicies từ /api/abp/application-configuration */
  grantedPolicies: Record<string, boolean>;
  /** ĐVCS mà grantedPolicies đang áp dụng (null = chưa tải) */
  permissionsOrgId: string | null;
  setSession: (p: { token: TokenState; user: User; tenant: Tenant }) => void;
  setToken: (token: TokenState) => void;
  setSelectedOrg: (org: Org | null) => void;
  setSelectedOrgUnit: (orgUnit: OrgUnit | null) => void;
  setRemembered: (taxCode: string, username: string) => void;
  setGrantedPolicies: (
    policies: Record<string, boolean>,
    orgId: string | null,
  ) => void;
  logout: () => void;
}

const EMPTY_SESSION = {
  token: null,
  user: null,
  tenant: null,
  selectedOrg: null,
  selectedOrgUnit: null,
  grantedPolicies: {} as Record<string, boolean>,
  permissionsOrgId: null as string | null,
};

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      ...EMPTY_SESSION,
      lastOrgUnitId: null,
      rememberedTaxCode: '',
      rememberedUsername: '',
      setSession: ({ token, user, tenant }) =>
        set({
          token,
          user,
          tenant,
          selectedOrg: null,
          selectedOrgUnit: null,
          grantedPolicies: {},
          permissionsOrgId: null,
        }),
      setToken: token => set({ token }),
      setSelectedOrg: selectedOrg => set({ selectedOrg }),
      setSelectedOrgUnit: selectedOrgUnit =>
        set(
          selectedOrgUnit
            ? { selectedOrgUnit, lastOrgUnitId: selectedOrgUnit.id }
            : { selectedOrgUnit },
        ),
      setRemembered: (rememberedTaxCode, rememberedUsername) =>
        set({ rememberedTaxCode, rememberedUsername }),
      setGrantedPolicies: (grantedPolicies, permissionsOrgId) =>
        set({ grantedPolicies, permissionsOrgId }),
      logout: () => set(EMPTY_SESSION),
    }),
    {
      name: STORAGE_KEYS.AUTH,
      // token -> Keychain / Keystore, phần còn lại -> AsyncStorage
      storage: secureAuthStorage,
      version: 2,
      // Dữ liệu phiên bản cũ (mock token) không dùng được -> bỏ, giữ phần ghi nhớ
      migrate: (persisted: any) => ({
        rememberedTaxCode: persisted?.rememberedTaxCode ?? '',
        rememberedUsername: persisted?.rememberedUsername ?? '',
      }),
      partialize: s => ({
        token: s.token,
        user: s.user,
        tenant: s.tenant,
        selectedOrg: s.selectedOrg,
        selectedOrgUnit: s.selectedOrgUnit,
        lastOrgUnitId: s.lastOrgUnitId,
        // Lưu lại để mở app là có menu ngay, sau đó tải lại từ server
        grantedPolicies: s.grantedPolicies,
        permissionsOrgId: s.permissionsOrgId,
        rememberedTaxCode: s.rememberedTaxCode,
        rememberedUsername: s.rememberedUsername,
      }),
    },
  ),
);

export const selectIsLoggedIn = (s: AuthState) => !!s.token && !!s.user;
export const selectHasOrgUnit = (s: AuthState) => !!s.selectedOrgUnit;
