import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, SectionHeader } from '@/components/common';
import { SettingRow } from '@/components/settings/SettingRow';
import { ChangePasswordDialog } from '@/components/security/ChangePasswordDialog';
import { SecuritySettings } from '@/components/security/SecuritySettings';
import { KeyRound, ShieldCheck } from '@/theme/icons';
import { colors, spacing } from '@/theme';

/**
 * Cài đặt ứng dụng (mở từ chân menu, cạnh nút Đăng xuất).
 * Thêm nhóm cấu hình mới: 1 `SectionHeader` + 1 `Card` chứa các `SettingRow`.
 */
const SettingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [changingPassword, setChangingPassword] = useState(false);

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
      >
        <SectionHeader title={t('security.title')} icon={ShieldCheck} />
        <Card>
          <SecuritySettings />
          <SettingRow
            icon={KeyRound}
            title={t('security.changePassword')}
            onPress={() => setChangingPassword(true)}
            last
          />
        </Card>
      </ScrollView>
      <ChangePasswordDialog
        visible={changingPassword}
        onClose={() => setChangingPassword(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg },
});

export default SettingsScreen;
