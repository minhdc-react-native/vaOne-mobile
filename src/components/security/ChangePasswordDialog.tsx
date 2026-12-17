/**
 * Nguồn web: src/features/auth/ChangePassword.tsx + PopupAvatar.tsx (onAccept)
 * Popup giống web: đủ 3 ô, xác nhận khớp, mật khẩu mới khác mật khẩu cũ;
 * chính sách độ mạnh do server (ABP Identity) kiểm tra.
 * Thành công -> đóng popup, đăng xuất, báo đăng nhập lại bằng mật khẩu mới.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { AppButton, AppTextInput } from '@/components/common';
import { appAlert, errorText } from '@/components/common/appAlert';
import { authService } from '@/services/authService';
import { Key, KeyRound, RotateCcwKey, X } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';

interface FormValues {
  oldPass: string;
  newPass: string;
  confirmPass: string;
}

const EMPTY: FormValues = { oldPass: '', newPass: '', confirmPass: '' };

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const ChangePasswordDialog: React.FC<Props> = ({ visible, onClose }) => {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Việc chạy sau khi popup đóng hẳn (đăng xuất + báo): tránh mở 2 Modal chồng nhau trên iOS */
  const afterClose = useRef<(() => void) | null>(null);
  const {
    control,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: EMPTY });

  // Mở lại -> form trống
  useEffect(() => {
    if (visible) {
      reset(EMPTY);
      setError(null);
      setSaving(false);
    }
  }, [visible, reset]);

  const runAfterClose = useCallback(() => {
    const task = afterClose.current;
    afterClose.current = null;
    task?.();
  }, []);

  // Android không có onDismiss: Modal gỡ ngay khi visible = false
  useEffect(() => {
    if (!visible && Platform.OS !== 'ios') {
      runAfterClose();
    }
  }, [visible, runAfterClose]);

  const close = () => {
    if (!saving) {
      onClose();
    }
  };

  const onSave = async (v: FormValues) => {
    setSaving(true);
    setError(null);
    try {
      await authService.changePassword(v.oldPass, v.newPass);
    } catch (e) {
      setSaving(false);
      setError(errorText(e, t('security.changePasswordFailed')));
      return;
    }
    // Giống web: đổi xong thì đăng xuất (RootNavigator tự về màn đăng nhập)
    afterClose.current = async () => {
      await authService.logout();
      appAlert.success(
        t('security.changePassword'),
        t('security.passwordChanged'),
      );
    };
    setSaving(false);
    onClose();
  };

  const msg = (key?: string) => (key ? t(key) : undefined);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      onDismiss={runAfterClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text style={styles.title}>{t('security.changePassword')}</Text>
            <Pressable
              onPress={close}
              hitSlop={10}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <X size={22} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <Controller
              control={control}
              name="oldPass"
              rules={{ required: 'security.passwordRequired' }}
              render={({ field: { value, onChange, onBlur } }) => (
                <AppTextInput
                  label={t('security.oldPass')}
                  icon={KeyRound}
                  isPassword
                  required
                  autoFocus
                  autoCapitalize="none"
                  autoComplete="current-password"
                  textContentType="password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={msg(errors.oldPass?.message)}
                />
              )}
            />
            <Controller
              control={control}
              name="newPass"
              rules={{
                required: 'security.passwordRequired',
                validate: v =>
                  v !== getValues('oldPass') || 'security.newPasswordSameAsOld',
              }}
              render={({ field: { value, onChange, onBlur } }) => (
                <AppTextInput
                  label={t('security.newPass')}
                  icon={Key}
                  isPassword
                  required
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={msg(errors.newPass?.message)}
                />
              )}
            />
            <Controller
              control={control}
              name="confirmPass"
              rules={{
                required: 'security.passwordRequired',
                validate: v =>
                  v === getValues('newPass') || 'security.passwordMismatch',
              }}
              render={({ field: { value, onChange, onBlur } }) => (
                <AppTextInput
                  label={t('security.confirmPass')}
                  icon={RotateCcwKey}
                  isPassword
                  required
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={msg(errors.confirmPass?.message)}
                />
              )}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Text style={styles.note}>{t('security.changePasswordNote')}</Text>
          </ScrollView>
          <View style={styles.actions}>
            <AppButton
              title={t('common.cancel')}
              variant="outline"
              onPress={close}
              disabled={saving}
              style={styles.flex}
            />
            <AppButton
              title={t('security.confirmChange')}
              loading={saving}
              onPress={() => handleSubmit(onSave)()}
              style={styles.flex}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  body: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  error: { fontSize: 13, color: colors.danger },
  note: { fontSize: 12, color: colors.textSecondary },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
});
