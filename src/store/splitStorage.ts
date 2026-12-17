import type { PersistStorage, StorageValue } from 'zustand/middleware';

/** Nơi giữ 1 chuỗi bí mật (Keychain / Keystore). Tách ra để test không cần native */
export interface SecretVault {
  get: () => Promise<string | null>;
  set: (value: string) => Promise<void>;
  clear: () => Promise<void>;
}

const omit = <S extends object>(state: S, field: keyof S): S => {
  const rest = { ...state };
  delete rest[field];
  return rest;
};

const parse = (json: string | null): unknown => {
  if (!json) {
    return null;
  }
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/**
 * Bọc storage của zustand persist: trường `field` (VD token) được ghi vào `vault`
 * (Keychain / Keystore), phần còn lại vẫn ghi vào `base` (AsyncStorage).
 *
 * - Dữ liệu cũ còn `field` trong `base` -> tự chuyển sang vault rồi xóa khỏi `base`.
 * - `base` trống (cài mới) -> xóa vault: Keychain iOS vẫn còn sau khi gỡ app.
 * - Các lần ghi chạy tuần tự; vault chỉ ghi khi giá trị bí mật thay đổi.
 */
export function withSecretField<S extends object>(
  base: PersistStorage<S>,
  field: keyof S,
  vault: SecretVault,
): PersistStorage<S> {
  /** JSON bí mật đã ghi gần nhất (undefined = chưa biết) */
  let lastSecret: string | null | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const next = queue.then(task, task);
    queue = next.catch(() => undefined);
    return next;
  };

  const writeSecret = async (json: string | null) => {
    if (json === lastSecret) {
      return;
    }
    lastSecret = json;
    await (json ? vault.set(json) : vault.clear());
  };

  return {
    getItem: name =>
      enqueue(async () => {
        const stored = (await base.getItem(name)) as StorageValue<S> | null;
        if (!stored) {
          await vault.clear().catch(() => undefined);
          lastSecret = null;
          return null;
        }
        const legacy = (stored.state as any)?.[field];
        let json: string | null;
        if (legacy != null) {
          json = JSON.stringify(legacy);
          // getItem không được ném lỗi: zustand persist sẽ không bao giờ báo hydrate xong
          // (splash treo). Vault lỗi -> giữ bản cũ trong base, lần ghi sau thử lại.
          try {
            await writeSecret(json);
            await base.setItem(name, { ...stored, state: omit(stored.state, field) });
          } catch (e) {
            lastSecret = undefined;
            if (__DEV__) {
              console.warn('[secureStorage] chuyển token sang vault lỗi', e);
            }
          }
        } else {
          json = await vault.get().catch(() => null);
          lastSecret = json;
        }
        return {
          ...stored,
          state: { ...stored.state, [field]: parse(json) },
        };
      }),
    setItem: (name, value) =>
      enqueue(async () => {
        const secret = (value.state as any)?.[field];
        await writeSecret(secret == null ? null : JSON.stringify(secret));
        await base.setItem(name, { ...value, state: omit(value.state, field) });
      }),
    removeItem: name =>
      enqueue(async () => {
        await writeSecret(null);
        await base.removeItem(name);
      }),
  };
}
