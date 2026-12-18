import {
  MAX_PIN_ATTEMPTS,
  checkPin,
  createPinRecord,
  hashPin,
  isPinComplete,
  isWeakPin,
  parsePinRecord,
  randomSalt,
  remainingAttempts,
  sha256Hex,
} from '../src/utils/pinUtils';

describe('sha256Hex', () => {
  it('khớp vector chuẩn', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(
      sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    ).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
  });

  it('đúng ở biên 1 / 2 khối (55, 56, 64 byte)', () => {
    expect(sha256Hex('a'.repeat(55))).toBe(
      '9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318',
    );
    expect(sha256Hex('a'.repeat(56))).toBe(
      'b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a',
    );
    expect(sha256Hex('a'.repeat(64))).toBe(
      'ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb',
    );
  });
});

describe('PIN', () => {
  it('hash phụ thuộc salt, cùng salt thì ổn định', () => {
    expect(hashPin('482915', 's1', 3)).toBe(hashPin('482915', 's1', 3));
    expect(hashPin('482915', 's1', 3)).not.toBe(hashPin('482915', 's2', 3));
  });

  it('salt ngẫu nhiên dạng hex 32 ký tự', () => {
    const s = randomSalt();
    expect(s).toMatch(/^[0-9a-f]{32}$/);
    expect(randomSalt()).not.toBe(s);
  });

  it('kiểm tra độ dài và mã dễ đoán', () => {
    expect(isPinComplete('48291')).toBe(false);
    expect(isPinComplete('48291a')).toBe(false);
    expect(isPinComplete('482915')).toBe(true);
    for (const weak of [
      '111111',
      '000000',
      '123456',
      '234567',
      '654321',
      '987654',
      '012345',
    ]) {
      expect(isWeakPin(weak)).toBe(true);
    }
    expect(isWeakPin('482915')).toBe(false);
    expect(isWeakPin('112233')).toBe(false);
  });

  it('đếm số lần sai, đúng thì về 0', () => {
    let record = createPinRecord('482915', 'salt');
    expect(record.fails).toBe(0);
    let r = checkPin(record, '000000');
    expect(r.ok).toBe(false);
    record = checkPin(r.record, '111111').record;
    expect(record.fails).toBe(2);
    expect(remainingAttempts(record.fails)).toBe(MAX_PIN_ATTEMPTS - 2);
    r = checkPin(record, '482915');
    expect(r.ok).toBe(true);
    expect(r.record.fails).toBe(0);
    expect(remainingAttempts(99)).toBe(0);
  });

  it('đọc bản ghi đã lưu, sai định dạng -> null', () => {
    const rec = createPinRecord('482915', 'salt');
    expect(parsePinRecord(JSON.stringify(rec))).toEqual(rec);
    expect(parsePinRecord(null)).toBeNull();
    expect(parsePinRecord('{bad')).toBeNull();
    expect(parsePinRecord('{"salt":"a"}')).toBeNull();
  });
});

describe('initPinSessionGuard', () => {
  const { initPinSessionGuard } = require('../src/services/pinSessionGuard');
  type L = (s: any, p: any) => Promise<void>;
  const setup = (
    lockMethod: string,
    pinOwner: string | null = 'a',
    exists = true,
  ) => {
    let listener: L = async () => {};
    const store = {
      subscribe: (l: L) => {
        listener = l;
        return () => {};
      },
    };
    const sec = {
      lockEnabled: true,
      lockMethod,
      pinOwner,
      setLockEnabled: jest.fn(),
      setPinOwner: jest.fn(),
    };
    const clearPin = jest.fn();
    initPinSessionGuard(store, () => sec, clearPin, async () => exists);
    return { emit: (s: any, p: any) => listener(s, p), sec, clearPin };
  };

  it('đăng xuất rồi đăng nhập lại đúng user -> giữ mã, giữ khóa', async () => {
    const { emit, sec, clearPin } = setup('pin');
    await emit({ user: null }, { user: { id: 'a' } });
    await emit({ user: { id: 'a' } }, { user: null });
    expect(clearPin).not.toHaveBeenCalled();
    expect(sec.setLockEnabled).not.toHaveBeenCalled();
  });

  it('user khác đăng nhập -> xóa mã, tắt khóa', async () => {
    const { emit, sec, clearPin } = setup('pin');
    await emit({ user: { id: 'b' } }, { user: null });
    expect(clearPin).toHaveBeenCalledTimes(1);
    expect(sec.setLockEnabled).toHaveBeenCalledWith(false);
    expect(sec.setPinOwner).toHaveBeenCalledWith(null);
  });

  it('mã đã bị xóa (sai 5 lần) -> tắt khóa khi đăng nhập lại', async () => {
    const { emit, sec } = setup('pin', 'a', false);
    await emit({ user: { id: 'a' } }, { user: null });
    expect(sec.setLockEnabled).toHaveBeenCalledWith(false);
  });

  it('mã từ bản cũ chưa có chủ -> gán cho user đăng nhập', async () => {
    const { emit, sec, clearPin } = setup('pin', null);
    await emit({ user: { id: 'a' } }, { user: null });
    expect(clearPin).not.toHaveBeenCalled();
    expect(sec.setPinOwner).toHaveBeenCalledWith('a');
  });

  it('khóa sinh trắc học không bị ảnh hưởng', async () => {
    const { emit, sec, clearPin } = setup('biometric');
    await emit({ user: { id: 'b' } }, { user: null });
    expect(clearPin).not.toHaveBeenCalled();
    expect(sec.setLockEnabled).not.toHaveBeenCalled();
  });
});
