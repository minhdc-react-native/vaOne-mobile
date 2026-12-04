import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing } from '@/theme';

/** Trạng thái chứng từ: 1 Đã ghi sổ, 0 Lưu nháp (voucher và order dùng chung) */
export const StatusBadge: React.FC<{ status: 0 | 1 }> = ({ status }) => {
  const { t } = useTranslation();
  const posted = status === 1;
  return (
    <Text style={[styles.badge, posted ? styles.posted : styles.draft]}>
      {t(posted ? 'documents.status.posted' : 'documents.status.draft')}
    </Text>
  );
};

const styles = StyleSheet.create({
  badge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  posted: { color: colors.success, backgroundColor: colors.successLight },
  draft: { color: colors.warning, backgroundColor: colors.warningLight },
});
