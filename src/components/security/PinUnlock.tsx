import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { appPin } from '@/services/appPin';
import { authService } from '@/services/authService';
import { useSecurityStore } from '@/store/securityStore';
import { LogOut } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import { MAX_PIN_ATTEMPTS, PIN_LENGTH } from '@/utils/pinUtils';
import { PinDots, PinKeypad, type PinTone } from './PinPad';

type Status =
  | 'idle'
  | 'checking'
  | 'wrong'
  | 'error'
  | 'ok'
  | 'lockedOut'
  | 'missing'
  | 'confirmForgot';

/**
 * Mở khóa bằng mã PIN ứng dụng (phần dưới của màn khóa).
 * Sai `MAX_PIN_ATTEMPTS` lần -> mã bị xóa, báo rồi đăng xuất (đăng xuất thường
 * thì mã vẫn giữ). Mã đã xóa nên lần sau `pinSessionGuard` tắt khóa PIN khi
 * đăng nhập lại; không tắt trước khi đăng xuất xong để nội dung app không lộ
 * ra trong lúc chờ API.
 *
 * Không dùng `appAlert` ở đây: màn khóa là `<Modal>`, iOS không hiện được
 * Modal của `AppAlertHost` (gắn ở gốc) đè lên -> mọi thông báo / xác nhận
 * hiện ngay trong màn khóa.
 */
export const PinUnlock: React.FC<{ keySize: number }> = ({ keySize }) => {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [remaining, setRemaining] = useState(MAX_PIN_ATTEMPTS);
  const [loggingOut, setLoggingOut] = useState(false);
  const busy = useRef(false);
  const pinRef = useRef('');
  const updatePin = useCallback((value: string) => {
    pinRef.current = value;
    setPin(value);
  }, []);

  useEffect(() => {
    let alive = true;
    appPin.remaining().then(r => {
      if (alive && r === null) {
        setStatus('missing');
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const logout = async () => {
    if (loggingOut) {
      return;
    }
    setLoggingOut(true);
    await appPin.clear().catch(() => {});
    // Đăng xuất xong AppLockGate tự gỡ màn khóa (component này bị gỡ theo)
    await authService.logout();
  };

  const submit = useCallback(
    async (value: string) => {
      setStatus('checking');
      const res = await appPin.verify(value).catch(() => null);
      busy.current = false;
      if (!res) {
        updatePin('');
        setStatus('error');
        return;
      }
      switch (res.status) {
        case 'ok':
          setStatus('ok');
          useSecurityStore.getState().unlock();
          return;
        case 'wrong':
          updatePin('');
          setRemaining(res.remaining);
          setStatus('wrong');
          return;
        case 'lockedOut':
          updatePin('');
          setStatus('lockedOut');
          return;
        case 'missing':
          updatePin('');
          setStatus('missing');
      }
    },
    [updatePin],
  );

  const onDigit = useCallback(
    (d: string) => {
      if (busy.current || pinRef.current.length >= PIN_LENGTH) {
        return;
      }
      const next = pinRef.current + d;
      updatePin(next);
      if (next.length === PIN_LENGTH) {
        busy.current = true;
        // Để chấm cuối kịp hiện rồi mới băm / đọc Keychain
        setTimeout(() => submit(next), 60);
      }
    },
    [submit, updatePin],
  );

  const onDelete = useCallback(() => {
    if (!busy.current) {
      updatePin(pinRef.current.slice(0, -1));
    }
  }, [updatePin]);

  const onForgot = () => {
    if (busy.current || status === 'checking' || status === 'ok') {
      return;
    }
    updatePin('');
    setStatus('confirmForgot');
  };

  const blocked = status === 'missing' || status === 'lockedOut';
  const confirming = status === 'confirmForgot';
  const tone: PinTone =
    status === 'ok'
      ? 'success'
      : status === 'wrong' || status === 'error'
        ? 'error'
        : 'default';
  const message =
    status === 'wrong'
      ? t('security.pin.wrong', { count: remaining })
      : status === 'error'
        ? t('security.error')
        : status === 'missing'
          ? t('security.pin.missing')
          : status === 'lockedOut'
            ? t('security.pin.lockedOut', { count: MAX_PIN_ATTEMPTS })
            : confirming
              ? t('security.pin.forgotConfirm')
              : t('security.pin.enter');
  const isError = status === 'wrong' || status === 'error' || blocked;

  return (
    <View style={styles.root}>
      <PinDots filled={pin.length} tone={tone} />
      <Text
        style={[styles.message, isError && styles.error]}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
      >
        {message}
      </Text>
      {blocked || confirming ? (
        <View style={styles.flex} />
      ) : (
        <View style={styles.keypad}>
          <PinKeypad
            onDigit={onDigit}
            onDelete={onDelete}
            disabled={status === 'checking' || status === 'ok'}
            keySize={keySize}
          />
        </View>
      )}
      <View style={styles.flex} />
      {confirming ? (
        <View style={styles.actions}>
          <Pressable
            onPress={() => setStatus('idle')}
            disabled={loggingOut}
            style={({ pressed }) => [
              styles.action,
              styles.cancel,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </Pressable>
          <Pressable
            onPress={logout}
            disabled={loggingOut}
            style={({ pressed }) => [
              styles.action,
              styles.danger,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            {loggingOut ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.dangerText}>{t('common.logout')}</Text>
            )}
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={blocked ? logout : onForgot}
          disabled={loggingOut}
          style={({ pressed }) => [styles.forgot, pressed && styles.pressed]}
          hitSlop={8}
          accessibilityRole="button"
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <LogOut size={18} color={colors.danger} />
          )}
          <Text style={styles.forgotText}>
            {status === 'lockedOut'
              ? t('security.pin.relogin')
              : blocked
                ? t('common.logout')
                : t('security.pin.forgot')}
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignSelf: 'stretch', alignItems: 'center' },
  flex: { flex: 1 },
  message: {
    minHeight: 20,
    marginTop: spacing.md,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  error: { color: colors.danger, fontWeight: '600' },
  keypad: { marginTop: spacing.lg },
  forgot: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  pressed: { opacity: 0.6 },
  forgotText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
  actions: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  action: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  danger: { backgroundColor: colors.danger },
  dangerText: { color: colors.textOnPrimary, fontSize: 15, fontWeight: '600' },
});
