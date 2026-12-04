import type { StoreApi, UseBoundStore } from 'zustand';

type PersistedStore = UseBoundStore<StoreApi<any>> & {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
};

/** Chờ zustand persist đọc xong dữ liệu từ AsyncStorage */
export const waitForHydration = (store: PersistedStore) =>
  new Promise<void>(resolve => {
    if (store.persist.hasHydrated()) {
      resolve();
      return;
    }
    const unsub = store.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
  });
