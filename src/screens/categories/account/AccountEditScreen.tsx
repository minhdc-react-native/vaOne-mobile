import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Controller, RegisterOptions, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { appAlert, errorText } from '@/components/common/appAlert';
import { AppButton, AppSwitch, AppTextInput } from '@/components/common';
import { useAccountDetail, useUpdateAccount } from '@/services/accountService';
import { colors, radius, spacing } from '@/theme';
import type { CategoryScreenProps } from '@/navigation/types';
import {
  Account,
  ACCOUNT_CODE_MAX_LENGTH,
  ACCOUNT_TRACK_FLAGS,
  ACCOUNT_TYPES,
  AccountTrackFlag,
  AccountType,
} from '@/types/account';
import { Card, SectionHeader } from '@/components/common';

type Props = CategoryScreenProps<'AccountEdit'>;

type FormValues = Pick<
  Account,
  | 'code'
  | 'name'
  | 'accountType'
  | 'isForeignCurrency'
  | 'isActive'
  | AccountTrackFlag
> & { englishName: string; description: string };

const toForm = (a: Account): FormValues => ({
  code: a.code ?? '',
  name: a.name ?? '',
  englishName: a.englishName ?? '',
  description: a.description ?? '',
  accountType: a.accountType ?? 1,
  isForeignCurrency: !!a.isForeignCurrency,
  isActive: !!a.isActive,
  isPartner: !!a.isPartner,
  isBankAccount: !!a.isBankAccount,
  isTrackCost: !!a.isTrackCost,
  isExpenseItem: !!a.isExpenseItem,
  isContract: !!a.isContract,
  isConstruction: !!a.isConstruction,
  isCashFlow: !!a.isCashFlow,
});

/** Luật validate giống web (account.schema: mã + tên bắt buộc, mã tối đa 30) */
const RULES: {
  code: RegisterOptions<FormValues, 'code'>;
  name: RegisterOptions<FormValues, 'name'>;
} = {
  code: {
    validate: {
      required: v => v.trim().length > 0 || 'account.errors.codeRequired',
      noSpace: v => !/\s/.test(v.trim()) || 'account.errors.codeSpace',
      max: v =>
        v.trim().length <= ACCOUNT_CODE_MAX_LENGTH || 'account.errors.codeMax',
    },
  },
  name: {
    validate: v => v.trim().length > 0 || 'account.errors.nameRequired',
  },
};

const SwitchRow: React.FC<{
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}> = ({ label, value, onChange, last }) => (
  <Pressable
    onPress={() => onChange(!value)}
    style={[styles.switchRow, !last && styles.divider]}
    accessibilityRole="switch"
    accessibilityState={{ checked: value }}
  >
    <Text style={styles.switchLabel}>{label}</Text>
    {/* Cả dòng đã nhận chạm -> công tắc chỉ hiển thị, tránh đổi 2 lần */}
    <View pointerEvents="none">
      <AppSwitch value={value} />
    </View>
  </Pressable>
);

/** Sửa tài khoản (web: accountForm, chế độ isEdit) */
const AccountEditScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = route.params;
  const { data, isLoading, isError, error, refetch } = useAccountDetail(id);
  const mutation = useUpdateAccount();
  /** Đã lưu xong -> bỏ chặn rời màn hình rồi mới goBack (xem effect bên dưới) */
  const [saved, setSaved] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ mode: 'onBlur', reValidateMode: 'onChange' });

  // Nạp dữ liệu 1 lần khi tải xong (không ghi đè khi đang sửa mà query refetch)
  const loaded = useRef(false);
  useEffect(() => {
    if (data && !loaded.current) {
      loaded.current = true;
      reset(toForm(data));
    }
  }, [data, reset]);

  /**
   * Hỏi lại khi rời màn hình mà chưa lưu.
   * Dùng usePreventRemove (không dùng listener 'beforeRemove') vì native-stack
   * cần biết TRƯỚC để khóa vuốt-back / nút Back native; beforeRemove chỉ chặn
   * được phía JS nên màn native đã đóng mà state JS vẫn còn -> lỗi lệch trạng thái.
   */
  usePreventRemove(isDirty && !saved, ({ data: { action } }) => {
    appAlert.alert(t('account.discard.title'), t('account.discard.message'), [
      { text: t('account.discard.stay'), style: 'cancel' },
      {
        text: t('account.discard.confirm'),
        style: 'destructive',
        onPress: () => navigation.dispatch(action),
      },
    ]);
  });

  // Chờ render lại với saved = true (đã bỏ chặn) rồi mới quay lại
  useEffect(() => {
    if (saved) {
      navigation.goBack();
    }
  }, [saved, navigation]);

  const onSave = (values: FormValues) => {
    if (!data) {
      return;
    }
    mutation.mutate(
      {
        ...data,
        ...values,
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        englishName: values.englishName.trim() || null,
        description: values.description.trim() || null,
      },
      {
        onSuccess: () => setSaved(true),
        onError: e =>
          appAlert.error(
            t('account.save.failed'),
            errorText(e, t('common.loadError')),
          ),
      },
    );
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !data) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {(error as Error)?.message || t('common.loadError')}
        </Text>
        <AppButton
          title={t('common.retry')}
          variant="outline"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const err = (msg?: string) =>
    msg ? t(msg, { max: ACCOUNT_CODE_MAX_LENGTH }) : undefined;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <SectionHeader title={t('account.sections.info')} />
        <Card style={styles.formCard}>
          <Controller
            control={control}
            name="code"
            rules={RULES.code}
            render={({ field: { value, onChange, onBlur } }) => (
              <AppTextInput
                label={t('account.fields.code')}
                required
                value={value}
                onChangeText={v => onChange(v.toUpperCase())}
                onBlur={onBlur}
                autoCapitalize="characters"
                maxLength={ACCOUNT_CODE_MAX_LENGTH}
                error={err(errors.code?.message)}
              />
            )}
          />
          <Controller
            control={control}
            name="name"
            rules={RULES.name}
            render={({ field: { value, onChange, onBlur } }) => (
              <AppTextInput
                label={t('account.fields.name')}
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="sentences"
                error={err(errors.name?.message)}
              />
            )}
          />

          <Text style={styles.fieldLabel}>
            {t('account.fields.accountType')}
          </Text>
          <Controller
            control={control}
            name="accountType"
            render={({ field: { value, onChange } }) => (
              <View style={styles.typeGrid}>
                {ACCOUNT_TYPES.map((type: AccountType) => {
                  const active = value === type;
                  return (
                    <View key={type} style={styles.typeCell}>
                      <Pressable
                        onPress={() => onChange(type)}
                        style={[styles.typeOption, active && styles.typeActive]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                      >
                        <Text
                          style={[
                            styles.typeText,
                            active && styles.typeTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {t(`account.accountType.${type}`)}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field: { value, onChange, onBlur } }) => (
              <AppTextInput
                label={t('account.fields.description')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="sentences"
                multiline
              />
            )}
          />
          <Controller
            control={control}
            name="englishName"
            render={({ field: { value, onChange, onBlur } }) => (
              <AppTextInput
                label={t('account.fields.englishName')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="sentences"
              />
            )}
          />
        </Card>

        <Card style={styles.switchCard}>
          <Controller
            control={control}
            name="isForeignCurrency"
            render={({ field: { value, onChange } }) => (
              <SwitchRow
                label={t('account.fields.isForeignCurrency')}
                value={value}
                onChange={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="isActive"
            render={({ field: { value, onChange } }) => (
              <SwitchRow
                label={t('account.fields.isActive')}
                value={value}
                onChange={onChange}
                last
              />
            )}
          />
        </Card>

        <SectionHeader title={t('account.sections.track')} />
        <Card>
          {ACCOUNT_TRACK_FLAGS.map((flag, i) => (
            <Controller
              key={flag}
              control={control}
              name={flag}
              render={({ field: { value, onChange } }) => (
                <SwitchRow
                  label={t(`account.fields.${flag}`)}
                  value={value}
                  onChange={onChange}
                  last={i === ACCOUNT_TRACK_FLAGS.length - 1}
                />
              )}
            />
          ))}
        </Card>
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}
      >
        <AppButton
          title={t('account.actions.save')}
          loading={mutation.isPending}
          disabled={!isDirty}
          onPress={() => handleSubmit(onSave)()}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing.xl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  formCard: { padding: spacing.md, paddingBottom: 0 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: spacing.lg - 4,
  },
  typeCell: { width: '50%', padding: 4 },
  typeOption: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  typeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { fontSize: 14, color: colors.text },
  typeTextActive: { color: colors.textOnPrimary, fontWeight: '600' },
  switchCard: { marginTop: spacing.md },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: 44,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  switchLabel: { flex: 1, fontSize: 15, color: colors.text },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});

export default AccountEditScreen;
