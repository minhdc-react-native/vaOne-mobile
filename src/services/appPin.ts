import * as Keychain from 'react-native-keychain';
import {
  MAX_PIN_ATTEMPTS,
  checkPin,
  createPinRecord,
  parsePinRecord,
  remainingAttempts,
  type PinRecord,
} from '@/utils/pinUtils';

/**
 * Mã PIN ứng dụng: lưu bản ghi đã băm (salt + hash + số lần sai) trong
 * Keychain / Keystore, chỉ trên máy này. Đếm sai nằm cùng bản ghi nên tắt app
 * hay xóa dữ liệu AsyncStorage cũng không đếm lại từ đầu.
 */

const PIN_SERVICE = 'com.vacom.vaone.pin';

export type PinVerifyResult =
  | { status: 'ok' }
  | { status: 'wrong'; remaining: number }
  /** Sai đủ `MAX_PIN_ATTEMPTS` lần: đã xóa mã, phải đăng xuất */
  | { status: 'lockedOut' }
  /** Không còn mã trên máy (đã bị xóa) -> phải đăng nhập lại */
  | { status: 'missing' };

const read = async (): Promise<PinRecord | null> => {
  const res = await Keychain.getGenericPassword({ service: PIN_SERVICE });
  return res ? parsePinRecord(res.password) : null;
};

const write = async (record: PinRecord) => {
  await Keychain.setGenericPassword('pin', JSON.stringify(record), {
    service: PIN_SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
  });
};

export const appPin = {
  async exists(): Promise<boolean> {
    return !!(await read().catch(() => null));
  },

  /** Đặt / đổi mã (đếm sai về 0) */
  async set(pin: string): Promise<void> {
    await write(createPinRecord(pin));
  },

  async verify(pin: string): Promise<PinVerifyResult> {
    const record = await read().catch(() => null);
    if (!record) {
      return { status: 'missing' };
    }
    const res = checkPin(record, pin);
    if (res.ok) {
      if (record.fails) {
        await write(res.record);
      }
      return { status: 'ok' };
    }
    if (res.record.fails >= MAX_PIN_ATTEMPTS) {
      await appPin.clear();
      return { status: 'lockedOut' };
    }
    await write(res.record);
    return { status: 'wrong', remaining: remainingAttempts(res.record.fails) };
  },

  /** Số lần thử còn lại (null = không có mã) */
  async remaining(): Promise<number | null> {
    const record = await read().catch(() => null);
    return record ? remainingAttempts(record.fails) : null;
  },

  async clear(): Promise<void> {
    await Keychain.resetGenericPassword({ service: PIN_SERVICE }).catch(
      () => false,
    );
  },
};
