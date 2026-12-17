import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { zustandStorage } from './storage';

/** Tự khóa sau khi app ở nền quá số giây này (0 = ngay lập tức) */
export const LOCK_TIMEOUT_OPTIONS = [0, 30, 60, 300] as const;
export type LockTimeout = (typeof LOCK_TIMEOUT_OPTIONS)[number];

interface SecurityState {
  /** Khóa ứng dụng bằng sinh trắc học / mật mã máy */
  lockEnabled: boolean;
  lockTimeout: LockTimeout;
  /** Đang khóa (không lưu: mở app lại luôn tính từ cấu hình) */
  locked: boolean;
  /** Đang hiện hộp thoại xác thực của hệ điều hành (app chuyển inactive, không được tính là ra nền) */
  authenticating: boolean;
  setLockEnabled: (enabled: boolean) => void;
  setLockTimeout: (timeout: LockTimeout) => void;
  setAuthenticating: (value: boolean) => void;
  lock: () => void;
  unlock: () => void;
}

export const useSecurityStore = create<SecurityState>()(
  persist(
    set => ({
      lockEnabled: false,
      lockTimeout: 60,
      locked: false,
      authenticating: false,
      setLockEnabled: lockEnabled =>
        set(lockEnabled ? { lockEnabled } : { lockEnabled, locked: false }),
      setLockTimeout: lockTimeout => set({ lockTimeout }),
      setAuthenticating: authenticating => set({ authenticating }),
      lock: () => set(s => (s.lockEnabled ? { locked: true } : s)),
      unlock: () => set({ locked: false }),
    }),
    {
      name: STORAGE_KEYS.SECURITY,
      storage: zustandStorage,
      partialize: s => ({
        lockEnabled: s.lockEnabled,
        lockTimeout: s.lockTimeout,
      }),
    },
  ),
);
