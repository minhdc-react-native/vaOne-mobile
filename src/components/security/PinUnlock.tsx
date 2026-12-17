import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import { appPin } from '@/services/appPin';
import { authService } from '@/services/authService';
import { useSecurityStore } from '@/store/securityStore';
import { LogOut } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import { MAX_PIN_ATTEMPTS, PIN_LENGTH } from '@/utils/pinUtils';
import { PinDots, PinKeypad, type PinTone } from './PinPad';

type Status = 'idle' | 'checking' | 'wrong' | 'ok' | 'lockedOut' | 'missing';

/**
 * Mở khóa bằng mã PIN ứng dụng (phần dưới của màn khóa).
 * Sai `MAX_PIN_ATTEMPTS` lần -> mã bị xóa, báo rồi đăng xuất.
 * Đăng xuất làm `pinSessionGuard` tắt khóa PIN; không tắt trước khi đăng xuất
 * xong để nội dung app không lộ ra trong lúc chờ API.
 */
export const PinUnlock: React.FC<{ keySize: number }> = ({ keySize }) => {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [remaining, setRemaining] = useState(MAX_PIN_ATTEMPTS);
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

  const logout = useCallback(async () => {
    await appPin.clear();
    await authService.logout();
  }, []);

  const onLockedOut = useCallback(() => {
    appAlert.alert(
      t('security.pin.lockedOutTitle'),
      t('security.pin.lockedOut', { count: MAX_PIN_ATTEMPTS }),
      [{ text: t('security.pin.relogin'), onPress: logout }],
      { type: 'error', cancelable: false },
    );
  }, [t, logout]);

  const submit = useCallback(
    async (value: string) => {
      setStatus('checking');
      const res = await appPin.verify(value).catch(() => null);
      busy.current = false;
      if (!res) {
        updatePin('');
        setStatus('idle');
        appAlert.error(t('security.unavailableTitle'), t('security.error'));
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
          onLockedOut();
          return;
        case 'missing':
          updatePin('');
          setStatus('missing');
      }
    },
    [t, onLockedOut, updatePin],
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

  const onForgot = async () => {
    if (status === 'missing' || status === 'lockedOut') {
      await logout();
      return;
    }
    const ok = await appAlert.confirm({
      title: t('security.pin.forgotTitle'),
      message: t('security.pin.forgotConfirm'),
      confirmText: t('common.logout'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (ok) {
      await logout();
    }
  };

  const blocked = status === 'missing' || status === 'lockedOut';
  const tone: PinTone =
    status === 'ok' ? 'success' : status === 'wrong' ? 'error' : 'default';
  const message =
    status === 'wrong'
      ? t('security.pin.wrong', { count: remaining })
      : status === 'missing'
      ? t('security.pin.missing')
      : status === 'lockedOut'
      ? t('security.pin.lockedOutTitle')
      : t('security.pin.enter');
  const isError = status === 'wrong' || blocked;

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
      {blocked ? (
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
      <Pressable
        onPress={onForgot}
        style={({ pressed }) => [styles.forgot, pressed && styles.pressed]}
        hitSlop={8}
        accessibilityRole="button"
      >
        <LogOut size={18} color={colors.danger} />
        <Text style={styles.forgotText}>
          {blocked ? t('common.logout') : t('security.pin.forgot')}
        </Text>
      </Pressable>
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
});
