import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { zustandStorage } from './storage';

/** Tự khóa sau khi app ở nền quá số giây này (0 = ngay lập tức) */
export const LOCK_TIMEOUT_OPTIONS = [0, 30, 60, 300] as const;
export type LockTimeout = (typeof LOCK_TIMEOUT_OPTIONS)[number];

/**
 * Cách mở khóa, chỉ dùng 1 trong 2:
 * - `biometric`: Face ID / vân tay đang đăng ký trên máy (BIOMETRY_CURRENT_SET)
 * - `pin`: mã PIN riêng của app (`services/appPin.ts`), chỉ dùng khi tắt sinh trắc học
 */
export type LockMethod = 'biometric' | 'pin';

interface SecurityState {
  /** Đang bật khóa ứng dụng */
  lockEnabled: boolean;
  lockMethod: LockMethod;
  lockTimeout: LockTimeout;
  /** User đã đặt mã PIN (mã giữ qua đăng xuất; user khác đăng nhập thì xóa) */
  pinOwner: string | null;
  /** Đang khóa (không lưu: mở app lại luôn tính từ cấu hình) */
  locked: boolean;
  /** Đang hiện hộp thoại xác thực của hệ điều hành (app chuyển inactive, không được tính là ra nền) */
  authenticating: boolean;
  /** Bật khóa bằng `method`, hoặc tắt khóa (`enabled = false`) */
  setLockEnabled: (enabled: boolean, method?: LockMethod) => void;
  setLockTimeout: (timeout: LockTimeout) => void;
  setPinOwner: (userId: string | null) => void;
  setAuthenticating: (value: boolean) => void;
  lock: () => void;
  unlock: () => void;
}

export const useSecurityStore = create<SecurityState>()(
  persist(
    set => ({
      lockEnabled: false,
      lockMethod: 'biometric',
      lockTimeout: 60,
      pinOwner: null,
      locked: false,
      authenticating: false,
      setLockEnabled: (lockEnabled, method) =>
        set(s =>
          lockEnabled
            ? { lockEnabled, lockMethod: method ?? s.lockMethod }
            : { lockEnabled, locked: false },
        ),
      setLockTimeout: lockTimeout => set({ lockTimeout }),
      setPinOwner: pinOwner => set({ pinOwner }),
      setAuthenticating: authenticating => set({ authenticating }),
      lock: () => set(s => (s.lockEnabled ? { locked: true } : s)),
      unlock: () => set({ locked: false }),
    }),
    {
      name: STORAGE_KEYS.SECURITY,
      storage: zustandStorage,
      partialize: s => ({
        lockEnabled: s.lockEnabled,
        lockMethod: s.lockMethod,
        lockTimeout: s.lockTimeout,
        pinOwner: s.pinOwner,
      }),
    },
  ),
);
