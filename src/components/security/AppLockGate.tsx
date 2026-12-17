import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLogo } from '@/components/common/AppLogo';
import { WaveHeader } from '@/components/common/WaveHeader';
import { authService } from '@/services/authService';
import { appLock, type LockResult } from '@/services/secureStore';
import { selectIsLoggedIn, useAuthStore } from '@/store/authStore';
import { useSecurityStore } from '@/store/securityStore';
import { shouldRelock } from '@/utils/lockUtils';
import { LogOut } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import { useBiometry, useLockPrompt } from './useBiometry';
import { usePinLayout } from './PinPad';
import { PinUnlock } from './PinUnlock';

/**
 * Khóa ứng dụng (đặt 1 lần ở RootNavigator):
 * - Mở app / quay lại sau `lockTimeout` giây ở nền -> màn khóa, mở bằng 1 trong 2:
 *   sinh trắc học đang đăng ký (Keychain / Keystore, BIOMETRY_CURRENT_SET) hoặc
 *   mã PIN riêng của app (`services/appPin.ts`, sai 5 lần -> đăng xuất).
 * - Khi app rời màn hình (trình chuyển app) -> che nội dung.
 * Chỉ hoạt động khi đã đăng nhập và đã bật khóa ở menu.
 */
export const AppLockGate: React.FC<{ ready: boolean }> = ({ ready }) => {
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const lockEnabled = useSecurityStore(s => s.lockEnabled);
  const locked = useSecurityStore(s => s.locked);
  const [covered, setCovered] = useState(false);
  const backgroundAt = useRef<number | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      const sec = useSecurityStore.getState();
      // Hộp thoại Face ID / vân tay làm app chuyển inactive -> bỏ qua
      if (sec.authenticating) {
        return;
      }
      if (next === 'active') {
        setCovered(false);
        const at = backgroundAt.current;
        backgroundAt.current = null;
        if (
          selectIsLoggedIn(useAuthStore.getState()) &&
          shouldRelock(at, Date.now(), sec.lockTimeout)
        ) {
          sec.lock();
        }
        return;
      }
      setCovered(true);
      if (next === 'background' && backgroundAt.current === null) {
        backgroundAt.current = Date.now();
      }
    });
    return () => sub.remove();
  }, []);

  // Đăng xuất (kể cả do hết phiên) -> bỏ trạng thái khóa
  useEffect(() => {
    if (!isLoggedIn && locked) {
      useSecurityStore.getState().unlock();
    }
  }, [isLoggedIn, locked]);

  const active = ready && isLoggedIn && lockEnabled;
  if (active && locked) {
    return <LockScreen />;
  }
  if (active && covered) {
    return (
      <View
        style={[StyleSheet.absoluteFill, styles.cover]}
        pointerEvents="none"
      >
        <AppLogo width={160} />
      </View>
    );
  }
  return null;
};

const LockScreen: React.FC = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const org = useAuthStore(s => s.selectedOrg);
  const method = useSecurityStore(s => s.lockMethod);
  const { compact, keySize, waveHeight } = usePinLayout();
  const isPin = method === 'pin';
  const displayName = user?.name || user?.userName || '';

  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Android: chặn nút Back
      onRequestClose={() => {}}
    >
      <View
        style={[
          styles.lock,
          isPin && {
            ...styles.lockPin,
            paddingTop: insets.top + waveHeight + spacing.sm,
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
        accessibilityViewIsModal
      >
        <WaveHeader height={isPin ? waveHeight : 140} />
        <AppLogo width={isPin ? (compact ? 120 : 150) : 180} />
        <Text style={[styles.title, isPin && styles.titlePin]}>
          {t('security.lockedTitle')}
        </Text>
        {displayName ? <Text style={styles.user}>{displayName}</Text> : null}
        {org?.name && !(isPin && compact) ? (
          <Text style={styles.org} numberOfLines={isPin ? 1 : 2}>
            {org.name}
          </Text>
        ) : null}
        {isPin ? (
          <View style={[styles.pin, compact && styles.pinCompact]}>
            <PinUnlock keySize={keySize} />
          </View>
        ) : (
          <BiometricUnlock />
        )}
      </View>
    </Modal>
  );
};

/** Mở khóa bằng sinh trắc học (tự hỏi khi màn khóa hiện) */
const BiometricUnlock: React.FC = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { label, Icon } = useBiometry();
  const prompt = useLockPrompt('security.unlockPrompt');
  const [result, setResult] = useState<LockResult | null>(null);
  const busy = useRef(false);

  const tryUnlock = useCallback(async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    const sec = useSecurityStore.getState();
    sec.setAuthenticating(true);
    setResult(null);
    const res = await appLock.unlock(prompt);
    sec.setAuthenticating(false);
    busy.current = false;
    if (res === 'ok') {
      sec.unlock();
    } else {
      setResult(res);
    }
  }, [prompt]);

  // Tự hỏi xác thực khi màn khóa hiện (chờ app active hẳn, iOS từ chối hỏi khi đang chuyển trạng thái)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') {
        tryUnlock();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [tryUnlock]);

  // Sinh trắc học bị hệ điều hành khóa / mất hiệu lực (đổi vân tay, khuôn mặt) -> chỉ còn đăng nhập lại
  const canRetry =
    result !== 'missing' && result !== 'unavailable' && result !== 'lockout';

  const onLogout = async () => {
    await authService.logout();
    // Khóa trên máy không còn dùng được -> tắt để đăng nhập lại bình thường.
    // Tắt sau khi đăng xuất xong để nội dung app không lộ ra trong lúc chờ API.
    if (result === 'missing' || result === 'unavailable') {
      useSecurityStore.getState().setLockEnabled(false);
      await appLock.disable();
    }
  };

  const message =
    result && result !== 'cancel' && result !== 'ok'
      ? t(`security.${result === 'unavailable' ? 'missing' : result}`, {
          method: label,
        })
      : null;

  return (
    <>
      {canRetry ? (
        <Pressable
          onPress={tryUnlock}
          style={({ pressed }) => [styles.unlock, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('security.tapToUnlock', { method: label })}
        >
          <Icon size={40} color={colors.primaryDark} />
        </Pressable>
      ) : null}
      {canRetry ? (
        <Text style={styles.hint}>
          {t('security.tapToUnlock', { method: label })}
        </Text>
      ) : null}
      {message ? <Text style={styles.error}>{message}</Text> : null}

      <Pressable
        style={[styles.logout, { bottom: insets.bottom + spacing.xl }]}
        onPress={onLogout}
        hitSlop={8}
      >
        <LogOut size={18} color={colors.danger} />
        <Text style={styles.logoutText}>{t('common.logout')}</Text>
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  cover: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  lockPin: { justifyContent: 'flex-start', paddingHorizontal: spacing.xl },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
  },
  titlePin: { marginTop: spacing.md },
  pin: { flex: 1, alignSelf: 'stretch', marginTop: spacing.xl },
  pinCompact: { marginTop: spacing.md },
  user: { fontSize: 15, color: colors.text, marginTop: spacing.sm },
  org: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  unlock: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxl,
  },
  pressed: { opacity: 0.7 },
  hint: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.md },
  error: {
    fontSize: 14,
    color: colors.danger,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  logout: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
