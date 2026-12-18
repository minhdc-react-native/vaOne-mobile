import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppSwitch } from '@/components/common/AppSwitch';
import { BottomSheet } from '@/components/common/BottomSheet';
import { appAlert } from '@/components/common/appAlert';
import { appLock } from '@/services/secureStore';
import { appPin } from '@/services/appPin';
import { useAuthStore } from '@/store/authStore';
import {
  LOCK_TIMEOUT_OPTIONS,
  type LockTimeout,
  useSecurityStore,
} from '@/store/securityStore';
import { Check, Clock, RectangleEllipsis, RotateCcwKey } from '@/theme/icons';
import { SettingRow } from '@/components/settings/SettingRow';
import { colors, radius, spacing } from '@/theme';
import { useBiometry, useLockPrompt } from './useBiometry';
import { PinSetupDialog } from './PinSetupDialog';

/**
 * Các dòng khóa ứng dụng trong màn Cài đặt. Chỉ dùng 1 cách mở khóa:
 * - Khóa bằng sinh trắc học (chỉ hiện khi máy có đăng ký Face ID / vân tay).
 *   Bật lên sẽ xóa mã PIN nếu đang dùng.
 * - Mã PIN ứng dụng: chỉ đặt / bật được khi tắt sinh trắc học.
 * - Tự khóa: dòng con của cách khóa đang bật (cùng Đổi mã PIN khi dùng PIN).
 */
export const SecuritySettings: React.FC<{ last?: boolean }> = ({ last }) => {
  const { t } = useTranslation();
  const lockEnabled = useSecurityStore(s => s.lockEnabled);
  const lockMethod = useSecurityStore(s => s.lockMethod);
  const lockTimeout = useSecurityStore(s => s.lockTimeout);
  const setLockEnabled = useSecurityStore(s => s.setLockEnabled);
  const setLockTimeout = useSecurityStore(s => s.setLockTimeout);
  const setPinOwner = useSecurityStore(s => s.setPinOwner);
  const userId = useAuthStore(s => s.user?.id ?? null);
  const setAuthenticating = useSecurityStore(s => s.setAuthenticating);
  const { label, Icon, available, loaded } = useBiometry();
  const prompt = useLockPrompt('security.enablePrompt');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [pinDialog, setPinDialog] = useState<'create' | 'change' | null>(null);

  const bioOn = lockEnabled && lockMethod === 'biometric';
  const pinOn = lockEnabled && lockMethod === 'pin';

  const enableBiometric = async () => {
    if (!available) {
      appAlert.warning(
        t('security.unavailableTitle'),
        t('security.unavailable'),
      );
      return;
    }
    setBusy(true);
    setAuthenticating(true);
    const res = await appLock.enable(prompt);
    setAuthenticating(false);
    setBusy(false);
    if (res === 'ok') {
      setLockEnabled(true, 'biometric');
      setPinOwner(null);
      await appPin.clear();
    } else if (res === 'unavailable') {
      appAlert.warning(
        t('security.unavailableTitle'),
        t('security.unavailable'),
      );
    } else if (res !== 'cancel') {
      appAlert.error(
        t('security.unavailableTitle'),
        t(`security.${res}`, { method: label }),
      );
    }
  };

  const disableBiometric = async () => {
    const ok = await appAlert.confirm({
      title: t('security.bioLock', { method: label }),
      message: t('security.disableConfirm'),
      confirmText: t('security.disable'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (ok) {
      setLockEnabled(false);
      await appLock.disable();
    }
  };

  const disablePin = async () => {
    const ok = await appAlert.confirm({
      title: t('security.pin.title'),
      message: t('security.pin.disableConfirm'),
      confirmText: t('security.pin.disable'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (ok) {
      setLockEnabled(false);
      setPinOwner(null);
      await appPin.clear();
    }
  };

  const onToggleBiometric = (value: boolean) => {
    if (busy) {
      return;
    }
    if (value) {
      enableBiometric();
    } else {
      disableBiometric();
    }
  };

  const onPinSaved = () => {
    setPinDialog(null);
    setLockEnabled(true, 'pin');
    // Mã giữ qua đăng xuất, chỉ xóa khi user khác đăng nhập (`pinSessionGuard`)
    setPinOwner(userId);
  };

  const pick = (value: LockTimeout) => {
    setLockTimeout(value);
    setSheet(false);
  };

  // Máy chưa đăng ký sinh trắc học -> vẫn hiện dòng nhưng khóa công tắc (đang bật thì vẫn tắt được)
  const bioDisabled = busy || !loaded || (!available && !bioOn);
  const pinHint = bioOn
    ? t('security.pin.hintBio', { method: label })
    : pinOn
    ? t('security.pin.hintOn')
    : t('security.pin.hintOff');
  const bioHint = bioOn
    ? t('security.bioOnHint')
    : loaded && !available
    ? t('security.bioNotEnrolled')
    : t('security.appLockHint', { method: label });

  // "Tự khóa" là dòng con của cách khóa đang bật
  const autoLockRow = (isLast?: boolean) => (
    <SettingRow
      child
      groupEnd
      icon={Clock}
      title={t('security.autoLock')}
      value={t(`security.timeout.${lockTimeout}`)}
      onPress={() => setSheet(true)}
      last={isLast}
    />
  );

  return (
    <>
      <SettingRow
        icon={Icon}
        title={t('security.bioLock', { method: label })}
        hint={bioHint}
        last={bioOn}
        right={
          <AppSwitch
            value={bioOn}
            onValueChange={onToggleBiometric}
            disabled={bioDisabled}
            accessibilityLabel={t('security.bioLock', { method: label })}
          />
        }
      />
      {bioOn ? autoLockRow() : null}
      <SettingRow
        icon={RectangleEllipsis}
        title={t('security.pin.title')}
        hint={pinHint}
        last={pinOn || last}
        right={
          pinOn || bioOn ? (
            <AppSwitch
              value={pinOn}
              onValueChange={value => (value ? undefined : disablePin())}
              disabled={bioOn}
              accessibilityLabel={t('security.pin.title')}
            />
          ) : (
            <Pressable
              onPress={() => setPinDialog('create')}
              style={({ pressed }) => [
                styles.setPin,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Text style={styles.setPinText}>{t('security.pin.set')}</Text>
            </Pressable>
          )
        }
      />
      {pinOn ? (
        <>
          <SettingRow
            child
            icon={RotateCcwKey}
            title={t('security.pin.change')}
            onPress={() => setPinDialog('change')}
          />
          {autoLockRow(last)}
        </>
      ) : null}

      <BottomSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title={t('security.autoLockTitle')}
      >
        <View style={styles.options}>
          {LOCK_TIMEOUT_OPTIONS.map(v => {
            const selected = v === lockTimeout;
            return (
              <Pressable
                key={v}
                onPress={() => pick(v)}
                style={({ pressed }) => [
                  styles.option,
                  selected && styles.optionActive,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.optionText,
                    selected && styles.optionTextActive,
                  ]}
                >
                  {t(`security.timeout.${v}`)}
                </Text>
                {selected ? (
                  <Check size={18} color={colors.primaryDark} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      <PinSetupDialog
        visible={pinDialog !== null}
        mode={pinDialog ?? 'create'}
        onClose={() => setPinDialog(null)}
        onDone={onPinSaved}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pressed: { opacity: 0.6 },
  options: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  optionActive: { backgroundColor: colors.primaryLight },
  optionText: { fontSize: 15, color: colors.text },
  optionTextActive: { color: colors.primaryDark, fontWeight: '600' },
  setPin: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
  },
  setPinText: { color: colors.primaryDark, fontSize: 14, fontWeight: '600' },
});
