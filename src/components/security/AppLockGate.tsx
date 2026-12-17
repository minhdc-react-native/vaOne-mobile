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

/**
 * Khóa ứng dụng (đặt 1 lần ở RootNavigator):
 * - Mở app / quay lại sau `lockTimeout` giây ở nền -> màn khóa, xác thực bằng
 *   sinh trắc học hoặc mật mã máy (qua Keychain / Keystore).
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
      <View style={[StyleSheet.absoluteFill, styles.cover]} pointerEvents="none">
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
    Keyboard.dismiss();
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') {
        tryUnlock();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [tryUnlock]);

  const onLogout = async () => {
    if (!canRetry) {
      // Không còn xác thực được trên máy này -> tắt khóa để đăng nhập lại bình thường
      useSecurityStore.getState().setLockEnabled(false);
    }
    await authService.logout();
  };

  const message =
    result && result !== 'cancel' && result !== 'ok'
      ? t(`security.${result === 'unavailable' ? 'missing' : result}`)
      : null;
  const canRetry = result !== 'missing' && result !== 'unavailable';
  const displayName = user?.name || user?.userName || '';

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Android: chặn nút Back
      onRequestClose={() => {}}
    >
      <View style={styles.lock} accessibilityViewIsModal>
        <WaveHeader height={140} />
        <AppLogo width={180} />
        <Text style={styles.title}>{t('security.lockedTitle')}</Text>
        {displayName ? <Text style={styles.user}>{displayName}</Text> : null}
        {org?.name ? (
          <Text style={styles.org} numberOfLines={2}>
            {org.name}
          </Text>
        ) : null}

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
      </View>
    </Modal>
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
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
  },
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
