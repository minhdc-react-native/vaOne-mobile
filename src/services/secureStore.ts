import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';
import type { SecretVault } from '@/store/splitStorage';

/**
 * Lưu trữ an toàn bằng react-native-keychain:
 * iOS Keychain, Android Keystore (AES-GCM, khóa trong phần cứng nếu có).
 */

const SESSION_SERVICE = 'com.vacom.vaone.session';
const LOCK_SERVICE = 'com.vacom.vaone.applock';

/** Token phiên: không cần xác thực khi đọc (refresh chạy nền), không đồng bộ / sao lưu sang máy khác */
export const sessionVault: SecretVault = {
  get: async () => {
    const res = await Keychain.getGenericPassword({ service: SESSION_SERVICE });
    return res ? res.password : null;
  },
  set: async value => {
    await Keychain.setGenericPassword('session', value, {
      service: SESSION_SERVICE,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
    });
  },
  clear: async () => {
    await Keychain.resetGenericPassword({ service: SESSION_SERVICE });
  },
};

// ─── Khóa ứng dụng ────────────────────────────────────────────────────────

export type BiometryType = Keychain.BIOMETRY_TYPE;

export type LockResult =
  | 'ok'
  | 'cancel'
  /** Sai quá nhiều lần, hệ điều hành khóa sinh trắc học -> phải đăng nhập lại */
  | 'lockout'
  /** Máy chưa đăng ký sinh trắc học */
  | 'unavailable'
  /** Mất khóa (đã thêm / xóa vân tay, khuôn mặt; đã tắt mật mã máy) -> phải đăng nhập lại */
  | 'missing'
  | 'error';

export interface LockPrompt {
  title: string;
  subtitle?: string;
  cancel: string;
}

const C = Keychain.ERROR_CODE;

const toResult = (e: any): LockResult => {
  switch (e?.code) {
    case C.AUTH_CANCELED:
      return 'cancel';
    case C.BIOMETRIC_LOCKOUT:
    case C.BIOMETRIC_LOCKOUT_PERMANENT:
      return 'lockout';
    case C.PASSCODE_NOT_SET:
    case C.BIOMETRIC_NOT_ENROLLED:
    case C.BIOMETRIC_UNAVAILABLE:
      return 'unavailable';
    // BIOMETRY_CURRENT_SET: đổi sinh trắc học trên máy làm khóa mất hiệu lực
    case C.AUTH_INVALIDATED:
      return 'missing';
    default:
      if (__DEV__) {
        console.warn('[appLock]', e?.code, e?.message);
      }
      return 'error';
  }
};

const randomSecret = () =>
  `${Date.now().toString(36)}.${Math.random().toString(36).slice(2)}`;

export const appLock = {
  /** Loại sinh trắc học đang đăng ký (null = không có -> chỉ dùng được mã PIN của app) */
  async availability(): Promise<{
    biometry: BiometryType | null;
    available: boolean;
  }> {
    const biometry = await Keychain.getSupportedBiometryType().catch(
      () => null,
    );
    return { biometry, available: !!biometry };
  },

  /**
   * Xác thực chủ máy: đọc khóa được bảo vệ bởi sinh trắc học đang đăng ký.
   * Không có đường dự phòng bằng mật mã máy (người biết mật mã máy không mở được app).
   * Đọc được = hệ điều hành đã xác thực, không chỉ là cờ trong JS.
   */
  async unlock(prompt: LockPrompt): Promise<LockResult> {
    try {
      const res = await Keychain.getGenericPassword({
        service: LOCK_SERVICE,
        authenticationPrompt: prompt,
      });
      if (res) {
        return 'ok';
      }
      // Một số phiên bản trả false khi người dùng hủy -> phân biệt với mất khóa
      const exists = await Keychain.hasGenericPassword({
        service: LOCK_SERVICE,
      }).catch(() => false);
      return exists ? 'cancel' : 'missing';
    } catch (e) {
      return toResult(e);
    }
  },

  /**
   * Tạo khóa và xác thực ngay (người bật phải là chủ máy).
   * BIOMETRY_CURRENT_SET: thêm / xóa vân tay, khuôn mặt trên máy -> khóa mất hiệu lực.
   */
  async enable(prompt: LockPrompt): Promise<LockResult> {
    try {
      // Android (AES-GCM có xác thực): bước ghi đã hiện hộp thoại xác thực
      const saved = await Keychain.setGenericPassword('lock', randomSecret(), {
        service: LOCK_SERVICE,
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
        accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
        storage: Keychain.STORAGE_TYPE.AES_GCM,
        authenticationPrompt: prompt,
      });
      if (!saved) {
        return 'error';
      }
    } catch (e) {
      return toResult(e);
    }
    if (Platform.OS !== 'ios') {
      return 'ok';
    }
    // iOS: ghi không hỏi xác thực -> đọc lại 1 lần để xác thực
    const res = await appLock.unlock(prompt);
    if (res !== 'ok') {
      await appLock.disable();
    }
    return res;
  },

  async disable(): Promise<void> {
    await Keychain.resetGenericPassword({ service: LOCK_SERVICE }).catch(
      () => false,
    );
  },
};
