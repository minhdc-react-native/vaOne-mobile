import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppSwitch } from '@/components/common/AppSwitch';
import { BottomSheet } from '@/components/common/BottomSheet';
import { appAlert } from '@/components/common/appAlert';
import { appLock } from '@/services/secureStore';
import {
  LOCK_TIMEOUT_OPTIONS,
  type LockTimeout,
  useSecurityStore,
} from '@/store/securityStore';
import { Check } from '@/theme/icons';
import { SettingRow } from '@/components/settings/SettingRow';
import { colors, radius, spacing } from '@/theme';
import { useBiometry, useLockPrompt } from './useBiometry';

/** Dòng "Khóa ứng dụng" + "Tự khóa" trong màn Cài đặt */
export const SecuritySettings: React.FC<{ last?: boolean }> = ({ last }) => {
  const { t } = useTranslation();
  const lockEnabled = useSecurityStore(s => s.lockEnabled);
  const lockTimeout = useSecurityStore(s => s.lockTimeout);
  const setLockEnabled = useSecurityStore(s => s.setLockEnabled);
  const setLockTimeout = useSecurityStore(s => s.setLockTimeout);
  const setAuthenticating = useSecurityStore(s => s.setAuthenticating);
  const { label, Icon, available, loaded } = useBiometry();
  const prompt = useLockPrompt('security.enablePrompt');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);

  const enable = async () => {
    if (!available) {
      appAlert.warning(t('security.unavailableTitle'), t('security.unavailable'));
      return;
    }
    setBusy(true);
    setAuthenticating(true);
    const res = await appLock.enable(prompt);
    setAuthenticating(false);
    setBusy(false);
    if (res === 'ok') {
      setLockEnabled(true);
    } else if (res === 'unavailable') {
      appAlert.warning(t('security.unavailableTitle'), t('security.unavailable'));
    } else if (res !== 'cancel') {
      appAlert.error(t('security.unavailableTitle'), t(`security.${res}`));
    }
  };

  const disable = async () => {
    const ok = await appAlert.confirm({
      title: t('security.appLock'),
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

  const onToggle = (value: boolean) => {
    if (busy) {
      return;
    }
    if (value) {
      enable();
    } else {
      disable();
    }
  };

  const pick = (value: LockTimeout) => {
    setLockTimeout(value);
    setSheet(false);
  };

  return (
    <>
      <SettingRow
        icon={Icon}
        title={t('security.appLock')}
        hint={loaded ? t('security.appLockHint', { method: label }) : undefined}
        last={!lockEnabled && last}
        right={
          <AppSwitch
            value={lockEnabled}
            onValueChange={onToggle}
            disabled={busy || !loaded}
            accessibilityLabel={t('security.appLock')}
          />
        }
      />
      {lockEnabled ? (
        <SettingRow
          title={t('security.autoLock')}
          value={t(`security.timeout.${lockTimeout}`)}
          onPress={() => setSheet(true)}
          last={last}
        />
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
                  style={[styles.optionText, selected && styles.optionTextActive]}
                >
                  {t(`security.timeout.${v}`)}
                </Text>
                {selected ? <Check size={18} color={colors.primaryDark} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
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
});
