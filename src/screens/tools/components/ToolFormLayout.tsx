import React, { useCallback } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AppButton, Card } from '@/components/common';
import { colors, radius, spacing } from '@/theme';
import type { IconType } from '@/theme/icons';

/**
 * Gửi tác vụ xử lý nền (tính giá, tính khấu hao...): hỏi xác nhận 1 lần ->
 * gọi API -> báo "đã tiếp nhận" (web: common:message.taskWaiting) -> quay lại.
 */
export const useToolSubmit = <B,>(
  mutation: UseMutationResult<void, Error, B>,
  titleKey: string,
  failedKey: string,
  /** Xử lý lỗi riêng (VD: lỗi nghiệp vụ có dữ liệu kèm); trả true nếu đã xử lý */
  handleError?: (e: Error) => boolean,
) => {
  const { t } = useTranslation();
  const navigation = useNavigation();

  return useCallback(
    (body: B, confirmMessage: string) =>
      Alert.alert(t(titleKey), confirmMessage, [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('tools.submit'),
          onPress: () =>
            mutation.mutate(body, {
              onSuccess: () =>
                Alert.alert(t(titleKey), t('tools.taskWaiting'), [
                  { text: t('common.ok'), onPress: () => navigation.goBack() },
                ]),
              onError: e => {
                if (handleError?.(e)) {
                  return;
                }
                Alert.alert(t(failedKey), e?.message || t('common.loadError'));
              },
            }),
        },
      ]),
    [failedKey, handleError, mutation, navigation, t, titleKey],
  );
};

interface Props {
  icon: IconType;
  iconColor: string;
  iconTint: string;
  intro: string;
  busy: boolean;
  onSubmit: () => void;
  children: React.ReactNode;
  /** Bảng chọn (BottomSheet) đặt ngoài ScrollView */
  overlays?: React.ReactNode;
}

/** Khung màn công cụ: thẻ giới thiệu + form + nút Xác nhận cố định ở đáy */
export const ToolFormLayout: React.FC<Props> = ({
  icon: Icon,
  iconColor,
  iconTint,
  intro,
  busy,
  onSubmit,
  children,
  overlays,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.intro}>
          <View style={[styles.introIcon, { backgroundColor: iconTint }]}>
            <Icon size={22} color={iconColor} />
          </View>
          <Text style={styles.introText}>{intro}</Text>
        </Card>
        <View style={styles.form} pointerEvents={busy ? 'none' : 'auto'}>
          {children}
        </View>
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}
      >
        <AppButton
          title={t('tools.submit')}
          loading={busy}
          onPress={onSubmit}
        />
      </View>
      {overlays}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  introIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  form: { gap: spacing.md, marginTop: spacing.lg },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
