import React from 'react';
import {
  ActivityIndicator,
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

/** Ô nghiệp vụ chính trên màn tổng quan phân hệ (icon + tên + số chứng từ) */
export const FlowTile: React.FC<{
  title: string;
  icon: IconType;
  color: string;
  tint: string;
  count?: number;
  /** Không hiện số đếm (nghiệp vụ không phải danh sách chứng từ) */
  hideCount?: boolean;
  countLoading?: boolean;
  caption: string;
  onPress: () => void;
}> = ({
  title,
  icon: Icon,
  color,
  tint,
  count,
  countLoading,
  hideCount,
  caption,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
  >
    <View style={[styles.tileIcon, { backgroundColor: tint }]}>
      <Icon size={22} color={color} />
    </View>
    <Text style={styles.tileTitle} numberOfLines={2}>
      {title}
    </Text>
    <View style={styles.tileFooter}>
      {hideCount ? null : countLoading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text style={[styles.tileCount, { color }]}>{count ?? '—'}</Text>
      )}
      <Text style={styles.tileCaption} numberOfLines={1}>
        {caption}
      </Text>
    </View>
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
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  tile: {
    flex: 1,
    minHeight: 132,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...cardShadow,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.sm,
  },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    marginTop: 'auto',
    paddingTop: spacing.sm,
  },
  tileCount: { fontSize: 20, fontWeight: '700' },
  tileCaption: { flex: 1, fontSize: 12, color: colors.textMuted },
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
