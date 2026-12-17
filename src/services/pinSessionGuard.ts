/**
 * Mã PIN ứng dụng gắn với phiên đăng nhập: đăng xuất (chủ động, hết phiên,
 * sai PIN 5 lần, đổi mật khẩu) hoặc đổi sang user khác -> xóa mã PIN và tắt
 * khóa PIN, để người đăng nhập sau không bị khóa bằng mã của người trước.
 * Khóa sinh trắc học (của chủ máy) giữ nguyên.
 */
type AuthSnapshot = { user: { id?: string } | null };
type AuthStoreLike = {
  subscribe: (
    listener: (state: AuthSnapshot, previousState: AuthSnapshot) => void,
  ) => () => void;
};
type SecurityLike = {
  lockEnabled: boolean;
  lockMethod: string;
  setLockEnabled: (enabled: boolean) => void;
};

export const initPinSessionGuard = (
  store: AuthStoreLike,
  getSecurity: () => SecurityLike,
  clearPin: () => Promise<void> | void,
) =>
  store.subscribe((state, previousState) => {
    const previousUserId = previousState.user?.id ?? null;
    const userId = state.user?.id ?? null;
    if (!previousUserId || previousUserId === userId) {
      return;
    }
    const sec = getSecurity();
    if (sec.lockMethod !== 'pin') {
      return;
    }
    clearPin();
    if (sec.lockEnabled) {
      sec.setLockEnabled(false);
    }
  });
