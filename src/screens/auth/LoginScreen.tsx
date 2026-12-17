import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, RegisterOptions, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import { Check, Database, KeyRound, Mail } from '@/theme/icons';
import {
  AppButton,
  AppLogo,
  AppTextInput,
  LanguageSwitcher,
  WaveHeader,
} from '@/components/common';
import { ApiError } from '@/services/api/client';
import { APP_VERSION_LABEL } from '@/config/appVersion';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';

interface FormValues {
  taxCode: string;
  username: string;
  password: string;
}

const notBlank = (key: string) => (v: string) => v.trim().length > 0 || key;

/** Giống web: zPassword(5) trong src/api/schemas/auth.schema.ts */
const PASSWORD_MIN = 5;

/**
 * Sóng mép trên (không tính thanh trạng thái). Logo chữ đỏ phải nằm dưới sóng:
 * `brand.marginTop` đẩy logo xuống dưới điểm thấp nhất của sóng — đổi một
 * trong hai thì kiểm tra lại.
 */
const LOGIN_WAVE_HEIGHT = 96;

/**
 * Luật validate dùng sẵn của react-hook-form (không cần zod).
 * `message` là key i18n, dịch lúc hiển thị nên đổi ngôn ngữ vẫn đúng.
 */
const RULES: { [K in keyof FormValues]: RegisterOptions<FormValues, K> } = {
  taxCode: { validate: notBlank('login.errors.taxCodeRequired') },
  username: { validate: notBlank('login.errors.usernameRequired') },
  password: {
    required: 'login.errors.passwordRequired',
    minLength: { value: PASSWORD_MIN, message: 'login.errors.passwordMin' },
    validate: {
      lower: v => /[a-z]/.test(v) || 'login.errors.passwordLowercase',
      upper: v => /[A-Z]/.test(v) || 'login.errors.passwordUppercase',
      special: v => /[^a-zA-Z0-9]/.test(v) || 'login.errors.passwordSpecial',
    },
  },
};

const LoginScreen: React.FC = () => {
  const { t } = useTranslation();
  // Chọn từng field để tránh re-render khi phần khác của store thay đổi
  const setSession = useAuthStore(s => s.setSession);
  const setRemembered = useAuthStore(s => s.setRemembered);
  const rememberedTaxCode = useAuthStore(s => s.rememberedTaxCode);
  const rememberedUsername = useAuthStore(s => s.rememberedUsername);
  const [remember, setRemember] = useState(!!rememberedUsername);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      taxCode: rememberedTaxCode,
      username: rememberedUsername,
      password: '',
    },
  });

  const onSubmit = async (values: FormValues) => {
    setApiError(null);
    setLoading(true);
    try {
      const res = await authService.login(values);
      setRemembered(
        remember ? values.taxCode.trim() : '',
        remember ? values.username.trim() : '',
      );
      setSession(res); // RootNavigator tự chuyển sang màn Chọn công ty
    } catch (e) {
      setApiError(
        e instanceof ApiError && e.message
          ? e.message
          : t('login.errors.failed'),
      );
    } finally {
      setLoading(false);
    }
  };

  /** Web hiện chưa có API quên mật khẩu -> hướng dẫn liên hệ */
  const onForgotPassword = () => {
    const email = getValues('username').trim();
    if (!email) {
      appAlert.warning(
        t('login.forgotTitle'),
        t('login.errors.forgotNeedUsername'),
      );
      return;
    }
    appAlert.info(t('login.forgotTitle'), t('login.forgotMessage', { email }));
  };

  const errorText = (msg?: string) =>
    msg ? t(msg, { min: PASSWORD_MIN }) : undefined;

  return (
    <View style={styles.root}>
      <WaveHeader height={LOGIN_WAVE_HEIGHT} />
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.topBar}>
              <LanguageSwitcher />
            </View>

            <View style={styles.brand}>
              <AppLogo width={180} />
              <Text style={styles.slogan}>{t('common.appSlogan')}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.title}>{t('login.title')}</Text>
              <Text style={styles.subtitle}>{t('login.subtitle')}</Text>

              <Controller
                control={control}
                name="taxCode"
                rules={RULES.taxCode}
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppTextInput
                    label={t('login.taxCode')}
                    placeholder={t('login.taxCodePlaceholder')}
                    icon={Database}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="next"
                    editable={!loading}
                    error={errorText(errors.taxCode?.message)}
                  />
                )}
              />
              <Controller
                control={control}
                name="username"
                rules={RULES.username}
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppTextInput
                    label={t('login.username')}
                    placeholder={t('login.usernamePlaceholder')}
                    icon={Mail}
                    keyboardType="email-address"
                    textContentType="username"
                    autoComplete="username"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="next"
                    editable={!loading}
                    error={errorText(errors.username?.message)}
                  />
                )}
              />
              <Controller
                control={control}
                name="password"
                rules={RULES.password}
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppTextInput
                    label={t('login.password')}
                    placeholder={t('login.passwordPlaceholder')}
                    icon={KeyRound}
                    isPassword
                    textContentType="password"
                    autoComplete="current-password"
                    editable={!loading}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    returnKeyType="done"
                    onSubmitEditing={() => handleSubmit(onSubmit)()}
                    error={errorText(errors.password?.message)}
                  />
                )}
              />

              <View style={styles.row}>
                <Pressable
                  style={styles.remember}
                  onPress={() => setRemember(r => !r)}
                  hitSlop={8}
                >
                  <View
                    style={[styles.checkbox, remember && styles.checkboxOn]}
                  >
                    {remember ? <Check size={14} color="#fff" /> : null}
                  </View>
                  <Text style={styles.rememberText}>{t('login.remember')}</Text>
                </Pressable>
                <Pressable hitSlop={8} onPress={onForgotPassword}>
                  <Text style={styles.link}>{t('login.forgot')}</Text>
                </Pressable>
              </View>

              {apiError ? (
                <Text style={styles.apiError}>{apiError}</Text>
              ) : null}

              <AppButton
                title={t('login.submit')}
                loading={loading}
                onPress={() => handleSubmit(onSubmit)()}
              />
            </View>

            <Text style={styles.version}>
              {t('common.version', { version: `vaOne ${APP_VERSION_LABEL}` })}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: spacing.xl },
  topBar: { alignItems: 'flex-end' },
  brand: {
    alignItems: 'center',
    marginTop: spacing.xxl + spacing.md,
    marginBottom: spacing.xl,
  },
  slogan: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  remember: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { fontSize: 14, color: colors.text },
  link: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  apiError: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  version: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.xl,
  },
});

export default LoginScreen;
