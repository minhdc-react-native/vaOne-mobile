import type { StoreApi, UseBoundStore } from 'zustand';

type PersistStore = UseBoundStore<StoreApi<any>> & {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
};

/** Bình thường chỉ mất vài ms; quá hạn coi như lỗi đọc storage */
const HYDRATION_TIMEOUT = 5000;

/**
 * Chờ zustand persist đọc xong dữ liệu từ storage.
 * Lưu ý: storage.getItem ném lỗi thì zustand không bao giờ gọi onFinishHydration
 * -> phải có thời hạn, nếu không splash treo vĩnh viễn. Hết hạn: chạy tiếp với state mặc định.
 */
export const waitForHydration = (
  store: PersistStore,
  timeout = HYDRATION_TIMEOUT,
) =>
  new Promise<void>(resolve => {
    if (store.persist.hasHydrated()) {
      resolve();
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      unsub();
      resolve();
    };
    const timer = setTimeout(() => {
      if (__DEV__) {
        console.warn('[hydration] quá thời gian chờ đọc storage');
      }
      finish();
    }, timeout);
    const unsub = store.persist.onFinishHydration(finish);
  });
