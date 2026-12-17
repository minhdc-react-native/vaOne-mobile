import type { PersistStorage, StorageValue } from 'zustand/middleware';
import { withSecretField, type SecretVault } from '../src/store/splitStorage';
import { shouldRelock } from '../src/utils/lockUtils';
import { initQueryCacheReset } from '../src/services/queryCacheReset';

interface S {
  token: { accessToken: string } | null;
  user: string | null;
}

const memoryBase = (initial?: StorageValue<S>) => {
  const data = new Map<string, StorageValue<S>>();
  if (initial) {
    data.set('auth', initial);
  }
  const base: PersistStorage<S> = {
    getItem: async n => data.get(n) ?? null,
    setItem: async (n, v) => {
      data.set(n, JSON.parse(JSON.stringify(v)));
    },
    removeItem: async n => {
      data.delete(n);
    },
  };
  return { base, data };
};

interface TestVault extends SecretVault {
  value: string | null;
  writes: number;
  get: jest.Mock<Promise<string | null>, []>;
}

const memoryVault = (initial: string | null = null): TestVault => {
  const vault: TestVault = {
    value: initial,
    writes: 0,
    get: jest.fn(async () => vault.value),
    set: jest.fn(async (v: string) => {
      vault.value = v;
      vault.writes++;
    }),
    clear: jest.fn(async () => {
      vault.value = null;
    }),
  };
  return vault;
};

const token = { accessToken: 'abc' };

describe('withSecretField', () => {
  it('ghi token vào vault, không ghi ra base', async () => {
    const { base, data } = memoryBase();
    const vault = memoryVault();
    const s = withSecretField<S>(base, 'token', vault);
    await s.setItem('auth', { state: { token, user: 'u' }, version: 2 });
    expect(data.get('auth')?.state).toEqual({ user: 'u' });
    expect(JSON.parse(vault.value!)).toEqual(token);
  });

  it('đọc lại gộp token từ vault', async () => {
    const { base } = memoryBase({ state: { user: 'u' } as S, version: 2 });
    const vault = memoryVault(JSON.stringify(token));
    const s = withSecretField<S>(base, 'token', vault);
    const v = await s.getItem('auth');
    expect(v?.state).toEqual({ user: 'u', token });
  });

  it('chuyển token cũ từ base sang vault', async () => {
    const { base, data } = memoryBase({
      state: { token, user: 'u' },
      version: 2,
    });
    const vault = memoryVault();
    const s = withSecretField<S>(base, 'token', vault);
    const v = await s.getItem('auth');
    expect(v?.state.token).toEqual(token);
    expect(data.get('auth')?.state).toEqual({ user: 'u' });
    expect(JSON.parse(vault.value!)).toEqual(token);
  });

  it('cài mới (base trống) -> xóa token còn sót trong vault', async () => {
    const { base } = memoryBase();
    const vault = memoryVault(JSON.stringify(token));
    const s = withSecretField<S>(base, 'token', vault);
    expect(await s.getItem('auth')).toBeNull();
    expect(vault.value).toBeNull();
  });

  it('không ghi vault khi token không đổi; đăng xuất thì xóa', async () => {
    const { base } = memoryBase();
    const vault = memoryVault();
    const s = withSecretField<S>(base, 'token', vault);
    await s.setItem('auth', { state: { token, user: 'a' }, version: 2 });
    await s.setItem('auth', { state: { token, user: 'b' }, version: 2 });
    expect(vault.writes).toBe(1);
    await s.setItem('auth', { state: { token: null, user: null }, version: 2 });
    expect(vault.value).toBeNull();
  });

  it('các lần ghi chạy tuần tự (lần sau cùng thắng)', async () => {
    const { base } = memoryBase();
    const vault = memoryVault();
    const s = withSecretField<S>(base, 'token', vault);
    s.setItem('auth', { state: { token, user: 'a' }, version: 2 });
    await s.setItem('auth', { state: { token: null, user: null }, version: 2 });
    expect(vault.value).toBeNull();
  });

  it('vault lỗi khi đọc -> coi như chưa đăng nhập', async () => {
    const { base } = memoryBase({ state: { user: 'u' } as S, version: 2 });
    const vault = memoryVault();
    vault.get.mockRejectedValueOnce(new Error('keystore'));
    const s = withSecretField<S>(base, 'token', vault);
    expect((await s.getItem('auth'))?.state.token).toBeNull();
  });

  it('vault lỗi khi chuyển token cũ -> getItem không ném lỗi (splash không treo), lần ghi sau thử lại', async () => {
    const { base, data } = memoryBase({
      state: { token, user: 'u' },
      version: 2,
    });
    const vault = memoryVault();
    (vault.set as jest.Mock).mockRejectedValueOnce(new Error('keychain'));
    const s = withSecretField<S>(base, 'token', vault);
    const v = await s.getItem('auth');
    expect(v?.state.token).toEqual(token);
    // Giữ nguyên bản cũ trong base để không mất phiên
    expect(data.get('auth')?.state).toEqual({ token, user: 'u' });
    await s.setItem('auth', { state: { token, user: 'u' }, version: 2 });
    expect(JSON.parse(vault.value!)).toEqual(token);
    expect(data.get('auth')?.state).toEqual({ user: 'u' });
  });
});

describe('shouldRelock', () => {
  it('chưa ra nền thì không khóa', () => {
    expect(shouldRelock(null, 10_000, 0)).toBe(false);
  });
  it('khóa khi ở nền đủ thời gian', () => {
    expect(shouldRelock(0, 59_999, 60)).toBe(false);
    expect(shouldRelock(0, 60_000, 60)).toBe(true);
    expect(shouldRelock(5, 5, 0)).toBe(true);
  });
});

describe('initQueryCacheReset (giống web)', () => {
  type Listener = (
    s: { user: { id?: string } | null },
    p: { user: { id?: string } | null },
  ) => void;
  const setup = () => {
    let listener: Listener = () => {};
    const store = {
      subscribe: (l: Listener) => {
        listener = l;
        return () => {};
      },
    };
    const client = { clear: jest.fn() };
    initQueryCacheReset(store, client);
    return { emit: listener, client };
  };

  it('đăng xuất (user -> null) thì xóa cache', () => {
    const { emit, client } = setup();
    emit({ user: null }, { user: { id: 'a' } });
    expect(client.clear).toHaveBeenCalledTimes(1);
  });
  it('đổi sang user khác thì xóa cache', () => {
    const { emit, client } = setup();
    emit({ user: { id: 'b' } }, { user: { id: 'a' } });
    expect(client.clear).toHaveBeenCalledTimes(1);
  });
  it('cùng user / đăng nhập lần đầu thì giữ cache', () => {
    const { emit, client } = setup();
    emit({ user: { id: 'a' } }, { user: { id: 'a' } });
    emit({ user: { id: 'a' } }, { user: null });
    expect(client.clear).not.toHaveBeenCalled();
  });
});
