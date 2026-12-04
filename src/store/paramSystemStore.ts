import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { DEFAULT_PARAM_SYSTEM, ParamSystem } from '@/utils/numberFormat';
import { zustandStorage } from './storage';

interface ParamSystemState {
  /** Tham số định dạng số của tenant (web: appStore.paramSystem) */
  params: ParamSystem;
  /** Tenant của cấu hình đang lưu — đổi tenant thì không dùng cấu hình cũ */
  tenantId: string | null;
  setParams: (params: ParamSystem, tenantId: string | null) => void;
  reset: () => void;
}

/**
 * Lưu vào máy để lần mở app sau hiển thị ngay đúng định dạng,
 * trong lúc chờ tải lại `tenant-setting`.
 */
export const useParamSystemStore = create<ParamSystemState>()(
  persist(
    set => ({
      params: DEFAULT_PARAM_SYSTEM,
      tenantId: null,
      setParams: (params, tenantId) => set({ params, tenantId }),
      reset: () => set({ params: DEFAULT_PARAM_SYSTEM, tenantId: null }),
    }),
    { name: STORAGE_KEYS.PARAM_SYSTEM, storage: zustandStorage },
  ),
);
