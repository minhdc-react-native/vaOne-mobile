import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useParamSystemStore } from '@/store/paramSystemStore';
import { mapSystemParams } from '@/utils/numberFormat';
import { api } from './api/client';

/** Giống web: src/api/services/tenantSetting.service.ts (server trả toàn chuỗi) */
export type TenantSettings = Record<string, string>;

export const tenantSettingService = {
  getTenantSettings: () => api.get<TenantSettings>('/api/app/tenant-setting'),
};

/**
 * Tải tham số hệ thống (định dạng số) và lưu vào paramSystemStore.
 * Gọi 1 lần ở MainDrawerNavigator (giống web AppBootstrapService.backgroundInitialize).
 * Lỗi thì giữ cấu hình đang có (cấu hình đã lưu hoặc mặc định).
 */
export const useParamSystemSync = () => {
  const tenantId = useAuthStore(s => s.tenant?.id ?? null);
  const storedTenant = useParamSystemStore(s => s.tenantId);
  const setParams = useParamSystemStore(s => s.setParams);
  const reset = useParamSystemStore(s => s.reset);

  // Đổi tenant -> bỏ cấu hình của tenant cũ trong lúc chờ tải
  useEffect(() => {
    if (tenantId && storedTenant && storedTenant !== tenantId) {
      reset();
    }
  }, [tenantId, storedTenant, reset]);

  const query = useQuery({
    queryKey: ['tenant-setting', tenantId],
    queryFn: tenantSettingService.getTenantSettings,
    enabled: !!tenantId,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (query.data) {
      setParams(mapSystemParams(query.data), tenantId);
    }
  }, [query.data, setParams, tenantId]);

  return query;
};
