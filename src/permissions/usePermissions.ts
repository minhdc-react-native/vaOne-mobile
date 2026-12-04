import { useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api/client';
import { useAuthStore } from '@/store/authStore';
import type { DrawerParamList } from '@/navigation/types';
import {
  canAccessModule,
  hasAnyPermission,
  hasPermission,
  PermissionKey,
  PermissionRequirement,
} from './rules';

interface AppConfiguration {
  auth?: { grantedPolicies?: Record<string, boolean> };
}

/** Giống web authService.getGrantedPolicies: chỉ giữ các quyền = true */
export const fetchGrantedPolicies = async () => {
  const res = await api.get<AppConfiguration>(
    '/api/abp/application-configuration',
  );
  const granted = res?.auth?.grantedPolicies ?? {};
  return Object.fromEntries(
    Object.entries(granted).filter(([, v]) => v === true),
  ) as Record<string, boolean>;
};

export const PERMISSIONS_QUERY_KEY = 'permissions';

/**
 * Tải quyền theo user + ĐVCS đang chọn và lưu vào authStore.
 * Gọi 1 lần ở MainDrawerNavigator. Tự tải lại khi đổi ĐVCS, khi app quay lại
 * foreground (focusManager) và khi dữ liệu cũ hơn 5 phút.
 */
export const usePermissionSync = () => {
  const userId = useAuthStore(s => s.user?.id);
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const setGrantedPolicies = useAuthStore(s => s.setGrantedPolicies);

  const query = useQuery({
    queryKey: [PERMISSIONS_QUERY_KEY, userId, orgId],
    queryFn: fetchGrantedPolicies,
    enabled: !!userId && !!orgId,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (query.data) {
      setGrantedPolicies(query.data, orgId);
    }
  }, [orgId, query.data, setGrantedPolicies]);

  return query;
};

/** Kiểm tra quyền trong component (re-render khi quyền thay đổi) */
export const usePermissions = () => {
  const policies = useAuthStore(s => s.grantedPolicies);
  const loaded = useAuthStore(
    s => !!s.permissionsOrgId && s.permissionsOrgId === s.selectedOrgUnit?.id,
  );

  const can = useCallback(
    (requirement?: PermissionRequirement) =>
      hasPermission(policies, requirement),
    [policies],
  );
  const canAny = useCallback(
    (keys?: PermissionKey[]) => hasAnyPermission(policies, keys),
    [policies],
  );
  const canModule = useCallback(
    (route: keyof DrawerParamList) => canAccessModule(policies, route),
    [policies],
  );

  return { policies, loaded, can, canAny, canModule };
};
