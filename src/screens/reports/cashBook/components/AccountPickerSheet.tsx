import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Check } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import type { Account } from '@/types/report';

interface Props {
  visible: boolean;
  accounts: Account[];
  loading?: boolean;
  selectedCode?: string;
  onSelect: (account: Account) => void;
  onClose: () => void;
}

/** Bảng chọn loại quỹ (TK 111*) trượt từ dưới lên */
export const AccountPickerSheet: React.FC<Props> = ({
  visible,
  accounts,
  loading,
  selectedCode,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('reports.cashBook.selectFund')}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={a => a.id ?? a.code}
          ListEmptyComponent={
            <Text style={styles.empty}>{t('reports.cashBook.noFund')}</Text>
          }
          renderItem={({ item, index }) => {
            const active = item.code === selectedCode;
            return (
              <Pressable
                onPress={() => onSelect(item)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.code, active && styles.active]}>
                  {item.code}
                </Text>
                <Text
                  style={[styles.name, active && styles.active]}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>
                {active ? <Check size={20} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  loading: { marginVertical: spacing.xxl },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginVertical: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  code: { width: 56, fontSize: 15, fontWeight: '700', color: colors.text },
  name: { flex: 1, fontSize: 15, color: colors.text },
  active: { color: colors.primaryDark },
});
