import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { ChevronRight, IconType } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';

/** Khối UI nhỏ dùng chung cho phân hệ, danh mục, báo cáo */

export const cardShadow = {
  shadowColor: '#000',
  shadowOpacity: 0.05,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

/** Tiêu đề nhóm (chữ in hoa, xám) */
export const SectionHeader: React.FC<{
  title: string;
  icon?: IconType;
  right?: React.ReactNode;
}> = ({ title, icon: Icon, right }) => (
  <View style={styles.sectionHeader}>
    {Icon ? <Icon size={16} color={colors.textSecondary} /> : null}
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.flex} />
    {right}
  </View>
);

/** Dòng điều hướng có icon + mũi tên (nghiệp vụ phụ, báo cáo, danh mục) */
export const LinkRow: React.FC<{
  title: string;
  icon: IconType;
  color?: string;
  tint?: string;
  onPress: () => void;
  last?: boolean;
}> = ({
  title,
  icon: Icon,
  color = colors.textSecondary,
  tint = colors.background,
  onPress,
  last,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.row,
      !last && styles.rowDivider,
      pressed && styles.rowPressed,
    ]}
  >
    <View style={[styles.rowIcon, { backgroundColor: tint }]}>
      <Icon size={18} color={color} />
    </View>
    <Text style={styles.rowTitle} numberOfLines={2}>
      {title}
    </Text>
    <ChevronRight size={18} color={colors.textMuted} />
  </Pressable>
);

/** Thẻ nền trắng bo góc có bóng nhẹ */
export const Card: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

/** Nút lọc dạng viên thuốc */
export const Chip: React.FC<{
  label: string;
  active: boolean;
  onPress: () => void;
}> = ({ label, active, onPress }) => (
  <Pressable
    onPress={onPress}
    style={[styles.chip, active && styles.chipActive]}
    hitSlop={4}
  >
    <Text style={[styles.chipText, active && styles.chipTextActive]}>
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowPressed: { backgroundColor: colors.divider },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { flex: 1, fontSize: 15, color: colors.text },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: colors.textOnPrimary, fontWeight: '600' },
});
