import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Check, X } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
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
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View
        style={[styles.sheet, { paddingBottom: insets.bottom + spacing.sm }]}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>{t('cashBank.cashBook.selectFund')}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <X size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <FlatList
            data={accounts}
            keyExtractor={a => a.id ?? a.code}
            ListEmptyComponent={
              <Text style={styles.empty}>{t('cashBank.cashBook.noFund')}</Text>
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
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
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
