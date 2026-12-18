/**
 * Mã PIN ứng dụng giữ qua đăng xuất: đăng nhập lại đúng user đã đặt mã thì
 * khóa PIN vẫn bật (chỉ hỏi khi mở lại app đã đăng nhập sẵn, không hỏi ngay
 * sau khi đăng nhập). Khi có user đăng nhập:
 * - Khác user đã đặt mã (`pinOwner`) -> xóa mã, tắt khóa PIN, để người sau
 *   không bị khóa bằng mã của người trước.
 * - Mã không còn trên máy (sai 5 lần đã xóa) -> tắt khóa PIN.
 * - Mã đặt từ bản cũ (chưa có `pinOwner`) -> gán cho user này.
 * Khóa sinh trắc học (của chủ máy) không bị ảnh hưởng.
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
  pinOwner: string | null;
  setLockEnabled: (enabled: boolean) => void;
  setPinOwner: (userId: string | null) => void;
};

export const initPinSessionGuard = (
  store: AuthStoreLike,
  getSecurity: () => SecurityLike,
  clearPin: () => Promise<unknown> | void,
  pinExists: () => Promise<boolean>,
) =>
  store.subscribe(async (state, previousState) => {
    const previousUserId = previousState.user?.id ?? null;
    const userId = state.user?.id ?? null;
    if (!userId || previousUserId === userId) {
      return;
    }
    const sec = getSecurity();
    if (sec.lockMethod !== 'pin' || !sec.lockEnabled) {
      return;
    }
    if (sec.pinOwner && sec.pinOwner !== userId) {
      sec.setLockEnabled(false);
      sec.setPinOwner(null);
      await clearPin();
      return;
    }
    if (!(await pinExists().catch(() => true))) {
      sec.setLockEnabled(false);
      sec.setPinOwner(null);
      return;
    }
    if (!sec.pinOwner) {
      sec.setPinOwner(userId);
    }
  });
